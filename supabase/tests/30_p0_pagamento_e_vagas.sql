-- Testes de regressão da etapa 2 (P0.1, P0.2 e P0.6 do ROADMAP).
-- Usam lote, pessoas e pedidos próprios, sem depender do estado deixado pelos testes anteriores.

create or replace function pg_temp.check(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FALHOU: %', msg; end if;
end $$;

-- Espera um erro de negócio com o código dado.
create or replace function pg_temp.expect_error(sql text, code text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'FALHOU: esperava erro %, mas não houve erro', code;
exception when others then
  if sqlerrm like 'FALHOU:%' then raise; end if;
  perform pg_temp.check(sqlerrm = code, 'esperava ' || code || ', veio ' || sqlerrm);
end $$;

insert into public.people (id, name, email) values
  ('dddddddd-0000-0000-0000-000000000001', 'Pessoa Um', 'p0-um@exemplo.com'),
  ('dddddddd-0000-0000-0000-000000000002', 'Pessoa Dois', 'p0-dois@exemplo.com'),
  ('dddddddd-0000-0000-0000-000000000003', 'Pessoa Três', 'p0-tres@exemplo.com'),
  ('dddddddd-0000-0000-0000-000000000004', 'Pessoa Quatro', 'p0-quatro@exemplo.com'),
  ('dddddddd-0000-0000-0000-000000000005', 'Pessoa Cinco', 'p0-cinco@exemplo.com'),
  ('dddddddd-0000-0000-0000-000000000006', 'Pessoa Seis', 'p0-seis@exemplo.com');
-- cada pedido do teste é de um comprador diferente (P0.5: um pedido pendente por comprador e lote)

-- Lote de 4 peças, camisa a R$ 85,00.
insert into public.lots (id, slug, name, opens_at, closes_at, min_pieces, max_pieces, status)
values ('44444444-0000-0000-0000-0000000000a1', 'lote-p0', 'Lote P0',
        now() - interval '1 day', now() + interval '10 days', 0, 4, 'aberto');
insert into public.lot_offers (id, lot_id, product_id, price_cents, unit_cost_cents)
values ('55555555-0000-0000-0000-0000000000a1', '44444444-0000-0000-0000-0000000000a1',
        '11111111-0000-0000-0000-000000000001', 8500, 4200);

create or replace function pg_temp.pedido(p_person uuid, p_qty int) returns uuid language sql as $$
  select (public.create_order(p_person, '44444444-0000-0000-0000-0000000000a1',
    jsonb_build_array(jsonb_build_object('offer_id', '55555555-0000-0000-0000-0000000000a1',
      'quantity', p_qty, 'variant_id', '22222222-0000-0000-0000-000000000002')),
    'retirada', null, 0, 'site', null, '{}', null, 30)).id
$$;

-- Cobrança criada no checkout (o servidor grava o pagamento pendente).
create or replace function pg_temp.cobranca(p_order uuid, p_pid text) returns void language sql as $$
  insert into public.payments (order_id, provider, provider_payment_id, method, status, gross_cents)
  select id, 'teste', p_pid, 'pix', 'pendente', total_cents from public.orders where id = p_order
$$;

create temp table p0 (k text primary key, id uuid);
grant all on p0 to anon, authenticated, service_role;

-- =============================================================================
-- P0.1 · pagamento tardio não pode passar do máximo do lote
-- =============================================================================
do $$
declare a uuid; b uuid; r text;
begin
  a := pg_temp.pedido('dddddddd-0000-0000-0000-000000000001', 4);
  -- o Pix de A vence, mas a rotina ainda não rodou (status continua aguardando)
  update public.orders set expires_at = now() - interval '1 minute' where id = a;
  -- a vaga voltou: B compra as 4 peças e paga
  b := pg_temp.pedido('dddddddd-0000-0000-0000-000000000002', 4);
  perform pg_temp.check(public.mark_order_paid(b) = 'pago', 'B pago');
  -- A paga atrasado: não cabe mais
  r := public.mark_order_paid(a);
  perform pg_temp.check(r = 'reembolsar', 'P0.1: pagamento tardio sem vaga deve ir para estorno, veio ' || r);
  perform pg_temp.check(public.lot_pieces_sold('44444444-0000-0000-0000-0000000000a1') <= 4,
    'P0.1: lote não pode vender acima do máximo (vendidas: '
    || public.lot_pieces_sold('44444444-0000-0000-0000-0000000000a1') || ')');
  perform pg_temp.check((select needs_refund and status = 'cancelado' from public.orders where id = a),
    'P0.1: pedido tardio sem vaga fica cancelado e marcado para estorno');
  insert into p0 values ('b_pago', b);
end $$;

-- Preserva a regra existente: pagamento tardio que ainda cabe volta normalmente.
do $$
declare c uuid;
begin
  -- libera espaço: o lote passa a ter 8 peças
  update public.lots set max_pieces = 8 where id = '44444444-0000-0000-0000-0000000000a1';
  c := pg_temp.pedido('dddddddd-0000-0000-0000-000000000003', 2);
  update public.orders set expires_at = now() - interval '1 minute' where id = c;
  perform pg_temp.check(public.mark_order_paid(c) = 'pago', 'pagamento tardio que cabe no lote é aceito');
  insert into p0 values ('c_tardio_pago', c);
end $$;

-- =============================================================================
-- P0.2 · webhook confere valor, moeda, pagamento e pedido; status não regride
-- =============================================================================
do $$
declare d uuid; e uuid; r jsonb;
begin
  d := pg_temp.pedido('dddddddd-0000-0000-0000-000000000003', 1);
  e := pg_temp.pedido('dddddddd-0000-0000-0000-000000000004', 1);
  perform pg_temp.cobranca(d, 'pay_d');
  perform pg_temp.cobranca(e, 'pay_e');
  insert into p0 values ('d', d), ('e', e);

  -- valor diferente do total do pedido
  perform pg_temp.expect_error(format($q$select public.apply_payment_event('teste', 'pay_d', 'order', %L,
    'aprovado', 'pix', 100, 1, 'BRL', now(), '{}')$q$, d), 'PAGAMENTO_VALOR_DIVERGENTE');
  -- moeda diferente de real
  perform pg_temp.expect_error(format($q$select public.apply_payment_event('teste', 'pay_d', 'order', %L,
    'aprovado', 'pix', 8500, 84, 'USD', now(), '{}')$q$, d), 'PAGAMENTO_MOEDA_INVALIDA');
  -- pagamento de outro pedido
  perform pg_temp.expect_error(format($q$select public.apply_payment_event('teste', 'pay_e', 'order', %L,
    'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}')$q$, d), 'PAGAMENTO_NAO_CONFERE');
  -- pagamento que não foi criado no checkout
  perform pg_temp.expect_error(format($q$select public.apply_payment_event('teste', 'pay_inventado', 'order', %L,
    'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}')$q$, d), 'PAGAMENTO_DESCONHECIDO');
  perform pg_temp.check((select status = 'aguardando_pagamento' from public.orders where id = d),
    'P0.2: nenhuma notificação inválida confirma o pedido');

  -- notificação correta confirma
  r := public.apply_payment_event('teste', 'pay_d', 'order', d, 'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}');
  perform pg_temp.check(r->>'resultado' = 'pago', 'notificação válida confirma, veio ' || r::text);
  perform pg_temp.check((select status = 'pago' from public.orders where id = d), 'pedido pago');
  -- repetida: nada muda
  r := public.apply_payment_event('teste', 'pay_d', 'order', d, 'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}');
  perform pg_temp.check(r->>'resultado' = 'repetido', 'notificação repetida, veio ' || r::text);
  -- atrasada (pendente depois de aprovado): ignorada, sem regredir
  r := public.apply_payment_event('teste', 'pay_d', 'order', d, 'pendente', 'pix', 8500, 0, 'BRL', null, '{}');
  perform pg_temp.check(r->>'resultado' = 'ignorado', 'notificação fora de ordem é ignorada, veio ' || r::text);
  perform pg_temp.check((select status = 'aprovado' and paid_at is not null from public.payments where provider_payment_id = 'pay_d'),
    'P0.2: status do pagamento não regride');

  -- estorno feito direto no gateway: o pedido passa a reembolsado
  r := public.apply_payment_event('teste', 'pay_d', 'order', d, 'estornado', 'pix', 8500, 84, 'BRL', null, '{}');
  perform pg_temp.check(r->>'resultado' = 'estorno_confirmado', 'estorno confirmado, veio ' || r::text);
  perform pg_temp.check((select status = 'reembolsado' from public.orders where id = d), 'pedido estornado no gateway fica reembolsado');
  -- depois de estornado, nada volta a aprovado
  r := public.apply_payment_event('teste', 'pay_d', 'order', d, 'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}');
  perform pg_temp.check(r->>'resultado' = 'ignorado', 'aprovado depois de estornado é ignorado');
  perform pg_temp.check((select status = 'reembolsado' from public.orders where id = d), 'pedido continua reembolsado');
end $$;

-- Cobrança de assinatura: valor do plano conferido; a assinatura precisa existir.
do $$
declare r jsonb; v_sub uuid := 'cccccccc-0000-0000-0000-0000000000a1';
begin
  insert into public.subscriptions (id, person_id, plan_id, provider, provider_subscription_id)
  select v_sub, 'dddddddd-0000-0000-0000-000000000001', id, 'teste', 'sub_p0' from public.membership_plans where slug = 'alfa-1-mensal';
  perform pg_temp.expect_error(format($q$select public.apply_payment_event('teste', 'pay_sub_1', 'subscription', %L,
    'aprovado', 'cartao', 1, 0, 'BRL', now(), '{}')$q$, v_sub), 'PAGAMENTO_VALOR_DIVERGENTE');
  perform pg_temp.expect_error($q$select public.apply_payment_event('teste', 'pay_sub_x', 'subscription',
    'cccccccc-0000-0000-0000-0000000000ff', 'aprovado', 'cartao', 1200, 0, 'BRL', now(), '{}')$q$, 'ASSINATURA_NAO_ENCONTRADA');
  r := public.apply_payment_event('teste', 'pay_sub_1', 'subscription', v_sub, 'aprovado', 'cartao', 1200, 12, 'BRL', now(), '{}');
  perform pg_temp.check(r->>'resultado' = 'registrado', 'cobrança da assinatura registrada, veio ' || r::text);
  perform pg_temp.check((select subscription_id = v_sub and status = 'aprovado' from public.payments where provider_payment_id = 'pay_sub_1'),
    'pagamento ligado à assinatura');
end $$;

-- =============================================================================
-- P0.6 · estorno idempotente, sem confirmação indevida e recuperável
-- =============================================================================
do $$
declare b uuid := (select id from p0 where k = 'b_pago'); f uuid; r1 public.refunds; r2 public.refunds; n int; changed boolean;
begin
  perform pg_temp.cobranca(b, 'pay_b');
  update public.payments set status = 'aprovado', paid_at = now() where provider_payment_id = 'pay_b';

  -- pedido não pago não pode ser estornado
  f := pg_temp.pedido('dddddddd-0000-0000-0000-000000000005', 1);
  perform pg_temp.expect_error(format('select public.request_refund(%L, null, %L)', f, 'teste'), 'ACAO_INVALIDA');
  -- pedido pago sem pagamento aprovado registrado: não marca estorno sem devolver o dinheiro
  perform pg_temp.expect_error(format('select public.request_refund(%L, null, %L)',
    (select id from p0 where k = 'c_tardio_pago'), 'teste'), 'SEM_PAGAMENTO_APROVADO');
  perform pg_temp.check((select status = 'pago' from public.orders where id = (select id from p0 where k = 'c_tardio_pago')),
    'P0.6: sem pagamento aprovado o pedido não vira reembolsado');

  -- dois pedidos de estorno: um só registro, com a mesma chave
  r1 := public.request_refund(b, 'dddddddd-0000-0000-0000-000000000001', 'teste de estorno');
  r2 := public.request_refund(b, 'dddddddd-0000-0000-0000-000000000001', 'clique repetido');
  perform pg_temp.check(r1.id = r2.id and r1.amount_cents = 34000 and r1.provider_payment_id = 'pay_b',
    'estorno repetido devolve o mesmo registro');
  perform pg_temp.check((select status = 'pago' from public.orders where id = b), 'pedido só muda depois do gateway');

  -- só um processo pode mandar o estorno ao gateway
  select count(*) into n from public.claim_refund(r1.id);
  perform pg_temp.check(n = 1, 'primeiro clique assume o envio');
  select count(*) into n from public.claim_refund(r1.id);
  perform pg_temp.check(n = 0, 'segundo clique não envia de novo');

  -- gateway falhou: nada muda no pedido; pode tentar de novo
  perform public.mark_refund_failed(r1.id, 'timeout');
  perform pg_temp.check((select status = 'pago' from public.orders where id = b), 'falha no gateway não confirma estorno');
  select count(*) into n from public.claim_due_refunds();
  perform pg_temp.check(n = 1, 'rotina retoma estorno que falhou');

  -- gateway confirmou: pedido reembolsado uma única vez
  changed := public.mark_refund_sent(r1.id);
  perform pg_temp.check(changed, 'primeira confirmação muda o pedido');
  perform pg_temp.check((select status = 'reembolsado' and not needs_refund and refunded_at is not null
    from public.orders where id = b), 'pedido reembolsado');
  changed := public.mark_refund_sent(r1.id);
  perform pg_temp.check(not changed, 'confirmação repetida não muda nada');
  perform pg_temp.check((select attempts = 2 from public.refunds where id = r1.id), 'tentativas contadas');

  -- notificação de estorno do gateway fecha o registro
  perform public.apply_payment_event('teste', 'pay_b', 'order', b, 'estornado', 'pix', 34000, 0, 'BRL', null, '{}');
  perform pg_temp.check((select status = 'confirmado' from public.refunds where id = r1.id), 'estorno confirmado pelo gateway');
  select count(*) into n from public.claim_due_refunds();
  perform pg_temp.check(n = 0, 'nada a reenviar');
end $$;

-- Envio travado (processo caiu entre o gateway e o banco) é retomado depois de 10 minutos.
do $$
declare g uuid; r public.refunds; n int;
begin
  g := pg_temp.pedido('dddddddd-0000-0000-0000-000000000006', 1);
  perform pg_temp.cobranca(g, 'pay_g');
  perform public.apply_payment_event('teste', 'pay_g', 'order', g, 'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}');
  r := public.request_refund(g, null, 'queda no meio');
  perform public.claim_refund(r.id);
  select count(*) into n from public.claim_due_refunds();
  perform pg_temp.check(n = 0, 'envio em andamento não é retomado');
  update public.refunds set claimed_at = now() - interval '11 minutes' where id = r.id;
  select count(*) into n from public.claim_due_refunds();
  perform pg_temp.check(n = 1, 'envio travado é retomado com a mesma chave');
end $$;

-- =============================================================================
-- Acesso: só o servidor executa as funções novas; estornos só para o financeiro
-- =============================================================================
set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-00000000000a';
select pg_temp.check((select count(*) from public.refunds) = 0, 'aluno não vê estornos');
do $$ begin
  perform public.request_refund((select id from p0 where k = 'b_pago'), null, 'x');
  raise exception 'FALHOU: aluno executou request_refund';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.apply_payment_event('teste', 'pay_b', 'order', (select id from p0 where k = 'b_pago'),
    'aprovado', 'pix', 1, 0, 'BRL', now(), '{}');
  raise exception 'FALHOU: aluno executou apply_payment_event';
exception when insufficient_privilege then null; end $$;
reset role;
reset request.jwt.claim.sub;

\echo 'P0 pagamento e vagas OK'
