# Changelog

Evolução do projeto por etapa. Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
Detalhes de decisões e testes de cada etapa ficam em `docs/registro.md`; pendências em `ROADMAP.md`.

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
