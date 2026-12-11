-- Testes de regressão da P0.5: limites contra reservas abusivas, aplicados no banco.
-- Padrão aprovado (opção A): 1 pedido pendente por comprador e lote; até 10 peças por
-- pedido; até 5 pedidos por hora por comprador e lote. Os dois últimos são configuráveis
-- por lote, só pelo admin, dentro de faixas seguras, com registro no histórico.

create or replace function pg_temp.check(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FALHOU: %', msg; end if;
end $$;

create or replace function pg_temp.expect_error(sql text, code text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'FALHOU: esperava erro %, mas não houve erro', code;
exception when others then
  if sqlerrm like 'FALHOU:%' then raise; end if;
  perform pg_temp.check(sqlerrm = code, 'esperava ' || code || ', veio ' || sqlerrm);
end $$;

insert into public.people (id, name, email) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'Comprador Limite', 'limite-um@exemplo.com'),
  ('eeeeeeee-0000-0000-0000-000000000002', 'Outro Comprador', 'limite-dois@exemplo.com');

insert into public.lots (id, slug, name, opens_at, closes_at, min_pieces, max_pieces, status)
values ('44444444-0000-0000-0000-0000000000b1', 'lote-limites', 'Lote limites',
        now() - interval '1 day', now() + interval '10 days', 0, 500, 'aberto');
insert into public.lot_offers (id, lot_id, product_id, kit_id, price_cents)
values ('55555555-0000-0000-0000-0000000000b1', '44444444-0000-0000-0000-0000000000b1',
        '11111111-0000-0000-0000-000000000001', null, 8500),
       ('55555555-0000-0000-0000-0000000000b2', '44444444-0000-0000-0000-0000000000b1',
        null, '33333333-0000-0000-0000-000000000001', 11000);

-- Pedido de N camisas (1 peça cada) no lote de teste.
create or replace function pg_temp.pedido(p_person uuid, p_qty int) returns uuid language sql as $$
  select (public.create_order(p_person, '44444444-0000-0000-0000-0000000000b1',
    jsonb_build_array(jsonb_build_object('offer_id', '55555555-0000-0000-0000-0000000000b1',
      'quantity', p_qty, 'variant_id', '22222222-0000-0000-0000-000000000002')),
    'retirada', null, 0, 'site', null, '{}', null, 30)).id
$$;
-- Pedido de N kits (2 peças cada).
create or replace function pg_temp.pedido_kit(p_person uuid, p_qty int) returns uuid language sql as $$
  select (public.create_order(p_person, '44444444-0000-0000-0000-0000000000b1',
    jsonb_build_array(jsonb_build_object('offer_id', '55555555-0000-0000-0000-0000000000b2', 'quantity', p_qty,
      'selections', jsonb_build_array(
        jsonb_build_object('product_id', '11111111-0000-0000-0000-000000000001', 'variant_id', '22222222-0000-0000-0000-000000000002'),
        jsonb_build_object('product_id', '11111111-0000-0000-0000-000000000003', 'variant_id', '22222222-0000-0000-0000-000000000006')))),
    'retirada', null, 0, 'site', null, '{}', null, 30)).id
$$;

-- Padrões do lote
select pg_temp.check((select max_pieces_per_order = 10 and max_orders_per_hour = 5
  from public.lots where id = '44444444-0000-0000-0000-0000000000b1'), 'padrão: 10 peças por pedido e 5 pedidos por hora');

-- 1) Peças por pedido (kits contam as peças de dentro) ------------------------------------
select pg_temp.expect_error($$select pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 11)$$, 'PEDIDO_ACIMA_DO_LIMITE');
select pg_temp.expect_error($$select pg_temp.pedido_kit('eeeeeeee-0000-0000-0000-000000000001', 6)$$, 'PEDIDO_ACIMA_DO_LIMITE');
select pg_temp.check(public.lot_pieces_reserved('44444444-0000-0000-0000-0000000000b1') = 0, 'pedido recusado não reserva nada');

