# Ligar o gateway de pagamento real

Hoje o sistema usa o provedor `teste`, que não cobra nada. Quando o gateway for escolhido (critérios no escopo técnico: Pix com confirmação automática, assinatura recorrente, webhook confiável, estorno pelo painel, aceite de associação sem fins lucrativos, ambiente de testes), o trabalho é:

1. Criar `src/lib/payments/<gateway>.ts` implementando a interface `PaymentProvider` de `src/lib/payments/types.ts`:
   - `createCharge`: cria a cobrança (Pix ou cartão) e devolve o código copia e cola, o QR e/ou o link; guarda o id do nosso pedido como referência externa.
   - `refund(providerPaymentId, amountCents, idempotencyKey)`: estorna pelo id do pagamento. **Repasse `idempotencyKey` ao gateway** (cabeçalho de idempotência dele): é o id do estorno no nosso banco e se repete em toda nova tentativa, para que um reenvio depois de falha nunca devolva o dinheiro duas vezes. Só estorno total é suportado.
   - `createSubscription` e `cancelSubscription`: assinatura recorrente; guarda o id da nossa assinatura como referência.
   - `parseWebhook`: valida a assinatura da notificação do jeito do gateway, **reconsulta o pagamento na API dele** (não confiar só no corpo da notificação) e devolve um `NormalizedEvent`, com valor em centavos e a moeda (`currency`, só `BRL` é aceito).
2. Acrescentar o nome no enum `PAYMENT_PROVIDER` de `src/lib/env.ts` e um `case` em `src/lib/payments/index.ts`.
3. Configurar a URL do webhook no painel do gateway: `https://SEU-DOMINIO/api/webhooks/pagamentos`.
4. Testar no ambiente de testes do gateway: Pix pago, Pix vencido, cartão recusado, estorno, assinatura paga, falha de cobrança, cancelamento.

Nada mais muda: pedidos, lotes, e-mails e relatórios conversam só com a interface.

O que o banco confere em toda notificação (`apply_payment_event`): moeda em real; pagamento de pedido criado no checkout e ligado ao mesmo pedido; valor aprovado igual ao total do pedido (ou ao preço do plano, na assinatura); status que só avança (pendente → recusado/expirado → aprovado → estornado). Notificação recusada fica com o erro em `webhook_events` e o gateway reenvia; valor, moeda ou pedido divergente avisa o financeiro uma vez.

O provedor de teste fica para desenvolvimento local, com `POST /api/dev/simular-pagamento` (bloqueado em produção).
