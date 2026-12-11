import "server-only";
import { sendEmail, templates } from "../email";
import { AppError, fromDbError } from "../errors";
import { payments } from "../payments";
import type { NormalizedEvent } from "../payments/types";
import { adminDb } from "../supabase/admin";
import { notifyStaff } from "./notify";
import { sendConfirmation } from "./orders";
import { onSubscriptionEvent } from "./subscriptions";

// Recusas que precisam de alguém do financeiro olhando (dinheiro pode ter entrado).
const ALERT_FINANCE = ["PAGAMENTO_VALOR_DIVERGENTE", "PAGAMENTO_MOEDA_INVALIDA", "PAGAMENTO_NAO_CONFERE"];

/**
 * Processa uma notificação do gateway.
 *  1. valida a assinatura (o provedor lança erro se não bater);
 *  2. guarda o evento uma única vez (notificação repetida é ignorada);
 *  3. aplica o pagamento no banco numa única operação (apply_payment_event), que confere
 *     valor, moeda, pagamento e pedido e não deixa status regredir;
 *  4. manda os e-mails do resultado.
 * O status do pagamento só muda por aqui: ninguém edita à mão.
 */
export async function handleWebhook(rawBody: string, headers: Headers): Promise<{ processado: boolean; motivo?: string }> {
  const provider = payments();
  let event: NormalizedEvent;
  try {
    event = await provider.parseWebhook(rawBody, headers);
  } catch (err) {
    throw new AppError("WEBHOOK_INVALIDO", String(err));
  }

  const db = adminDb();
  const { data: inserted, error: insErr } = await db
    .from("webhook_events")
    .upsert(
      { provider: provider.name, event_id: event.eventId, type: event.kind, payload: event.raw as object },
      { onConflict: "provider,event_id", ignoreDuplicates: true },
    )
    .select("id, processed_at, error");
  if (insErr) throw new AppError("ERRO_INTERNO", insErr.message);

  let row: { id: string; processed_at: string | null; error: string | null } | undefined = inserted?.[0];
  if (!row) {
    const { data: existing } = await db
      .from("webhook_events")
      .select("id, processed_at, error")
      .eq("provider", provider.name)
      .eq("event_id", event.eventId)
      .single();
    if (existing?.processed_at) return { processado: false, motivo: "evento repetido" };
    row = existing ?? undefined;
  }

  try {
    if (event.kind === "payment") await applyPayment(provider.name, event);
    else await onSubscriptionEvent(event.reference, event.event, event.periodEnd, event.providerSubscriptionId);

    await db.from("webhook_events").update({ processed_at: new Date().toISOString(), error: null }).eq("id", row!.id);
    return { processado: true };
  } catch (err) {
    // o gateway vai reenviar; o erro fica registrado para o admin ver
    await db.from("webhook_events").update({ error: String(err) }).eq("id", row!.id);
    // avisa o financeiro uma vez (nas retentativas o erro já estava registrado)
    if (err instanceof AppError && ALERT_FINANCE.includes(err.code) && !row?.error && event.kind === "payment") {
      await notifyStaff(["financeiro"], {
        subject: `Pagamento recusado pelo sistema: ${err.code === "PAGAMENTO_VALOR_DIVERGENTE" ? "valor divergente" : err.message}`,
        text: `O gateway avisou um pagamento que não confere (${err.code}).\nPagamento no gateway: ${event.providerPaymentId}\nReferência: ${event.reference}\nValor informado: ${event.grossCents} centavos (${event.currency}).\nO pedido não foi confirmado. Confira no painel do gateway.`,
      });
    }
    throw err;
  }
}

async function applyPayment(providerName: string, ev: Extract<NormalizedEvent, { kind: "payment" }>) {
  const db = adminDb();
  const { data, error } = await db.rpc("apply_payment_event", {
    p_provider: providerName,
    p_provider_payment_id: ev.providerPaymentId,
    p_target: ev.target,
    p_reference: ev.reference,
    p_status: ev.status,
    p_method: ev.method,
    p_gross: ev.grossCents,
    p_fee: ev.feeCents,
    p_currency: ev.currency,
    p_paid_at: ev.paidAt?.toISOString() ?? null,
    p_raw: ev.raw as object,
  });
  if (error) throw fromDbError(error);
  const result = (data as { resultado: string }).resultado;

  if (ev.target !== "order") return; // assinatura: o evento "subscription" é quem muda o status do sócio
  if (result === "pago") {
    await sendConfirmation(ev.reference);
  } else if (result === "reembolsar") {
    const { data: o } = await db.from("orders").select("code").eq("id", ev.reference).single();
    await notifyStaff(
      ["financeiro"],
      templates.reembolsoPendente({
        codigoPedido: o?.code ?? ev.reference,
        motivo: "pagamento chegou depois do prazo e o lote não tinha mais vaga",
      }),
    );
  } else if (result === "estorno_confirmado") {
    // estorno feito direto no gateway: avisa o comprador
    const { data: o } = await db.from("orders").select("code, total_cents, people(name, email)").eq("id", ev.reference).single();
    const d = o as unknown as { code: string; total_cents: number; people: { name: string; email: string } } | null;
    if (d) {
      await sendEmail(
        d.people.email,
        templates.pedidoReembolsado({ nome: d.people.name, codigoPedido: d.code, totalCents: d.total_cents, motivo: "estorno feito pelo gateway" }),
      );
    }
  }
}
