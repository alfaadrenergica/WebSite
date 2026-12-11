-- =============================================================================
-- Etapa 2 · P0.5 · limites contra reservas abusivas (aprovados em 10/12/2026)
--   * um único pedido aguardando pagamento por comprador em cada lote (fixo);
--   * até max_pieces_per_order peças por pedido (padrão 10, faixa 1 a 40);
--   * até max_orders_per_hour pedidos criados por comprador e lote na última hora,
--     contando também os cancelados (padrão 5, faixa 1 a 20).
-- Tudo dentro de create_order, com o lote travado: pedidos simultâneos são
-- avaliados um de cada vez. Os dois limites configuráveis só mudam pelo admin,
-- e toda mudança vai para o histórico (audit_log).
-- =============================================================================

alter table public.lots
  add column max_pieces_per_order int not null default 10
    constraint lots_max_pieces_per_order_range check (max_pieces_per_order between 1 and 40),
  add column max_orders_per_hour int not null default 5
    constraint lots_max_orders_per_hour_range check (max_orders_per_hour between 1 and 20);

-- Só admin altera os limites (ou cria lote com limites fora do padrão), mesmo direto no banco (painel).
-- O servidor (chave de serviço) passa pela função set_lot_order_limits, que confere o admin.
-- Toda alteração é registrada no histórico com antes, depois e autor.
create or replace function public.lots_order_limits_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := coalesce(nullif(current_setting('app.actor_person_id', true), '')::uuid,
                           public.current_person_id());
begin
  -- lote novo com os padrões, ou edição que não toca nos limites: nada a conferir
  if (tg_op = 'INSERT' and (new.max_pieces_per_order, new.max_orders_per_hour) = (10, 5))
     or (tg_op = 'UPDATE' and (new.max_pieces_per_order, new.max_orders_per_hour) is not distinct from
                              (old.max_pieces_per_order, old.max_orders_per_hour)) then
    return new;
  end if;
  if not (public.has_role('admin')
          or (current_user in ('service_role', 'postgres')
              and coalesce(current_setting('app.limits_by_admin', true), '') = 'sim')) then
    raise exception 'SEM_PERMISSAO' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_person_id, action, entity, entity_id, before, after)
  values (v_actor, 'lote.limites', 'lots', new.id::text,
          case when tg_op = 'UPDATE' then
            jsonb_build_object('max_pieces_per_order', old.max_pieces_per_order, 'max_orders_per_hour', old.max_orders_per_hour) end,
          jsonb_build_object('max_pieces_per_order', new.max_pieces_per_order, 'max_orders_per_hour', new.max_orders_per_hour));
  return new;
end $$;

create trigger lots_order_limits_guard before insert or update of max_pieces_per_order, max_orders_per_hour on public.lots
  for each row execute function public.lots_order_limits_guard();

-- Alteração pelo servidor (rota do painel), em nome de um admin conferido aqui.
create or replace function public.set_lot_order_limits(
  p_lot_id uuid, p_max_pieces_per_order int, p_max_orders_per_hour int, p_actor uuid
) returns public.lots language plpgsql security definer set search_path = public as $$
declare
  v_lot public.lots;
begin
  if not exists (select 1 from public.staff_roles where person_id = p_actor and role = 'admin') then
    raise exception 'SEM_PERMISSAO' using errcode = 'P0001';
  end if;
  if p_max_pieces_per_order is null or p_max_pieces_per_order not between 1 and 40
     or p_max_orders_per_hour is null or p_max_orders_per_hour not between 1 and 20 then
    raise exception 'LIMITE_FORA_DA_FAIXA' using errcode = 'P0001';
  end if;
  perform set_config('app.actor_person_id', p_actor::text, true);
  perform set_config('app.limits_by_admin', 'sim', true);
  update public.lots
     set max_pieces_per_order = p_max_pieces_per_order, max_orders_per_hour = p_max_orders_per_hour
   where id = p_lot_id
  returning * into v_lot;
  perform set_config('app.limits_by_admin', '', true);
  if not found then
    raise exception 'LOTE_NAO_ENCONTRADO' using errcode = 'P0001';
  end if;
  return v_lot;
end $$;

