import "server-only";
import { audit } from "../audit";
import type { Person } from "../auth";
import type { CheckoutInput } from "../domain/schemas";
import { shippingCents, type OrderStatus } from "../domain/rules";
import { sendEmail, templates } from "../email";
import { env } from "../env";
import { AppError, fromDbError } from "../errors";
import { payments } from "../payments";
import type { PaymentMethod } from "../payments/types";
import { adminDb } from "../supabase/admin";

export interface OrderRow {
  id: string;
  code: string;
  person_id: string;
  lot_id: string;
  status: OrderStatus;
  delivery_method: "retirada" | "correios";
  total_cents: number;
  pickup_code: string | null;
  expires_at: string | null;
  needs_refund: boolean;
}

export interface CheckoutResult {
  pedido: { id: string; codigo: string; total_cents: number; status: OrderStatus; expira_em: string | null };
  pagamento: {
    metodo: PaymentMethod;
    pix_copia_e_cola: string | null;
    pix_qr_base64: string | null;
    link_pagamento: string | null;
    expira_em: string | null;
  };
}

interface CreateParams {
  person: Person;
  lotId: string;
  items: CheckoutInput["itens"];
  delivery: "retirada" | "correios";
  address?: CheckoutInput["endereco"];
  method: PaymentMethod;
  coupon?: string;
  utm: Record<string, string | undefined>;
  channel: "site" | "plantao";
  createdBy?: string | null;
}

/** Cria o pedido (reserva no lote) e a cobrança no gateway. */
export async function createOrderAndCharge(p: CreateParams): Promise<CheckoutResult> {
  const e = env();
  const db = adminDb();

  const { data: order, error } = await db.rpc("create_order", {
    p_person_id: p.person.id,
    p_lot_id: p.lotId,
    p_items: p.items,
    p_delivery_method: p.delivery,
    p_shipping_address: p.address ?? null,
    p_shipping_cents: shippingCents(p.delivery, e.SHIPPING_FLAT_CENTS),
    p_channel: p.channel,
    p_coupon_code: p.coupon ?? null,
    p_utm: p.utm,
    p_created_by: p.createdBy ?? null,
    p_expires_minutes: e.PIX_EXPIRATION_MINUTES,
  });
  if (error) throw fromDbError(error);
  const o = order as OrderRow & { total_cents: number };

  // Pedido de valor zero (cupom de 100%): confirma direto, sem gateway.
  if (o.total_cents === 0) {
    await db.rpc("mark_order_paid", { p_order_id: o.id });
    await sendConfirmation(o.id);
    return {
      pedido: { id: o.id, codigo: o.code, total_cents: 0, status: "pago", expira_em: null },
      pagamento: { metodo: p.method, pix_copia_e_cola: null, pix_qr_base64: null, link_pagamento: null, expira_em: null },
    };
  }

  const { data: lot } = await db.from("lots").select("name").eq("id", p.lotId).single();
  let charge;
  try {
    charge = await payments().createCharge({
      orderId: o.id,
      orderCode: o.code,
      amountCents: o.total_cents,
      method: p.method,
      payer: { name: p.person.name, email: p.person.email, cpf: p.person.cpf },
      description: `Alfa Adrenérgica · ${lot?.name ?? "pedido"} · ${o.code}`,
      expiresAt: new Date(o.expires_at ?? Date.now() + e.PIX_EXPIRATION_MINUTES * 60_000),
    });
  } catch (err) {
    // sem cobrança, o pedido não pode segurar vaga no lote
    await db
      .from("orders")
      .update({ status: "cancelado", cancelled_at: new Date().toISOString(), cancel_reason: "falha_no_gateway" })
      .eq("id", o.id);
    throw new AppError("PAGAMENTO_FALHOU", String(err));
  }

  const { error: payErr } = await db.from("payments").insert({
    order_id: o.id,
    provider: payments().name,
    provider_payment_id: charge.providerPaymentId,
    method: p.method,
    status: charge.status,
    gross_cents: o.total_cents,
    checkout_url: charge.checkoutUrl ?? null,
    pix_copy_paste: charge.pixCopyPaste ?? null,
    pix_qr_base64: charge.pixQrBase64 ?? null,
    expires_at: charge.expiresAt?.toISOString() ?? o.expires_at,
  });
  if (payErr) throw new AppError("ERRO_INTERNO", payErr.message);

  return {
    pedido: { id: o.id, codigo: o.code, total_cents: o.total_cents, status: o.status, expira_em: o.expires_at },
    pagamento: {
      metodo: p.method,
      pix_copia_e_cola: charge.pixCopyPaste ?? null,
      pix_qr_base64: charge.pixQrBase64 ?? null,
      link_pagamento: charge.checkoutUrl ?? null,
      expira_em: charge.expiresAt?.toISOString() ?? o.expires_at,
    },
  };
}

