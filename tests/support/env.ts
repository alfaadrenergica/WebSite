// Variáveis de ambiente FALSAS para os testes. Nenhuma credencial real:
// nada aqui alcança Supabase, gateway ou Resend. Testes que tocam o banco
// devem simular o cliente (vi.mock) ou ir para supabase/tests.
Object.assign(process.env, {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "chave-anon-falsa",
  SUPABASE_SERVICE_ROLE_KEY: "chave-servico-falsa",
  PAYMENT_PROVIDER: "teste",
  PAYMENT_WEBHOOK_SECRET: "segredo-webhook-de-teste-123",
  CRON_SECRET: "segredo-cron-de-teste-123",
  MEMBER_CARD_SECRET: "segredo-carteirinha-teste-123", // gitleaks:allow (valor falso de teste)
  RESEND_API_KEY: "",
});
