# Registro de alterações, decisões, testes e pendências

Uma entrada por etapa, a mais recente no topo. Cada correção cita o item da
auditoria (P0.1, P1.2...), o teste que reproduz o problema, a correção e o
resultado dos testes.

Auditoria de referência (10/12/2026): https://claude.ai/artifact/DoY2osdLweT1UfRiAj3wKK

## Etapa F1 · Front end das telas do Figma (11/12/2026)

Branch: `frontend-fase-1`, criada de `backend-fase-1-2` (`7d7494b`, com a etapa de CI integrada). PR para `backend-fase-1-2`.
Pedido do responsável (Davi): levar o que foi desenhado no Figma para o GitHub, em código, para um colaborador sem acesso ao Figma ajustar o front end no VS Code. Item do ROADMAP: P2.1 (parcial).

### Alterações

- Telas Início (`/`) e Loja (`/loja`), a partir de `get_design_context` dos frames 43:449, 44:532, 13:284, 9:175 e 32:444 do Figma. Uma página responsiva por tela: celular até 1023 px e desktop a partir de 1024 px.
- Conteúdo fixo em `src/content/` (lote, destaques, eventos, parceiros, vitrine). Comentários indicam onde a API entra.
- Imagens e ícones baixados do Figma para `public/` (16 MB; fotos grandes são otimizadas pelo `next/image`).
- Nenhuma mudança em `src/lib`, `src/app/api`, migrações ou testes de banco.

### Decisões técnicas

- Tailwind 4 com tokens no `@theme`, como pede o CLAUDE.md. Nomes iguais aos do Figma (`color/bg/base` → `bg-bg-base`).
- Fontes por `@fontsource` (arquivos no pacote) e não `next/font/google`: o build não depende de acesso ao Google Fonts (CI e ambientes com rede restrita).
- Faixa deslizante própria, sem biblioteca: CSS scroll-snap + componente pequeno (`src/components/carousel.tsx`). Sem avanço automático, setas desativadas nas pontas, indicadores com `aria-current`, rolagem instantânea com `prefers-reduced-motion`.
- Menu do celular como bloco de navegação que abre e fecha (botão com `aria-expanded`, fecha com Esc e ao trocar de página), sem biblioteca de diálogo: não é um menu de opções nem um modal.
- Fonte grafite: Permanent Marker (licença livre), porque a licença web da Sprite Graffiti não foi confirmada.
- Links para páginas ainda não desenhadas levam à página "em construção" (`not-found.tsx`).

### Testes executados (local, Node 22, Postgres 16)

- `npm run typecheck`, `npm run lint`, `npm test` (17 de 17, 2 novos), `npm run db:test`, `npm run build`, `npm audit` (0 vulnerabilidades).
- Comparação visual com o Figma em 390 px e 1440 px (Chrome headless): estrutura, cores, tipografia e imagens conferem.
- Interação: seta "Próximo" avança o destaque e o indicador acompanha; menu do celular abre e fecha com Esc; filtro "Kits" mostra só o kit.

### Pendências

- Ligar a Loja a `/api/loja` quando o Supabase estiver configurado.
- Telas Produto, Checkout, Meus pedidos, Eventos, Calouro, Esportes, Sobre e Contato (desenhar no Figma antes).
- Formulário "Avise-me quando abrir" (`POST /api/lista-de-espera`).
- Logo e descrição oficiais da Heppi; licença da Sprite Graffiti.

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
