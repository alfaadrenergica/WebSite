# Registro de alterações, decisões, testes e pendências

Uma entrada por etapa, a mais recente no topo. Cada correção cita o item da
auditoria (P0.1, P1.2...), o teste que reproduz o problema, a correção e o
resultado dos testes.

Auditoria de referência (10/12/2026): https://claude.ai/artifact/DoY2osdLweT1UfRiAj3wKK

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
- Confirmar que o GitHub Actions está ativo no repositório (não consigo consultar daqui).
- ESLint ainda não configurado.
