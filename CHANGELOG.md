# Changelog

Evolução do projeto por etapa. Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
Detalhes de decisões e testes de cada etapa ficam em `docs/registro.md`; pendências em `ROADMAP.md`.

## [Não publicado] · branch `correcoes/p0-pagamento-e-vagas` (etapa 2)

### Corrigido
- **P0.1** Pagamento de Pix vencido, ainda não cancelado pela rotina, não passa mais do máximo do lote: sem vaga, o pedido fica cancelado e marcado para estorno.
- **P0.2** Notificação de pagamento aplicada no banco numa única operação (`apply_payment_event`), conferindo moeda (só real), se o pagamento foi criado no checkout e pertence ao pedido, e o valor (total do pedido ou preço do plano). Status do pagamento só avança. Estorno feito direto no gateway passa o pedido a reembolsado e avisa o comprador. Divergência avisa o financeiro.
- **P0.6** Estorno com registro persistente (`refunds`, um por pedido), chave de idempotência enviada ao gateway, um único envio por vez, falha sem marcar o pedido e nova tentativa automática pela rotina. Cancelamento de lote não para no primeiro estorno com problema.
- **P0.7** Provedor de pagamento simulado recusado na produção da Vercel; continua em homologação e no desenvolvimento.

### Adicionado
- **P0.5** Limites de reserva no banco: um pedido aguardando pagamento por comprador e lote; até 10 peças por pedido e 5 pedidos por hora por padrão, configuráveis por lote só pelo admin (faixas 1 a 40 e 1 a 20), com histórico no `audit_log`. Ação `definir_limites` em `POST /api/admin/lotes/[id]`.
- Testes de regressão (banco, serviços) e de concorrência com duas sessões simultâneas.

### Alterado
- Interface do gateway: `refund` recebe valor e chave de idempotência; a notificação traz a moeda.
- `POST /api/admin/pedidos/[id]/estorno` responde também `situacao` (`enviado` ou `em_andamento`).
- Migrações novas: `20261211000100_p0_pagamento_e_vagas.sql` e `20261211000200_p0_5_limites_de_reserva.sql`. As anteriores não mudaram.

## [Etapas 0 e 1] · integradas em `backend-fase-1-2` (PR 1)

### Adicionado
- CI no GitHub Actions em todo push e pull request: TypeScript, ESLint, Vitest, testes de banco em Postgres temporário, build do Next.js, `npm audit` (qualquer severidade) e gitleaks no histórico completo.
- ESLint com a configuração oficial do Next.js (`npm run lint`).
- Vitest capaz de testar os serviços com o banco simulado; primeiro teste de serviço (webhook com assinatura inválida).
- `ROADMAP.md`, `CHANGELOG.md` e `docs/registro.md`.
- `CLAUDE.md`: protocolo de desenvolvimento e regras de segurança.

### Inalterado
- Nenhuma regra de negócio, migração, rota ou serviço foi alterado.

## [0.1.0] · `4e483cd` · versão auditada

Back end das fases 1 e 2 (loja por lotes, pedidos, pagamentos, retirada, plano sócio e patrocínio), como entregue na branch `backend-fase-1-2`. Preservado em `backup/backend-fase-1-2-auditada-4e483cd`.