-- 2) Um único pedido pendente por comprador e lote ----------------------------------------
create temp table lim (k text primary key, id uuid);
grant all on lim to anon, authenticated, service_role;
insert into lim select 'primeiro', pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 10);
select pg_temp.expect_error($$select pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1)$$, 'PEDIDO_PENDENTE_EXISTENTE');
-- outro comprador não é afetado
select pg_temp.check(pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000002', 1) is not null, 'outro comprador compra normalmente');
-- Pix vencido deixa de contar como pendente
update public.orders set expires_at = now() - interval '1 minute' where id = (select id from lim where k = 'primeiro');
select pg_temp.check(pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1) is not null, 'com o Pix vencido pode pedir de novo');
-- pedido pago também não bloqueia
select public.mark_order_paid(id) from public.orders
 where person_id = 'eeeeeeee-0000-0000-0000-000000000001' and status = 'aguardando_pagamento' and expires_at > now();
select pg_temp.check(pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1) is not null, 'depois de pagar pode fazer outro pedido');

-- 3) Pedidos por hora (contam todos os criados na última hora, inclusive cancelados) ----
-- até aqui o comprador 1 criou 3 pedidos na última hora; cancela o pendente e cria mais 2
update public.orders set status = 'cancelado', cancelled_at = now(), cancel_reason = 'teste'
 where person_id = 'eeeeeeee-0000-0000-0000-000000000001' and status = 'aguardando_pagamento';
do $$ declare v_id uuid; begin
  v_id := pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1);
  update public.orders set status = 'cancelado', cancelled_at = now(), cancel_reason = 'teste' where orders.id = v_id;
  v_id := pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1);
  update public.orders set status = 'cancelado', cancelled_at = now(), cancel_reason = 'teste' where orders.id = v_id;
end $$;
select pg_temp.expect_error($$select pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1)$$, 'LIMITE_DE_PEDIDOS_POR_HORA');
-- pedidos de mais de uma hora atrás não contam
update public.orders set created_at = now() - interval '61 minutes'
 where person_id = 'eeeeeeee-0000-0000-0000-000000000001';
select pg_temp.check(pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000001', 1) is not null, 'janela de uma hora');

-- 4) Configuração por lote: só admin, dentro das faixas, com histórico --------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-0000000000e1', 'admin-limites@exemplo.com'),
  ('aaaaaaaa-0000-0000-0000-0000000000e2', 'produtos-limites@exemplo.com');
insert into public.people (id, auth_user_id, name, email) values
  ('eeeeeeee-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-0000000000e1', 'Admin Limites', 'admin-limites@exemplo.com'),
  ('eeeeeeee-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-0000000000e2', 'Produtos Limites', 'produtos-limites@exemplo.com');
insert into public.staff_roles (person_id, role) values
  ('eeeeeeee-0000-0000-0000-0000000000a1', 'admin'),
  ('eeeeeeee-0000-0000-0000-0000000000a2', 'produtos');

-- faixas seguras: 1 a 40 peças por pedido, 1 a 20 pedidos por hora
select pg_temp.expect_error($$select public.set_lot_order_limits('44444444-0000-0000-0000-0000000000b1', 41, 5, 'eeeeeeee-0000-0000-0000-0000000000a1')$$, 'LIMITE_FORA_DA_FAIXA');
select pg_temp.expect_error($$select public.set_lot_order_limits('44444444-0000-0000-0000-0000000000b1', 0, 5, 'eeeeeeee-0000-0000-0000-0000000000a1')$$, 'LIMITE_FORA_DA_FAIXA');
select pg_temp.expect_error($$select public.set_lot_order_limits('44444444-0000-0000-0000-0000000000b1', 10, 21, 'eeeeeeee-0000-0000-0000-0000000000a1')$$, 'LIMITE_FORA_DA_FAIXA');
-- quem não é admin não altera, nem pela função
select pg_temp.expect_error($$select public.set_lot_order_limits('44444444-0000-0000-0000-0000000000b1', 20, 5, 'eeeeeeee-0000-0000-0000-0000000000a2')$$, 'SEM_PERMISSAO');

