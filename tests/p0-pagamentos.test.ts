import { beforeEach, describe, expect, it, vi } from "vitest";
import { sign } from "@/lib/payments/signature";
import { SIGNATURE_HEADER } from "@/lib/payments/test-provider";
import { fakeDb } from "./support/fake-db";

// Testes de serviço das correções P0.2 (webhook) e P0.6 (estorno), com banco e gateway simulados.
const h = vi.hoisted(() => ({ db: null as unknown, refund: vi.fn(), sendEmail: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ adminDb: () => h.db }));
vi.mock("@/lib/email", async () => ({ sendEmail: h.sendEmail, templates: await import("@/lib/email/templates") }));
vi.mock("@/lib/payments", async () => {
  const { createTestProvider } = await import("@/lib/payments/test-provider");
  const real = createTestProvider({ webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET!, siteUrl: "http://localhost:3000" });
  return { payments: () => ({ ...real, refund: h.refund }) };
});

const ORDER = "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90";
const signed = (payload: object) => {
  const body = JSON.stringify(payload);
  return { body, headers: new Headers({ [SIGNATURE_HEADER]: sign(body, process.env.PAYMENT_WEBHOOK_SECRET!) }) };
};
const pagamento = (over: object = {}) =>
  signed({ kind: "payment", id: "evt_1", provider_payment_id: "pay_1", target: "order", reference: ORDER,
    status: "aprovado", method: "pix", gross_cents: 8500, fee_cents: 84, paid_at: new Date().toISOString(), ...over });

const tabelas = (table: string) => {
  if (table === "webhook_events") return { data: [{ id: "ev_row", processed_at: null, error: null }] };
  if (table === "staff_roles") return { data: [{ people: { email: "financeiro@exemplo.com", anonymized_at: null } }] };
  if (table === "orders")
    return { data: { code: "ALF-ABC234", total_cents: 8500, delivery_method: "retirada", pickup_code: "XYZ789",
      people: { name: "Ana Aluna", email: "ana@exemplo.com" }, lots: { name: "Lote 01" }, order_items: [] } };
  return {};
};

beforeEach(() => {
  h.refund.mockReset();
  h.sendEmail.mockReset();
});

describe("P0.2 · webhook confere o pagamento antes de confirmar o pedido", () => {
  it("valor divergente não confirma o pedido e avisa o financeiro", async () => {
    const f = fakeDb({ rpc: { apply_payment_event: () => ({ error: { message: "PAGAMENTO_VALOR_DIVERGENTE" } }) }, table: tabelas });
    h.db = f.db;
    const { handleWebhook } = await import("@/lib/services/webhooks");
    const { body, headers } = pagamento({ gross_cents: 100 });
    await expect(handleWebhook(body, headers)).rejects.toMatchObject({ code: "PAGAMENTO_VALOR_DIVERGENTE" });
    expect(f.rpcNames()).not.toContain("mark_order_paid");
    expect(h.sendEmail).toHaveBeenCalledWith(["financeiro@exemplo.com"], expect.objectContaining({ subject: expect.stringContaining("divergente") }));
  });

  it("notificação válida passa valor, moeda e pagamento ao banco numa única operação e confirma", async () => {
    const f = fakeDb({ rpc: { apply_payment_event: () => ({ data: { resultado: "pago" } }) }, table: tabelas });
    h.db = f.db;
    const { handleWebhook } = await import("@/lib/services/webhooks");
    const { body, headers } = pagamento();
    await expect(handleWebhook(body, headers)).resolves.toEqual({ processado: true });
    const call = f.calls.rpc.find((c) => c.name === "apply_payment_event");
    expect(call?.args).toMatchObject({ p_provider_payment_id: "pay_1", p_reference: ORDER, p_gross: 8500, p_currency: "BRL", p_status: "aprovado" });
    expect(f.calls.from.some((c) => c.table === "payments")).toBe(false); // nada de escrita direta em payments
    expect(h.sendEmail).toHaveBeenCalledWith("ana@exemplo.com", expect.objectContaining({ subject: expect.stringContaining("Pagamento confirmado") }));
  });

  it("notificação repetida ou fora de ordem não manda e-mail", async () => {
    const f = fakeDb({ rpc: { apply_payment_event: () => ({ data: { resultado: "ignorado" } }) }, table: tabelas });
    h.db = f.db;
    const { handleWebhook } = await import("@/lib/services/webhooks");
    const { body, headers } = pagamento({ status: "pendente" });
    await handleWebhook(body, headers);
    expect(h.sendEmail).not.toHaveBeenCalled();
  });
});

describe("P0.6 · estorno idempotente e recuperável", () => {
  const claimed = { id: "r1", order_id: ORDER, payment_id: "p1", provider_payment_id: "pay_1", amount_cents: 8500, reason: "teste", requested_by: null };

  it("dois pedidos de estorno mandam um único estorno ao gateway, com chave de idempotência", async () => {
    const f = fakeDb({
      rpc: {
        request_refund: () => ({ data: { ...claimed, status: "pendente" } }),
        claim_refund: (_a, n) => ({ data: n === 1 ? [claimed] : [] }),
        mark_refund_sent: () => ({ data: true }),
      },
      table: tabelas,
    });
    h.db = f.db;
    const { refundOrder } = await import("@/lib/services/orders");
    await expect(refundOrder(ORDER, null, "teste")).resolves.toBe("enviado");
    await expect(refundOrder(ORDER, null, "teste")).resolves.toBe("em_andamento");
    expect(h.refund).toHaveBeenCalledTimes(1);
    expect(h.refund).toHaveBeenCalledWith("pay_1", 8500, "r1");
    expect(h.sendEmail).toHaveBeenCalledTimes(1);
  });

  it("falha no gateway não marca o pedido como reembolsado e deixa o estorno para nova tentativa", async () => {
    h.refund.mockRejectedValueOnce(new Error("gateway fora do ar"));
    const f = fakeDb({
      rpc: { request_refund: () => ({ data: { ...claimed, status: "pendente" } }), claim_refund: () => ({ data: [claimed] }) },
      table: tabelas,
    });
    h.db = f.db;
    const { refundOrder } = await import("@/lib/services/orders");
    await expect(refundOrder(ORDER, null, "teste")).rejects.toMatchObject({ code: "ESTORNO_FALHOU" });
    expect(f.rpcNames()).toContain("mark_refund_failed");
    expect(f.rpcNames()).not.toContain("mark_refund_sent");
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("pedido sem pagamento aprovado não é estornado", async () => {
    const f = fakeDb({ rpc: { request_refund: () => ({ error: { message: "SEM_PAGAMENTO_APROVADO" } }) }, table: tabelas });
    h.db = f.db;
    const { refundOrder } = await import("@/lib/services/orders");
    await expect(refundOrder(ORDER, null, "teste")).rejects.toMatchObject({ code: "SEM_PAGAMENTO_APROVADO" });
    expect(h.refund).not.toHaveBeenCalled();
  });
});
