import { describe, expect, it, vi } from "vitest";

// Garante que os serviços (que usam "server-only" e o cliente do Supabase)
// podem ser testados com o banco simulado. Base para os testes das correções.
const from = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ adminDb: () => ({ from, rpc: vi.fn() }) }));

describe("infraestrutura de testes dos serviços", () => {
  it("webhook com assinatura inválida é recusado sem tocar o banco", async () => {
    const { handleWebhook } = await import("@/lib/services/webhooks");
    await expect(handleWebhook("{}", new Headers())).rejects.toMatchObject({ code: "WEBHOOK_INVALIDO", status: 401 });
    expect(from).not.toHaveBeenCalled();
  });
});