select public.set_lot_order_limits('44444444-0000-0000-0000-0000000000b1', 20, 8, 'eeeeeeee-0000-0000-0000-0000000000a1');
select pg_temp.check((select max_pieces_per_order = 20 and max_orders_per_hour = 8
  from public.lots where id = '44444444-0000-0000-0000-0000000000b1'), 'admin alterou os limites');
select pg_temp.check((select count(*) = 1 from public.audit_log
  where entity = 'lots' and entity_id = '44444444-0000-0000-0000-0000000000b1' and action = 'lote.limites'
    and actor_person_id = 'eeeeeeee-0000-0000-0000-0000000000a1'
    and before->>'max_pieces_per_order' = '10' and after->>'max_pieces_per_order' = '20'), 'alteração no histórico, com antes, depois e autor');
insert into public.people (id, name, email) values ('eeeeeeee-0000-0000-0000-000000000003', 'Terceiro', 'limite-tres@exemplo.com');
select pg_temp.check(pg_temp.pedido('eeeeeeee-0000-0000-0000-000000000003', 15) is not null, 'limite novo (20 peças) vale');

-- direto no banco, com a sessão do diretor (como faria o painel)
set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-0000000000e2';
do $$ begin
  update public.lots set max_pieces_per_order = 40 where id = '44444444-0000-0000-0000-0000000000b1';
  raise exception 'FALHOU: produtos alterou o limite direto no banco';
exception when others then
  if sqlerrm like 'FALHOU:%' then raise; end if;
  perform pg_temp.check(sqlerrm = 'SEM_PERMISSAO', 'produtos não altera limites, veio ' || sqlerrm);
end $$;
do $$ begin
  insert into public.lots (slug, name, opens_at, closes_at, max_pieces_per_order)
  values ('lote-produtos-40', 'Lote 40', now(), now() + interval '1 day', 40);
  raise exception 'FALHOU: produtos criou lote com limite fora do padrão';
exception when others then
  if sqlerrm like 'FALHOU:%' then raise; end if;
  perform pg_temp.check(sqlerrm = 'SEM_PERMISSAO', 'produtos não cria lote com limite próprio, veio ' || sqlerrm);
end $$;
-- produtos continua criando lotes com o padrão e editando o resto do lote normalmente
insert into public.lots (slug, name, opens_at, closes_at) values ('lote-produtos-padrao', 'Lote padrão', now(), now() + interval '1 day');
update public.lots set description = 'editado pelo produtos' where id = '44444444-0000-0000-0000-0000000000b1';
set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-0000000000e1';
do $$ begin
  update public.lots set max_orders_per_hour = 99 where id = '44444444-0000-0000-0000-0000000000b1';
  raise exception 'FALHOU: valor fora da faixa aceito';
exception when check_violation then null; end $$;
update public.lots set max_orders_per_hour = 6 where id = '44444444-0000-0000-0000-0000000000b1';
reset role;
reset request.jwt.claim.sub;
select pg_temp.check((select description = 'editado pelo produtos' and max_orders_per_hour = 6
  from public.lots where id = '44444444-0000-0000-0000-0000000000b1'), 'edição do produtos e do admin gravadas');
select pg_temp.check((select count(*) = 2 from public.audit_log
  where entity = 'lots' and entity_id = '44444444-0000-0000-0000-0000000000b1' and action = 'lote.limites'), 'alteração direta do admin também vai para o histórico');
select pg_temp.check((select actor_person_id = 'eeeeeeee-0000-0000-0000-0000000000a1' from public.audit_log
  where action = 'lote.limites' order by id desc limit 1), 'autor da alteração direta registrado');

\echo 'P0.5 limites de reserva OK'
