# Roadmap de correções

Pendências identificadas na auditoria de 10/12/2026 sobre `backend-fase-1-2` (`4e483cd`).
Relatório completo: https://claude.ai/artifact/DoY2osdLweT1UfRiAj3wKK

O repositório é público: itens ainda abertos que envolvem segurança aparecem só com um título
genérico; os detalhes estão no relatório da auditoria (privado). Cada item corrigido ganha a
descrição completa no `CHANGELOG.md`.

Regras: cada item é corrigido numa branch própria, começando por um teste que reproduz o
problema (quando viável); correções de banco entram como migração nova; nada é integrado
sem aprovação. Itens que mudam regra de negócio estão marcados com **(decisão)** e precisam
de autorização antes de serem feitos.

## P0 · antes de ligar o gateway real

- [x] **P0.1** (etapa 2) Lote vende acima do máximo quando um Pix vencido (ainda não cancelado pela rotina) é pago. `mark_order_paid` deve conferir a vaga também nesse caso. Reproduzido: máximo 10, vendidas 20.
- [x] **P0.2** (etapa 2) Webhook confirma pagamento sem conferir valor, moeda e se o pagamento pertence ao pedido; status de pagamento pode regredir; `estornado` não muda o pedido.
- [ ] **P0.3** Vinculação de conta ao cadastro existente (autenticação).
- [ ] **P0.4** Verificação em duas etapas para perfis sensíveis (autorização no banco).
- [x] **P0.5** (etapa 2) Um aluno consegue reservar o lote inteiro (até 400 peças por pedido, sem limite de pedidos pendentes nem de requisições). Aprovado: 1 pedido pendente por comprador e lote (fixo); 10 peças por pedido (1 a 40) e 5 pedidos por hora (1 a 20), configuráveis por lote só pelo admin, com histórico.
- [x] **P0.6** (etapa 2) Estorno marca `reembolsado` sem chamar o gateway quando não acha pagamento aprovado; duplo clique pode estornar duas vezes.
- [x] **P0.7** (etapa 2) Provedor `teste` pode ser publicado em produção.

## P1 · segurança e consistência

- [ ] **P1.1** Validação do retorno do login (`/auth/callback`).
- [ ] **P1.2** Ação "encerrar" encerra todos os lotes vencidos, mas só manda o resumo do lote pedido.
- [ ] **P1.3** Pix pendente pago depois do pedido ao fornecedor entra em produção sem estar no pedido. **(decisão)** Depois da etapa 2: se o Pix já tinha vencido, o pagamento vai para estorno (regra do pagamento tardio); o caso que sobra é o Pix ainda dentro do prazo (até 30 min) pago depois do pedido ao fornecedor.
- [ ] **P1.4** Fluxos de várias etapas sem transação e com erros ignorados (cancelar lote, estorno, exclusão LGPD, rotina, envio).
- [ ] **P1.5** Acesso da diretoria a dados pessoais por perfil. **(decisão: quem vê o quê)**
- [ ] **P1.6** Histórico e restrições das edições feitas direto no painel. **(decisão)**
- [ ] **P1.7** Revisão dos privilégios de execução das funções do banco.
- [ ] **P1.8** `order_holds_capacity` marcada `immutable` usando `now()`.
- [ ] **P1.9** `fromDbError` traduz qualquer violação de unicidade como "Você já tem uma assinatura".
- [ ] **P1.10** Exportação CSV segura para planilhas.
- [ ] **P1.11** Falta o proxy/middleware do Next para renovar a sessão do Supabase.
- [ ] **P1.12** Cabeçalhos de segurança HTTP.
- [ ] **P1.13** Cache da rota pública da loja.
- [ ] **P1.14** Trava contra execuções simultâneas da rotina.

## P2 · funcionalidades que faltam

- [ ] **P2.1** Telas da fase 1 (Início, Loja, Produto, Checkout, Meu pedido, Calouro, Eventos, Sobre, Contato) e o painel.
- [ ] **P2.2** Bucket e políticas do Supabase Storage para imagens de produto.
- [ ] **P2.3** Avisar a lista de espera quando o lote abre (`waitlist.notified_at` nunca é usado).
- [ ] **P2.4** Regra para item não retirado no prazo; hoje o lote nunca conclui. **(decisão)**
- [ ] **P2.5** Cancelamento do sócio corta benefícios na hora, mesmo com o período pago. **(decisão)**
- [ ] **P2.6** Fluxo de cadastro do segundo fator e de gestão de perfis da diretoria.
- [ ] **P2.7** Métricas (GA4 ou Plausible) e captura de UTM no navegador.
- [ ] **P2.8** Rotina a cada 5 minutos com pg_cron, segredo no Vault do Supabase.
- [ ] **P2.9** LGPD: completar a exclusão de dados e definir prazo de retenção.

## P3 · testes e qualidade

- [x] **P3.1** CI em todo push e PR: typecheck, ESLint, Vitest, testes de banco, build, `npm audit` e gitleaks (etapas 0 e 1).
- [x] **P3.2** Vitest capaz de testar serviços com o banco simulado (etapa 0).
- [x] **P3.3** ESLint configurado (etapa 1).
- [ ] **P3.4** Testes de banco para P0.4 (P0.1 e P0.5 feitos na etapa 2) e para a RLS dos perfis produtos, financeiro, eventos e admin.
- [ ] **P3.5** Testes de serviço: ações de lote, rotina, `ensurePerson`, `requireStaff` (webhook e estorno feitos na etapa 2).
- [ ] **P3.6** Tipos do banco gerados com `supabase gen types` (tirar os `as unknown as`).
- [ ] **P3.7** Rodar os testes de banco também com `supabase start` (precisa de `auth.jwt()` para P0.4).

## Fora do código (precisam de alguém com acesso)

- [ ] Tag `auditoria/backend-fase-1-2-4e483cd` no commit `4e483cd`.
- [ ] Proteger `main`, `backend-fase-1-2` e `backup/backend-fase-1-2-auditada-4e483cd` (exige administrador).
