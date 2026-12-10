#!/usr/bin/env bash
# Testes de operações simultâneas (duas sessões do banco ao mesmo tempo).
# A sessão A abre uma transação, faz a operação e segura as travas por 1 s;
# a sessão B começa 0,3 s depois e tem de esperar ou ser recusada.
# Rodado por scripts/test-db.sh, que define PGHOST, PGPORT, PGUSER e PGDATABASE.
set -euo pipefail

T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
q() { psql -X -q -At -v ON_ERROR_STOP=1 "$@"; }
fail() { echo "FALHOU: $*" >&2; echo "--- sessão A:" >&2; cat "$T/a" >&2 || true; echo "--- sessão B:" >&2; cat "$T/b" >&2 || true; exit 1; }

# Roda $1 na sessão A (segurando as travas) e $2 na sessão B, ao mesmo tempo.
par() {
  (q -c "begin" -c "$1" -c "select pg_sleep(1)" -c "commit" >"$T/a" 2>&1 || true) &
  sleep 0.3
  (q -c "$2" >"$T/b" 2>&1 || true) &
  wait
}

LOT=44444444-0000-0000-0000-0000000000c1
OFFER=55555555-0000-0000-0000-0000000000c1
VARIANT=22222222-0000-0000-0000-000000000002

q <<SQL
insert into public.people (id, name, email) values
  ('ffffffff-0000-0000-0000-000000000001', 'Concorrente Um', 'conc-um@exemplo.com'),
  ('ffffffff-0000-0000-0000-000000000002', 'Concorrente Dois', 'conc-dois@exemplo.com'),
  ('ffffffff-0000-0000-0000-000000000003', 'Concorrente Três', 'conc-tres@exemplo.com'),
  ('ffffffff-0000-0000-0000-000000000004', 'Concorrente Quatro', 'conc-quatro@exemplo.com');
insert into public.lots (id, slug, name, opens_at, closes_at, min_pieces, max_pieces, status)
values ('$LOT', 'lote-concorrencia', 'Lote concorrência', now() - interval '1 day', now() + interval '10 days', 0, 3, 'aberto');
insert into public.lot_offers (id, lot_id, product_id, price_cents) values
  ('$OFFER', '$LOT', '11111111-0000-0000-0000-000000000001', 8500);
create function public.t_pedido(p_person uuid, p_qty int) returns uuid language sql as \$\$
  select (public.create_order(p_person, '$LOT',
    jsonb_build_array(jsonb_build_object('offer_id', '$OFFER', 'quantity', p_qty, 'variant_id', '$VARIANT')),
    'retirada', null, 0, 'site', null, '{}', null, 30)).id
\$\$;
SQL
sold() { q -c "select public.lot_pieces_sold('$LOT')"; }
reserved() { q -c "select public.lot_pieces_reserved('$LOT')"; }

# 1) Dois compradores disputam as últimas vagas ao mesmo tempo -----------------------------
par "select public.t_pedido('ffffffff-0000-0000-0000-000000000001', 2)" \
    "select public.t_pedido('ffffffff-0000-0000-0000-000000000002', 2)"
grep -q LOTE_ESGOTADO "$T/b" || fail "1) a segunda compra simultânea deveria ver o lote esgotado"
[ "$(reserved)" = 2 ] || fail "1) reserva deveria ser 2, é $(reserved)"
echo "concorrência 1: compras simultâneas não passam do máximo"

# 2) Dois pagamentos tardios chegam juntos e só cabe um -------------------------------------
q -c "update public.orders set expires_at = now() - interval '1 minute' where lot_id = '$LOT'"
B="$(q -c "select public.t_pedido('ffffffff-0000-0000-0000-000000000002', 2)")"
q -c "update public.orders set expires_at = now() - interval '1 minute' where id = '$B'"
A="$(q -c "select id from public.orders where lot_id = '$LOT' and person_id = 'ffffffff-0000-0000-0000-000000000001'")"
par "select public.mark_order_paid('$A')" "select public.mark_order_paid('$B')"
grep -qx pago "$T/a" || fail "2) o primeiro pagamento tardio cabia e deveria ser aceito"
grep -qx reembolsar "$T/b" || fail "2) o segundo pagamento tardio não cabe e deveria ir para estorno"
[ "$(sold)" -le 3 ] || fail "2) lote vendeu $(sold) peças com máximo 3"
echo "concorrência 2: pagamentos tardios simultâneos não passam do máximo"

# 3) A mesma notificação de pagamento chega duas vezes ao mesmo tempo -----------------------
q -c "update public.lots set max_pieces = 10 where id = '$LOT'"
C="$(q -c "select public.t_pedido('ffffffff-0000-0000-0000-000000000003', 1)")"
q -c "insert into public.payments (order_id, provider, provider_payment_id, method, status, gross_cents) values ('$C', 'teste', 'pay_conc', 'pix', 'pendente', 8500)"
EV="select public.apply_payment_event('teste', 'pay_conc', 'order', '$C', 'aprovado', 'pix', 8500, 84, 'BRL', now(), '{}')->>'resultado'"
par "$EV" "$EV"
grep -qx pago "$T/a" || fail "3) a primeira notificação deveria confirmar"
grep -qx repetido "$T/b" || fail "3) a notificação simultânea deveria ser tratada como repetida"
echo "concorrência 3: notificação duplicada simultânea confirma uma vez"

# 4) Dois pedidos de estorno ao mesmo tempo: só um vai ao gateway ----------------------------
q -c "update public.payments set status = 'aprovado' where provider_payment_id = 'pay_conc'"
R="$(q -c "select (public.request_refund('$C', null, 'concorrência')).id")"
par "select count(*) from public.claim_refund('$R')" "select count(*) from public.claim_refund('$R')"
grep -qx 1 "$T/a" || fail "4) a primeira sessão deveria assumir o estorno"
grep -qx 0 "$T/b" || fail "4) a segunda sessão não pode mandar o estorno de novo"
echo "concorrência 4: estorno simultâneo vai uma única vez ao gateway"

# 5) O mesmo comprador cria dois pedidos ao mesmo tempo: só um fica pendente (P0.5) --------
par "select public.t_pedido('ffffffff-0000-0000-0000-000000000004', 1)" \
    "select public.t_pedido('ffffffff-0000-0000-0000-000000000004', 1)"
grep -q PEDIDO_PENDENTE_EXISTENTE "$T/b" || fail "5) o segundo pedido simultâneo do mesmo comprador deveria ser recusado"
[ "$(q -c "select count(*) from public.orders where person_id = 'ffffffff-0000-0000-0000-000000000004'")" = 1 ] \
  || fail "5) o comprador ficou com mais de um pedido"
echo "concorrência 5: um único pedido pendente por comprador mesmo em pedidos simultâneos"

q -c "drop function public.t_pedido(uuid, int)"
echo "concorrência OK"
