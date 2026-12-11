# Changelog

Evolução do projeto por etapa. Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
Detalhes de decisões e testes de cada etapa ficam em `docs/registro.md`; pendências em `ROADMAP.md`.

## [Não publicado] · branch `frontend-fase-1`

### Adicionado
- Front end das telas do Figma: Início e Loja (celular e desktop, uma página responsiva cada), estado "Loja sem lote aberto" e página "em construção" para as rotas ainda não desenhadas.
- Design system em código (`src/app/globals.css`): cores, fontes e cantos com os mesmos nomes das variáveis do Figma.
- Componentes: Button, Badge, Chip, cards de destaque, evento, parceiro e produto, cabeçalho com menu do celular, rodapé, faixa do lote, "Como funciona" e faixa deslizante acessível (setas, indicadores, sem avanço automático, respeita menos movimento).
- Conteúdo editável em `src/content/` e fotos em `public/images/` (baixadas do Figma).
- Teste que confere se toda imagem citada no conteúdo existe.
- Guia para editar o front end no VS Code (`docs/front-end.md`) e extensões recomendadas (`.vscode/`).
- Dependências: Tailwind CSS 4 e `@tailwindcss/postcss` (desenvolvimento), `clsx`, `tailwind-merge` e as fontes Barlow, Teko e Permanent Marker via `@fontsource` (arquivos locais, sem depender do Google Fonts no build).

### Inalterado
- Nenhuma regra de negócio, migração, rota de API ou serviço foi alterado.

## [Não publicado] · branch `infra/testes-ci`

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
