# Roadmap de correções

Pendências identificadas na auditoria de 10/12/2026 sobre `backend-fase-1-2` (`4e483cd`).
Relatório completo: https://claude.ai/artifact/DoY2osdLweT1UfRiAj3wKK

Regras: cada item é corrigido numa branch própria, começando por um teste que reproduz o
problema (quando viável); correções de banco entram como migração nova; nada é integrado
sem aprovação. Itens que mudam regra de negócio estão marcados com **(decisão)** e precisam
de autorização antes de serem feitos.

## P0 · antes de ligar o gateway real

- [ ] **P0.1** Lote vende acima do máximo quando um Pix vencido (ainda não cancelado pela rotina) é pago. `mark_order_paid` deve conferir a vaga também nesse caso. Reproduzido: máximo 10, vendidas 20.
- [ ] **P0.2** Webhook confirma pagamento sem conferir valor, moeda e se o pagamento pertence ao pedido; status de pagamento pode regredir; `estornado` não muda o pedido.
- [ ] **P0.3** `ensurePerson` liga a conta pelo e-mail com `ilike` (`_` e `%` são curingas): conta pode herdar pedidos de outra pessoa. Mesmo padrão em `api/admin/plantao` e `api/me/exclusao`.
- [ ] **P0.4** Verificação em duas etapas só vale na API: `has_role()` no banco não exige `aal2` para admin e financeiro.
- [ ] **P0.5** Um aluno consegue reservar o lote inteiro (até 400 peças por pedido, sem limite de pedidos pendentes nem de requisições). **(decisão: limites)**
- [ ] **P0.6** Estorno marca `reembolsado` sem chamar o gateway quando não acha pagamento aprovado; duplo clique pode estornar duas vezes.
- [ ] **P0.7** Provedor `teste` pode ser publicado em produção.

## P1 · segurança e consistência

- [ ] **P1.1** Redirecionamento aberto em `/auth/callback` (`next=/\evil.com`); erro do `exchangeCodeForSession` ignorado.
- [ ] **P1.2** Ação "encerrar" encerra todos os lotes vencidos, mas só manda o resumo do lote pedido.
- [ ] **P1.3** Pix pendente pago depois do pedido ao fornecedor entra em produção sem estar no pedido. **(decisão)**
- [ ] **P1.4** Fluxos de várias etapas sem transação e com erros ignorados (cancelar lote, estorno, exclusão LGPD, rotina, envio).
- [ ] **P1.5** Toda a diretoria lê CPF e WhatsApp de todos (`people_select` com `is_staff()`). **(decisão: quem vê o quê)**
- [ ] **P1.6** Escrita direta no painel sem histórico; produtos pode mudar `lots.status` e criar cupom de 100%. **(decisão)**
- [ ] **P1.7** Funções `security definer` executáveis por visitante via RPC (`lot_pieces_reserved`, `is_member`, `setting_int`...).
- [ ] **P1.8** `order_holds_capacity` marcada `immutable` usando `now()`.
- [ ] **P1.9** `fromDbError` traduz qualquer violação de unicidade como "Você já tem uma assinatura".
- [ ] **P1.10** CSV sem proteção contra fórmulas (`=`, `+`, `-`, `@`).
- [ ] **P1.11** Falta o proxy/middleware do Next para renovar a sessão do Supabase.
- [ ] **P1.12** Sem cabeçalhos de segurança (CSP, HSTS, `frame-ancestors`, `Referrer-Policy`).
- [ ] **P1.13** `/api/loja` lê com a sessão do usuário e responde com cache público.
- [ ] **P1.14** Rotina sem trava: execuções simultâneas podem duplicar o último aviso de retirada.

## P2 · funcionalidades que faltam

- [ ] **P2.1** Telas da fase 1 (Início, Loja, Produto, Checkout, Meu pedido, Calouro, Eventos, Sobre, Contato) e o painel. Início e Loja feitos na branch `frontend-fase-1` (conteúdo ainda fixo); faltam as demais e o painel.
- [ ] **P2.2** Bucket e políticas do Supabase Storage para imagens de produto.
- [ ] **P2.3** Avisar a lista de espera quando o lote abre (`waitlist.notified_at` nunca é usado).
- [ ] **P2.4** Regra para item não retirado no prazo; hoje o lote nunca conclui. **(decisão)**
- [ ] **P2.5** Cancelamento do sócio corta benefícios na hora, mesmo com o período pago. **(decisão)**
- [ ] **P2.6** Fluxo de cadastro do segundo fator e de gestão de perfis da diretoria.
- [ ] **P2.7** Métricas (GA4 ou Plausible) e captura de UTM no navegador.
- [ ] **P2.8** Rotina a cada 5 minutos com pg_cron, segredo no Vault do Supabase.
- [ ] **P2.9** LGPD: endereço de pedidos em andamento mantido na exclusão; `payload` bruto dos webhooks sem prazo de retenção.

## P3 · testes e qualidade

- [x] **P3.1** CI em todo push e PR: typecheck, ESLint, Vitest, testes de banco, build, `npm audit` e gitleaks (etapas 0 e 1).
- [x] **P3.2** Vitest capaz de testar serviços com o banco simulado (etapa 0).
- [x] **P3.3** ESLint configurado (etapa 1).
- [ ] **P3.4** Testes de banco para P0.1, P0.4 e P0.5 e para a RLS dos perfis produtos, financeiro, eventos e admin.
- [ ] **P3.5** Testes de serviço: webhook (valor errado, fora de ordem, repetido), estorno, ações de lote, rotina, `ensurePerson`, `requireStaff`.
- [ ] **P3.6** Tipos do banco gerados com `supabase gen types` (tirar os `as unknown as`).
- [ ] **P3.7** Rodar os testes de banco também com `supabase start` (precisa de `auth.jwt()` para P0.4).

## Fora do código (precisam de alguém com acesso)

- [ ] Tag `auditoria/backend-fase-1-2-4e483cd` no commit `4e483cd`.
- [ ] Proteger `main`, `backend-fase-1-2` e `backup/backend-fase-1-2-auditada-4e483cd` (exige administrador).