revoke execute on function public.set_lot_order_limits(uuid, int, int, uuid) from public, anon, authenticated;
grant execute on function public.set_lot_order_limits(uuid, int, int, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- create_order com os limites. Igual à versão da fase 1, mais:
--   (b) peças do pedido, conferidas depois de montar os itens;
--   (a) pedido pendente e pedidos por hora, conferidos no fim.
-- -----------------------------------------------------------------------------
create or replace function public.create_order(
  p_person_id        uuid,
  p_lot_id           uuid,
  p_items            jsonb,
  p_delivery_method  public.delivery_method,
  p_shipping_address jsonb,
  p_shipping_cents   int,
  p_channel          public.sales_channel,
  p_coupon_code      text,
  p_utm              jsonb,
  p_created_by       uuid,
  p_expires_minutes  int
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_lot        public.lots;
  v_member     boolean := public.is_member(p_person_id);
  v_order      public.orders;
  v_item       jsonb;
  v_offer      public.lot_offers;
  v_qty        int;
  v_price      int;
  v_pieces     int;
  v_desc       text;
  v_subtotal   int := 0;
  v_new_pieces int := 0;
  v_discount   int := 0;
  v_coupon     public.coupons;
  v_order_item_id uuid;
  v_sel        jsonb;
  v_variant    uuid;
  v_kit_item   record;
  v_uses       int;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CARRINHO_VAZIO' using errcode = 'P0001';
  end if;

  -- a trava do lote serializa os pedidos do lote: as conferências abaixo valem mesmo com pedidos simultâneos
  select * into v_lot from public.lots where id = p_lot_id for update;
  if not found then
    raise exception 'LOTE_NAO_ENCONTRADO' using errcode = 'P0001';
  end if;
  if v_lot.status <> 'aberto' then
    raise exception 'LOTE_FECHADO' using errcode = 'P0001';
  end if;
  if now() >= v_lot.closes_at then
    raise exception 'LOTE_FECHADO' using errcode = 'P0001';
  end if;
  if now() < v_lot.opens_at - make_interval(hours => case when v_member then v_lot.member_early_access_hours else 0 end) then
    raise exception 'LOTE_AINDA_NAO_ABRIU' using errcode = 'P0001';
  end if;

  insert into public.orders (
    person_id, lot_id, channel, delivery_method, shipping_address,
    subtotal_cents, discount_cents, shipping_cents, total_cents,
    member_pricing, status, expires_at,
    utm_source, utm_medium, utm_campaign, utm_content, utm_term, created_by
  ) values (
    p_person_id, p_lot_id, p_channel, p_delivery_method,
    case when p_delivery_method = 'correios' then p_shipping_address end,
    0, 0, case when p_delivery_method = 'correios' then greatest(p_shipping_cents, 0) else 0 end,
    case when p_delivery_method = 'correios' then greatest(p_shipping_cents, 0) else 0 end,
    v_member, 'aguardando_pagamento', now() + make_interval(mins => p_expires_minutes),
    left(p_utm->>'source', 100), left(p_utm->>'medium', 100), left(p_utm->>'campaign', 100),
    left(p_utm->>'content', 100), left(p_utm->>'term', 100), p_created_by
  ) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 20 then
      raise exception 'QUANTIDADE_INVALIDA' using errcode = 'P0001';
    end if;

    select * into v_offer from public.lot_offers
      where id = (v_item->>'offer_id')::uuid and lot_id = p_lot_id;
    if not found then
      raise exception 'OFERTA_INVALIDA' using errcode = 'P0001';
    end if;

    v_price := case when v_member and v_offer.member_price_cents is not null
                    then v_offer.member_price_cents else v_offer.price_cents end;

    if v_offer.product_id is not null then
      select p.name into v_desc from public.products p
        where p.id = v_offer.product_id and p.active;
      if not found then
        raise exception 'PRODUTO_INDISPONIVEL' using errcode = 'P0001';
      end if;
      v_variant := (v_item->>'variant_id')::uuid;
      perform 1 from public.variants
        where id = v_variant and product_id = v_offer.product_id and active;
      if not found then
        raise exception 'VARIANTE_INVALIDA' using errcode = 'P0001';
      end if;
      v_pieces := 1;

      insert into public.order_items (order_id, lot_offer_id, product_id, description, quantity,
        unit_price_cents, unit_cost_cents, pieces_per_unit, line_total_cents)
      values (v_order.id, v_offer.id, v_offer.product_id, v_desc, v_qty,
        v_price, v_offer.unit_cost_cents, 1, v_price * v_qty)
      returning id into v_order_item_id;

      insert into public.order_item_parts (order_item_id, variant_id, quantity)
      values (v_order_item_id, v_variant, v_qty);
    else
      select k.name into v_desc from public.kits k where k.id = v_offer.kit_id and k.active;
      if not found then
        raise exception 'PRODUTO_INDISPONIVEL' using errcode = 'P0001';
      end if;
      select coalesce(sum(quantity), 0) into v_pieces from public.kit_items where kit_id = v_offer.kit_id;
      if v_pieces = 0 then
        raise exception 'KIT_VAZIO' using errcode = 'P0001';
      end if;

      insert into public.order_items (order_id, lot_offer_id, kit_id, description, quantity,
        unit_price_cents, unit_cost_cents, pieces_per_unit, line_total_cents)
      values (v_order.id, v_offer.id, v_offer.kit_id, v_desc, v_qty,
        v_price, v_offer.unit_cost_cents, v_pieces, v_price * v_qty)
      returning id into v_order_item_id;

      for v_kit_item in select * from public.kit_items where kit_id = v_offer.kit_id loop
        select s into v_sel from jsonb_array_elements(coalesce(v_item->'selections', '[]'::jsonb)) s
          where (s->>'product_id')::uuid = v_kit_item.product_id limit 1;
        if v_sel is null then
          raise exception 'KIT_SEM_TAMANHO' using errcode = 'P0001';
        end if;
        v_variant := (v_sel->>'variant_id')::uuid;
        perform 1 from public.variants
          where id = v_variant and product_id = v_kit_item.product_id and active;
        if not found then
          raise exception 'VARIANTE_INVALIDA' using errcode = 'P0001';
        end if;
        insert into public.order_item_parts (order_item_id, variant_id, quantity)
        values (v_order_item_id, v_variant, v_kit_item.quantity * v_qty);
        v_sel := null;
      end loop;
    end if;

    v_subtotal := v_subtotal + v_price * v_qty;
    v_new_pieces := v_new_pieces + v_pieces * v_qty;
  end loop;

  -- P0.5 (b): peças por pedido (kits contam as peças de dentro)
  if v_new_pieces > v_lot.max_pieces_per_order then
    raise exception 'PEDIDO_ACIMA_DO_LIMITE' using errcode = 'P0001';
  end if;

  -- máximo de peças (conta o pedido atual, que já foi inserido)
  if v_lot.max_pieces is not null and public.lot_pieces_reserved(p_lot_id) > v_lot.max_pieces then
    raise exception 'LOTE_ESGOTADO' using errcode = 'P0001';
  end if;

  -- cupom
  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    select * into v_coupon from public.coupons
      where upper(code) = upper(trim(p_coupon_code)) and active
        and (lot_id is null or lot_id = p_lot_id)
        and (starts_at is null or starts_at <= now())
        and (ends_at is null or ends_at > now())
      for update;
    if not found then
      raise exception 'CUPOM_INVALIDO' using errcode = 'P0001';
    end if;
    if v_coupon.member_only and not v_member then
      raise exception 'CUPOM_SO_SOCIO' using errcode = 'P0001';
    end if;
    if v_coupon.max_uses is not null then
      select count(*) into v_uses from public.orders
        where coupon_id = v_coupon.id and public.order_holds_capacity(status, expires_at);
      if v_uses >= v_coupon.max_uses then
        raise exception 'CUPOM_ESGOTADO' using errcode = 'P0001';
      end if;
    end if;
    v_discount := least(v_subtotal,
      coalesce(v_coupon.amount_off_cents, (v_subtotal * v_coupon.percent_off) / 100));
  end if;

  -- P0.5 (a): um pedido pendente por comprador e lote (Pix vencido não conta) e
  -- pedidos criados na última hora, de qualquer status. Conferidos no fim, para que
  -- erros do carrinho (variante, cupom, esgotado) apareçam primeiro; o pedido atual
  -- já está inserido, por isso ele é excluído do primeiro e incluído no segundo.
  if exists (select 1 from public.orders
              where person_id = p_person_id and lot_id = p_lot_id and id <> v_order.id
                and status = 'aguardando_pagamento' and (expires_at is null or expires_at > now())) then
    raise exception 'PEDIDO_PENDENTE_EXISTENTE' using errcode = 'P0001';
  end if;
  if (select count(*) from public.orders
       where person_id = p_person_id and lot_id = p_lot_id
         and created_at > now() - interval '1 hour') > v_lot.max_orders_per_hour then
    raise exception 'LIMITE_DE_PEDIDOS_POR_HORA' using errcode = 'P0001';
  end if;

  update public.orders
     set subtotal_cents = v_subtotal,
         discount_cents = v_discount,
         coupon_id      = v_coupon.id,
         total_cents    = v_subtotal - v_discount + shipping_cents
   where id = v_order.id
  returning * into v_order;

  return v_order;
end $$;

-- create or replace mantém os privilégios: create_order continua só para o servidor.
