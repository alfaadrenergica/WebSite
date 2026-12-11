import "server-only";
import { env } from "../env";
import { AppError } from "../errors";
import { createTestProvider } from "./test-provider";
import type { PaymentProvider } from "./types";

let provider: PaymentProvider | null = null;

// Escolhe o gateway pela variável PAYMENT_PROVIDER.
// Para ligar um gateway real: criar src/lib/payments/<nome>.ts implementando
// PaymentProvider, acrescentar o nome no enum de env.ts e um "case" aqui.
export function payments(): PaymentProvider {
  const e = env();
  // O provedor simulado não cobra nada: nunca pode atender na produção.
  // Homologação (preview da Vercel) e desenvolvimento local continuam com ele.
  if (e.PAYMENT_PROVIDER === "teste" && process.env.VERCEL_ENV === "production") {
    throw new AppError("PAGAMENTO_INDISPONIVEL", "PAYMENT_PROVIDER=teste na produção");
  }
  if (provider) return provider;
  switch (e.PAYMENT_PROVIDER) {
    case "teste":
      provider = createTestProvider({ webhookSecret: e.PAYMENT_WEBHOOK_SECRET, siteUrl: e.NEXT_PUBLIC_SITE_URL });
      break;
  }
  return provider!;
}

export type * from "./types";
