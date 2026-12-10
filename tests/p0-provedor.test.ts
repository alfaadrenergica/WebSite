import { afterEach, describe, expect, it, vi } from "vitest";

// P0.7: o provedor de pagamento simulado não pode atender em produção.
describe("P0.7 · provedor de teste fora da produção", () => {
  afterEach(() => {
    delete process.env.VERCEL_ENV;
    vi.resetModules();
  });

  it("recusa o provedor de teste na produção da Vercel", async () => {
    process.env.VERCEL_ENV = "production";
    const { payments } = await import("@/lib/payments");
    expect(() => payments()).toThrow(expect.objectContaining({ code: "PAGAMENTO_INDISPONIVEL", status: 503 }));
  });

  it("continua disponível em homologação (preview) e no desenvolvimento local", async () => {
    process.env.VERCEL_ENV = "preview";
    const { payments } = await import("@/lib/payments");
    expect(payments().name).toBe("teste");
    delete process.env.VERCEL_ENV;
    expect(payments().name).toBe("teste");
  });
});