/** E-mail de pagamento confirmado, com o código de retirada quando houver. */
export async function sendConfirmation(orderId: string) {
  const db = adminDb();
  const { data } = await db
    .from("orders")
    .select("code, total_cents, delivery_method, pickup_code, people(name, email), lots(name), order_items(quantity, description)")
    .eq("id", orderId)
    .single();
  if (!data) return;
  const d = data as unknown as {
    code: string;
    total_cents: number;
    delivery_method: string;
    pickup_code: string | null;
    people: { name: string; email: string };
    lots: { name: string };
    order_items: { quantity: number; description: string }[];
  };
  await sendEmail(
    d.people.email,
    templates.pedidoConfirmado({
      nome: d.people.name,
      codigoPedido: d.code,
      totalCents: d.total_cents,
      itens: d.order_items.map((i) => `${i.quantity}x ${i.description}`).join(", "),
      retirada: d.delivery_method === "retirada",
      codigoRetirada: d.pickup_code,
      lote: d.lots.name,
    }),
  );
}

interface RefundRow {
  id: string;
  order_id: string;
  payment_id: string | null;
  provider_payment_id: string | null;
  amount_cents: number;
  reason: string;
  requested_by: string | null;
}

/**
 * Estorno pedido pelo financeiro (ou pelo cancelamento do lote).
 * Idempotente: o banco guarda um único estorno por pedido (refunds), e só um
 * processo por vez consegue mandá-lo ao gateway. Repetir a chamada enquanto
 * outro envio está em andamento, ou depois de feito, não estorna de novo.
 * Retorna "enviado" (feito agora) ou "em_andamento" (já feito ou sendo feito).
 */
export async function refundOrder(orderId: string, actorId: string | null, reason: string): Promise<"enviado" | "em_andamento"> {
  const db = adminDb();
  const { data: refund, error } = await db.rpc("request_refund", { p_order_id: orderId, p_actor: actorId, p_reason: reason });
  if (error) throw fromDbError(error);
  const { data: claimed, error: claimErr } = await db.rpc("claim_refund", { p_refund_id: (refund as RefundRow).id });
  if (claimErr) throw fromDbError(claimErr);
  const r = (claimed as RefundRow[] | null)?.[0];
  if (!r) return "em_andamento";
  await sendClaimedRefund(r);
  return "enviado";
}

/** Retoma estornos que falharam ou ficaram pela metade (chamado pela rotina). */
export async function retryDueRefunds(): Promise<{ enviados: number; falhas: number }> {
  const { data, error } = await adminDb().rpc("claim_due_refunds");
  if (error) throw fromDbError(error);
  let enviados = 0;
  let falhas = 0;
  for (const r of (data ?? []) as RefundRow[]) {
    try {
      await sendClaimedRefund(r);
      enviados++;
    } catch (err) {
      falhas++;
      console.error("[estorno] nova tentativa falhou", r.id, err);
    }
  }
  return { enviados, falhas };
}

// Manda ao gateway um estorno já assumido (claim). A chave de idempotência é o id do
// registro: se o processo cair depois do gateway e antes do banco, o reenvio pela
// rotina usa a mesma chave e o gateway não devolve o dinheiro duas vezes.
async function sendClaimedRefund(r: RefundRow) {
  const db = adminDb();
  if (r.payment_id && r.provider_payment_id) {
    try {
      await payments().refund(r.provider_payment_id, r.amount_cents, r.id);
    } catch (err) {
      await db.rpc("mark_refund_failed", { p_refund_id: r.id, p_error: String(err) });
      throw new AppError("ESTORNO_FALHOU", String(err));
    }
  }
  const { data: changed, error } = await db.rpc("mark_refund_sent", { p_refund_id: r.id });
  if (error) throw fromDbError(error); // o gateway já estornou; a rotina conclui o registro com a mesma chave
  if (!changed) return; // pedido já estava reembolsado: sem e-mail nem histórico repetidos

  // o status do pagamento muda quando o gateway confirmar o estorno pela notificação
  await audit({ actor: r.requested_by, action: "pedido.estorno", entity: "orders", entityId: r.order_id, after: { status: "reembolsado", reason: r.reason, estorno: r.id } });
  const { data: order } = await db.from("orders").select("code, total_cents, people(name, email)").eq("id", r.order_id).single();
  const o = order as unknown as { code: string; total_cents: number; people: { name: string; email: string } } | null;
  if (o) {
    await sendEmail(
      o.people.email,
      templates.pedidoReembolsado({ nome: o.people.name, codigoPedido: o.code, totalCents: o.total_cents, motivo: r.reason }),
    );
  }
}
