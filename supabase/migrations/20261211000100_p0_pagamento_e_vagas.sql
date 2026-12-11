-- =============================================================================
-- Etapa 2 · correções P0.1, P0.2 e P0.6 (ver ROADMAP.md e docs/registro.md)
--   P0.1  pagamento tardio não passa do máximo do lote
--   P0.2  notificação de pagamento conferida (valor, moeda, pagamento, pedido)
--         e aplicada numa única operação, sem regredir status
--   P0.6  estorno com registro persistente, chave de idempotência e retomada
-- Migração nova: as anteriores não foram alteradas.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- P0.1 · mark_order_paid
-- Pix vencido ainda não cancelado pela rotina já não segura vaga (order_holds_capacity),
-- então o pagamento dele é tardio, igual ao de um pedido cancelado: só volta se couber.
-- Sem vaga, o pedido fica cancelado e marcado para estorno (regra já existente).
-- -----------------------------------------------------------------------------
create or replace function public.mark_order_paid(p_order_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_lot   public.lots;
  v_code  text;
  v_late  boolean;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'PEDIDO_NAO_ENCONTRADO' using errcode = 'P0001';
  end if;

  if v_order.status in ('pago', 'em_producao', 'pronto_retirada', 'entregue', 'enviado', 'reembolsado') then
    return 'ja_pago';
  end if;

  select * into v_lot from public.lots where id = v_order.lot_id for update;

  v_late := v_order.status = 'cancelado'
         or (v_order.status = 'aguardando_pagamento' and v_order.expires_at is not null and v_order.expires_at <= now());

  if v_late then
    -- lot_pieces_reserved não conta este pedido (vencido ou cancelado): soma as peças dele
    if v_lot.status not in ('aberto', 'encerrado')
       or (v_lot.max_pieces is not null and
           public.lot_pieces_reserved(v_lot.id) +
           (select coalesce(sum(quantity * pieces_per_unit), 0) from public.order_items where order_id = p_order_id)
           > v_lot.max_pieces) then
      update public.orders
         set needs_refund  = true,
             status        = 'cancelado',
             cancelled_at  = coalesce(cancelled_at, now()),
             cancel_reason = coalesce(cancel_reason, 'pago_apos_prazo_sem_vaga')
       where id = p_order_id;
      return 'reembolsar';
    end if;
  end if;

  if v_order.delivery_method = 'retirada' then
    loop
      v_code := public.random_code(6);
      exit when not exists (select 1 from public.orders where pickup_code = v_code);
    end loop;
  end if;

  update public.orders
     set status = case when v_lot.status in ('em_producao') then 'em_producao'::public.order_status
                       when v_lot.status = 'disponivel_retirada' and v_order.delivery_method = 'retirada'
                         then 'pronto_retirada'::public.order_status
                       else 'pago'::public.order_status end,
         paid_at = now(),
         pickup_code = coalesce(pickup_code, v_code),
         cancelled_at = null,
         cancel_reason = null
   where id = p_order_id;
  return 'pago';
end $$;

-- -----------------------------------------------------------------------------
-- P0.6 · registro persistente de estornos
-- Um estorno por pedido. O id do registro é a chave de idempotência enviada ao
-- gateway: reenviar o mesmo estorno nunca devolve o dinheiro duas vezes.
--   pendente  → criado, ainda não foi ao gateway
--   enviando  → um processo assumiu o envio (claimed_at)
--   enviado   → o gateway aceitou; pedido já está reembolsado
--   confirmado→ o gateway confirmou pela notificação
--   falhou    → o gateway recusou ou não respondeu; a rotina tenta de novo
-- -----------------------------------------------------------------------------
create type public.refund_status as enum ('pendente', 'enviando', 'enviado', 'confirmado', 'falhou');

create table public.refunds (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null unique references public.orders (id),
  payment_id          uuid references public.payments (id),
  provider_payment_id text,
  amount_cents        int not null check (amount_cents >= 0),
  reason              text not null,
  requested_by        uuid references public.people (id),
  status              public.refund_status not null default 'pendente',
  attempts            int not null default 0,
  last_error          text,
  claimed_at          timestamptz,
  sent_at             timestamptz,
  confirmed_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check ((payment_id is null) = (amount_cents = 0))
);
create index refunds_due_idx on public.refunds (status) where status in ('pendente', 'enviando', 'falhou');
create trigger refunds_updated_at before update on public.refunds
  for each row execute function public.set_updated_at();

alter table public.refunds enable row level security;
create policy refunds_read on public.refunds for select using (public.has_role('financeiro'));

-- Moeda guardada no pagamento (o gateway informa; só real é aceito).
alter table public.payments add column currency char(3) not null default 'BRL';

-- Pede o estorno do pedido. Idempotente: se já existe, devolve o mesmo registro.
create or replace function public.request_refund(p_order_id uuid, p_actor uuid, p_reason text)
returns public.refunds language plpgsql security definer set search_path = public as $$
declare
  v_order  public.orders;
  v_pay    public.payments;
  v_refund public.refunds;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'PEDIDO_NAO_ENCONTRADO' using errcode = 'P0001';
  end if;

  select * into v_refund from public.refunds where order_id = p_order_id;
  if found then
    return v_refund;
  end if;

  if not (v_order.status in ('pago', 'em_producao', 'pronto_retirada') or v_order.needs_refund) then
    raise exception 'ACAO_INVALIDA' using errcode = 'P0001';
  end if;

  select * into v_pay from public.payments
   where order_id = p_order_id and status = 'aprovado'
   order by paid_at desc nulls last limit 1;
  if not found and v_order.total_cents > 0 then
    raise exception 'SEM_PAGAMENTO_APROVADO' using errcode = 'P0001';
  end if;

  insert into public.refunds (order_id, payment_id, provider_payment_id, amount_cents, reason, requested_by)
  values (p_order_id, v_pay.id, v_pay.provider_payment_id, coalesce(v_pay.gross_cents, 0),
          left(coalesce(nullif(trim(p_reason), ''), 'estorno'), 300), p_actor)
  returning * into v_refund;
  return v_refund;
end $$;

-- Assume o envio ao gateway. Só um processo consegue por vez; um envio travado
-- (processo caiu entre o gateway e o banco) pode ser retomado depois de 10 minutos.
create or replace function public.claim_refund(p_refund_id uuid)
returns setof public.refunds language sql security definer set search_path = public as $$
  update public.refunds
     set status = 'enviando', claimed_at = now(), attempts = attempts + 1
   where id = p_refund_id
     and (status in ('pendente', 'falhou')
          or (status = 'enviando' and claimed_at < now() - interval '10 minutes'))
  returning *
$$;

-- O gateway aceitou: marca o envio e o pedido como reembolsado (uma vez só).
-- Devolve true quando o pedido mudou agora (e-mail e histórico só nesse caso).
create or replace function public.mark_refund_sent(p_refund_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_refund public.refunds;
  v_rows   int;
begin
  update public.refunds
     set status = 'enviado', sent_at = coalesce(sent_at, now()), last_error = null
   where id = p_refund_id and status = 'enviando'
  returning * into v_refund;
  if not found then
    select * into v_refund from public.refunds where id = p_refund_id;
    if not found then
      raise exception 'ESTORNO_NAO_ENCONTRADO' using errcode = 'P0001';
    end if;
  end if;

  update public.orders
     set status = 'reembolsado', refunded_at = coalesce(refunded_at, now()),
         needs_refund = false, cancel_reason = v_refund.reason
   where id = v_refund.order_id and status <> 'reembolsado';
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end $$;

-- O gateway recusou ou não respondeu: nada muda no pedido; fica para nova tentativa.
create or replace function public.mark_refund_failed(p_refund_id uuid, p_error text)
returns void language sql security definer set search_path = public as $$
  update public.refunds set status = 'falhou', last_error = left(p_error, 1000)
   where id = p_refund_id and status = 'enviando'
$$;

-- Rotina: assume os estornos a reenviar (até 5 tentativas), sem disputar com quem já está enviando.
create or replace function public.claim_due_refunds()
returns setof public.refunds language sql security definer set search_path = public as $$
  update public.refunds r
     set status = 'enviando', claimed_at = now(), attempts = r.attempts + 1
   where r.id in (
     select id from public.refunds
      where attempts < 5
        and (status = 'falhou'
             or (status = 'pendente' and created_at < now() - interval '2 minutes')
             or (status = 'enviando' and claimed_at < now() - interval '10 minutes'))
      for update skip locked)
  returning r.*
$$;

-- -----------------------------------------------------------------------------
-- P0.2 · apply_payment_event
-- Aplica uma notificação do gateway numa única transação:
--   * moeda só real; alvo pedido ou assinatura;
--   * pagamento de pedido precisa ter sido criado no checkout e pertencer ao pedido;
--   * pagamento aprovado precisa ter o valor do pedido (ou do plano, na assinatura);
--   * status só avança: pendente → recusado/expirado → aprovado → estornado.
-- Resultado: pago | ja_pago | reembolsar | estorno_confirmado | registrado | repetido | ignorado
-- -----------------------------------------------------------------------------
create or replace function public.payment_status_rank(s public.payment_status)
returns int language sql immutable as $$
  select case s when 'pendente' then 0 when 'recusado' then 1 when 'expirado' then 1
                when 'aprovado' then 2 when 'estornado' then 3 end
$$;

create or replace function public.apply_payment_event(
  p_provider            text,
  p_provider_payment_id text,
  p_target              text,
  p_reference           uuid,
  p_status              public.payment_status,
  p_method              public.payment_method,
  p_gross               int,
  p_fee                 int,
  p_currency            text,
  p_paid_at             timestamptz,
  p_raw                 jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_pay      public.payments;
  v_order    public.orders;
  v_expected int;
  v_result   text;
  v_rows     int;
begin
  if p_currency is distinct from 'BRL' then
    raise exception 'PAGAMENTO_MOEDA_INVALIDA' using errcode = 'P0001';
  end if;
  if p_target not in ('order', 'subscription') or p_gross is null or p_gross < 0 then
    raise exception 'PAGAMENTO_NAO_CONFERE' using errcode = 'P0001';
  end if;

  select * into v_pay from public.payments
   where provider = p_provider and provider_payment_id = p_provider_payment_id
   for update;

  if found then
    if (p_target = 'order' and v_pay.order_id is distinct from p_reference)
       or (p_target = 'subscription' and v_pay.subscription_id is distinct from p_reference) then
      raise exception 'PAGAMENTO_NAO_CONFERE' using errcode = 'P0001';
    end if;
  elsif p_target = 'order' then
    -- toda cobrança de pedido nasce no checkout; desconhecida = não confiar
    raise exception 'PAGAMENTO_DESCONHECIDO' using errcode = 'P0001';
  else
    perform 1 from public.subscriptions where id = p_reference;
    if not found then
      raise exception 'ASSINATURA_NAO_ENCONTRADA' using errcode = 'P0001';
    end if;
  end if;

  -- valor esperado: total do pedido ou preço do plano
  if p_target = 'order' then
    select * into v_order from public.orders where id = p_reference for update;
    v_expected := v_order.total_cents;
  else
    select pl.price_cents into v_expected
      from public.subscriptions s join public.membership_plans pl on pl.id = s.plan_id
     where s.id = p_reference;
  end if;
  if p_status in ('aprovado', 'estornado') and p_gross <> v_expected then
    raise exception 'PAGAMENTO_VALOR_DIVERGENTE' using errcode = 'P0001';
  end if;

  if v_pay.id is null then
    insert into public.payments (subscription_id, provider, provider_payment_id, method, status,
                                 gross_cents, fee_cents, currency, paid_at, raw)
    values (p_reference, p_provider, p_provider_payment_id, p_method, p_status,
            p_gross, coalesce(p_fee, 0), p_currency, case when p_status = 'aprovado' then coalesce(p_paid_at, now()) end, p_raw)
    returning * into v_pay;
    return jsonb_build_object('resultado', 'registrado', 'payment_id', v_pay.id);
  end if;

  if v_pay.status = p_status then
    return jsonb_build_object('resultado', 'repetido', 'payment_id', v_pay.id);
  end if;
  if public.payment_status_rank(p_status) < public.payment_status_rank(v_pay.status)
     or v_pay.status = 'estornado'
     or (v_pay.status = 'aprovado' and p_status <> 'estornado') then
    return jsonb_build_object('resultado', 'ignorado', 'payment_id', v_pay.id);
  end if;

  update public.payments
     set status      = p_status,
         method      = coalesce(p_method, method),
         gross_cents = p_gross,
         fee_cents   = coalesce(p_fee, fee_cents),
         currency    = p_currency,
         paid_at     = case when p_status = 'aprovado' then coalesce(p_paid_at, now()) else paid_at end,
         refunded_at = case when p_status = 'estornado' then now() else refunded_at end,
         raw         = p_raw
   where id = v_pay.id;

  v_result := 'registrado';
  if p_target = 'order' and p_status = 'aprovado' then
    v_result := public.mark_order_paid(p_reference);
  elsif p_target = 'order' and p_status = 'estornado' then
    update public.refunds set status = 'confirmado', confirmed_at = now(), last_error = null
     where order_id = p_reference and status <> 'confirmado';
    update public.orders
       set status = 'reembolsado', refunded_at = coalesce(refunded_at, now()), needs_refund = false,
           cancel_reason = coalesce(cancel_reason, 'estorno_no_gateway')
     where id = p_reference and status <> 'reembolsado';
    get diagnostics v_rows = row_count;
    -- estorno feito direto no painel do gateway: o comprador ainda não foi avisado
    v_result := case when v_rows > 0 then 'estorno_confirmado' else 'registrado' end;
  end if;

  return jsonb_build_object('resultado', v_result, 'payment_id', v_pay.id);
end $$;

-- -----------------------------------------------------------------------------
-- Acesso: funções de escrita só para o servidor (chave de serviço)
-- -----------------------------------------------------------------------------
revoke execute on function public.request_refund(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.claim_refund(uuid) from public, anon, authenticated;
revoke execute on function public.mark_refund_sent(uuid) from public, anon, authenticated;
revoke execute on function public.mark_refund_failed(uuid, text) from public, anon, authenticated;
revoke execute on function public.claim_due_refunds() from public, anon, authenticated;
revoke execute on function public.apply_payment_event(text, text, text, uuid, public.payment_status,
  public.payment_method, int, int, text, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.request_refund(uuid, uuid, text) to service_role;
grant execute on function public.claim_refund(uuid) to service_role;
grant execute on function public.mark_refund_sent(uuid) to service_role;
grant execute on function public.mark_refund_failed(uuid, text) to service_role;
grant execute on function public.claim_due_refunds() to service_role;
grant execute on function public.apply_payment_event(text, text, text, uuid, public.payment_status,
  public.payment_method, int, int, text, timestamptz, jsonb) to service_role;
