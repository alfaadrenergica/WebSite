# Registro de alterações, decisões, testes e pendências

Uma entrada por etapa, a mais recente no topo. Cada correção cita o item da
auditoria (P0.1, P1.2...), o teste que reproduz o problema, a correção e o
resultado dos testes.

Auditoria de referência (10/12/2026): https://claude.ai/artifact/DoY2osdLweT1UfRiAj3wKK

## Etapa 2 · Correções P0 de pagamento e vagas (10 e 11/12/2026)

Branch: `correcoes/p0-pagamento-e-vagas`, criada de `backend-fase-1-2` depois do PR 1 (`7d7494b`).
Escopo autorizado: P0.1, P0.2, P0.5, P0.6, P0.7. Sem gateway real, sem mudanças no front-end.

### Ordem de trabalho

1. Commit `3515007`: só os testes, reproduzindo as falhas. CI vermelho de propósito.
2. Commit seguinte: migrações novas, serviços e documentação. CI verde.

### Testes adicionados

- `supabase/tests/30_p0_pagamento_e_vagas.sql`: P0.1, P0.2 e P0.6 no banco (com cobrança de assinatura e acesso).
- `supabase/tests/31_p0_5_limites_de_reserva.sql`: limites de reserva, faixas, permissão só do admin (pela função e direto no banco, inclusive ao criar lote), histórico.
- `supabase/tests/40_concorrencia.sh`: duas sessões simultâneas em 5 cenários (últimas vagas, pagamentos tardios, notificação duplicada, estorno duplicado, pedido duplicado do mesmo comprador). `scripts/test-db.sh` passou a rodar arquivos `.sh`.
- `tests/p0-pagamentos.test.ts` (webhook e estorno com banco e gateway simulados), `tests/p0-provedor.test.ts` (P0.7), `tests/support/fake-db.ts`.

### Resultados antes da correção (commit `3515007`)

- Vitest: 6 de 23 falharam (as 6 dos itens P0.2, P0.6 e P0.7).
- `30_p0_pagamento_e_vagas.sql`: falhou na P0.1 (pagamento tardio aceito como `pago`, lote acima do máximo).
- `31_p0_5_limites_de_reserva.sql`: falhou (limites não existem).
- `40_concorrencia.sh`: cenário 1 passou (a trava do lote já existia); falhou no cenário 2 (dois pagamentos tardios simultâneos aceitos).
- CI do GitHub: trabalho de qualidade vermelho, segurança verde.

### Resultados depois da correção

- typecheck e lint sem erros; Vitest 23 de 23; `db:test` com os 5 arquivos de teste e os 5 cenários de concorrência passando; build ok; `npm audit` sem vulnerabilidades; gitleaks sem achados.

### Decisões técnicas

- **P0.1**: Pix vencido ainda não cancelado é tratado como pagamento tardio, igual ao cancelado (regra já existente: volta se couber, senão estorno). Sem vaga, o pedido também passa a `cancelado`, para a rotina não mandar ao comprador o e-mail de "cancelado por falta de pagamento".
- **P0.2**: toda a conferência fica numa função do banco (`apply_payment_event`), na mesma transação que confirma o pedido. Pagamento de pedido sem registro do checkout é recusado (o gateway reenvia; se a notificação chegar antes da gravação do checkout, a próxima tentativa passa). Estorno parcial não é suportado (valor do estorno tem de ser o total).
- **P0.6**: o id do registro em `refunds` é a chave de idempotência enviada ao gateway; o adaptador real precisa repassá-la (anotado em `docs/gateway.md`). Envio travado é retomado depois de 10 minutos; até 5 tentativas.
- **P0.7**: a checagem fica em `payments()`, não na leitura das variáveis: em produção com o provedor de teste, só as rotas de pagamento param (503); a loja continua no ar. Critério: `VERCEL_ENV=production`.
- **P0.5**: conferências dentro de `create_order`, com o lote travado; pedido pendente e pedidos por hora são conferidos no fim da função, para que erros do carrinho apareçam primeiro (assim os testes antigos continuam valendo sem alteração). Limites valem também no plantão. Faixas: 1 a 40 peças por pedido e 1 a 20 pedidos por hora (sugeridas por mim dentro do pedido de "faixas seguras").
- Repositório público: o `ROADMAP.md` passou a trazer só títulos genéricos para itens de segurança ainda abertos.

### Relação com a P1.3 (sem alteração de regra)

Com a P0.1, um Pix **vencido** pago depois do pedido ao fornecedor vai para estorno (lote fora de `aberto`/`encerrado`, regra existente do pagamento tardio). Continua aberto o caso do Pix **ainda no prazo** (até 30 minutos) pago depois do pedido ao fornecedor: entra como `em_producao` sem estar no pedido. Precisa de decisão.

### Riscos remanescentes

- O valor da cobrança de assinatura é conferido com o preço **atual** do plano: se o preço mudar, cobranças antigas no valor anterior serão recusadas.
- A segurança do estorno repetido depende do gateway real aceitar a chave de idempotência.
- Os limites são por comprador cadastrado; várias contas de e-mail diferentes ainda podem reservar mais (mitigado pelo login obrigatório).
- Os demais itens P0 e P1 continuam abertos (ver `ROADMAP.md`).

## Etapa 1 · Infraestrutura de desenvolvimento (10/12/2026)

Branch: `infra/testes-ci` (mesmo PR da etapa 0, destino `backend-fase-1-2`).

### Validação do backup

- `backup/backend-fase-1-2-auditada-4e483cd` e `backend-fase-1-2` apontam para o mesmo commit `4e483cdb51da77fbb6e1708259caf33b69775b72`, com a mesma árvore `4b59358617de506fedcac10728cdf9e86a2270c2` (conferido pela API do GitHub). Ou seja, o conteúdo é idêntico, arquivo por arquivo.
- `backend-fase-1-2` não foi alterada.

### Alterações

- CI dividido em dois trabalhos: **qualidade** (TypeScript, ESLint, Vitest, testes de banco, build) e **segurança** (`npm audit --audit-level=low` e gitleaks no histórico completo, com versão fixa e checksum conferido).
- ESLint 9 com `eslint-config-next` 16.5.1 (`npm run lint`). Únicas dependências novas, ambas de desenvolvimento.
- `.gitleaksignore`: um falso positivo (segredo falso de teste em `tests/support/env.ts`, commit `549f283`); a linha também leva `gitleaks:allow`.
- `ROADMAP.md`, `CHANGELOG.md`; `CLAUDE.md` com o protocolo completo e as regras de segurança.

### Varredura de credenciais

- gitleaks 8.30.1 em todos os commits de todas as branches e na pasta de trabalho: nenhum segredo real. Único achado: o valor falso de teste citado acima.
- Busca por arquivos sensíveis no histórico (`.env`, `.pem`, `.key`, `credentials`): só `.env.example`, que tem apenas valores de exemplo.
- Busca por formatos de chaves (JWT do Supabase, Mercado Pago, Asaas, Resend, chaves privadas): nada.
- E-mails no código: só de exemplo (`exemplo.com`, `seu-dominio.com.br`) e `noreply@anthropic.com` nos commits.

### Testes executados (local, Node 22, Postgres 16)

- `npm run typecheck`, `npm run lint`, `npm test` (15 de 15), `npm run db:test`, `npm run build`, `npm audit` (0 vulnerabilidades), gitleaks (sem achados).

### Decisões técnicas

- ESLint 9 e não 10: os plugins do `eslint-config-next` 16.5.1 ainda não aceitam o ESLint 10 (conflito de dependências). O ESLint 9 está marcado como fim de suporte; trocar quando o `eslint-config-next` aceitar o 10.
- `npm audit` falha com qualquer severidade, inclusive de dependências de desenvolvimento: é a exigência mais rígida. Uma vulnerabilidade nova publicada num pacote deixa o CI vermelho até ser tratada.
- gitleaks pela linha de comando (licença MIT), não pela action oficial, que exige licença paga para organizações.
- O build roda sem nenhuma variável de ambiente: as variáveis só são lidas quando uma rota é chamada.

### Pendências

- As mesmas da etapa 0 (tag de backup, proteção de branches).

## Etapa 0 · Preservação e infraestrutura de testes (10/12/2026)

Branch: `infra/testes-ci`, criada de `backend-fase-1-2` (`4e483cd`).

### Preservação da versão auditada

- `backend-fase-1-2` continua intacta em `4e483cd`.
- Backup: branch `backup/backend-fase-1-2-auditada-4e483cd`, apontando para `4e483cd`.
- Tag `auditoria/backend-fase-1-2-4e483cd`: não foi publicada (o ambiente do Claude não tem permissão para criar tags). Fica pendente para quem tem acesso.

### Alterações

- `.github/workflows/ci.yml`: CI em todo push e pull request: `npm ci`, `typecheck`, `npm test` e `npm run db:test` (Postgres temporário na máquina do CI). Sem segredos e sem banco real.
- `vitest.config.mts` e `tests/support/`: serviços que importam `server-only` passam a poder ser testados; variáveis de ambiente falsas para os testes.
- `tests/services.test.ts`: primeiro teste de serviço (webhook com assinatura inválida é recusado sem tocar o banco), que confirma que a base funciona.
- `CLAUDE.md`: seção "Protocolo de desenvolvimento".
- Este registro.

Nenhuma regra de negócio, migração ou rota foi alterada.

### Testes executados (local, Node 22, Postgres 16)

- `npm run typecheck`: sem erros.
- `npm test`: 15 de 15 (14 anteriores + 1 novo).
- `npm run db:test`: migrações e os dois arquivos de teste passaram.

### Decisões técnicas

- Testes de regra de dinheiro e vaga continuam em SQL (`supabase/tests`), como já previa o CLAUDE.md. Testes de serviço usam o Vitest com o cliente do Supabase simulado (`vi.mock`).
- Cada correção começa com um commit só com o teste que reproduz a falha (o CI fica vermelho nesse commit, de propósito) e depois o commit da correção. O PR só vai para revisão com o CI verde.
- Correções no banco entram como migrações novas em `supabase/migrations`; as existentes não são editadas.

### Pendências

- Publicar a tag de backup (precisa de alguém com acesso; comando no PR desta etapa).
- Proteger as branches `main`, `backend-fase-1-2` e o backup (exige perfil de administrador do repositório; hoje nenhuma branch é protegida).
- ~~Confirmar que o GitHub Actions está ativo~~: ativo, o CI rodou no PR 1.
- ~~ESLint ainda não configurado~~: feito na etapa 1.
