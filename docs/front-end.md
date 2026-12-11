# Front end: guia para quem vai editar as telas

As telas do Figma ("Alfa Adrenérgica · Site") foram passadas para código. Não precisa de acesso ao Figma: tudo o que está desenhado está aqui.

## Rodar no computador (VS Code)

1. Instale o [Node.js 22](https://nodejs.org) e o [Git](https://git-scm.com).
2. Clone o repositório e entre na branch do front end:
   ```bash
   git clone https://github.com/alfaadrenergica/Site.git
   cd Site
   git checkout frontend-fase-1
   npm ci
   npm run dev
   ```
3. Abra http://localhost:3000. As páginas Início (`/`) e Loja (`/loja`) funcionam **sem nenhuma chave**: o conteúdo é fixo por enquanto.
4. No VS Code, aceite as extensões recomendadas (aparece um aviso): Tailwind CSS IntelliSense e ESLint.

Para ver como fica no celular: no navegador, F12 → ícone de celular (ou Ctrl+Shift+M) → largura 390.

## Onde mexer

| Quero mudar... | Arquivo |
| --- | --- |
| Um texto, link, evento ou parceiro | `src/content/site.ts` |
| Produtos, preços e categorias da Loja | `src/content/loja.ts` |
| Uma foto | Coloque o arquivo em `public/images/...` e troque o caminho no arquivo de conteúdo |
| Cores, fontes e cantos (design system) | `src/app/globals.css` (bloco `@theme`) |
| Botão, etiqueta, filtro | `src/components/ui/` |
| Cards (destaque, evento, parceiro, produto) | `src/components/cards/` |
| Cabeçalho e rodapé | `src/components/layout/` |
| Faixas deslizantes (setas, indicadores) | `src/components/carousel.tsx` |
| Página Início | `src/app/page.tsx` |
| Página Loja e estado "sem lote aberto" | `src/app/loja/page.tsx` e `src/components/sections/` |

Preços ficam em centavos (`8990` = R$ 89,90). Logo branco de parceiro precisa de `fundoEscuro: true`. Produto sem foto mostra a garra da Alfa; com `foto2`, a foto troca ao passar o mouse.

## Correspondência com o Figma

| Figma | Código |
| --- | --- |
| Início · Desktop / Mobile | `src/app/page.tsx` (uma página só, que se adapta: celular até 1023 px, desktop a partir de 1024 px) |
| Loja · Desktop / Mobile | `src/app/loja/page.tsx` |
| Loja · Sem lote aberto | `SemLoteAberto` em `src/app/loja/page.tsx` (aparece quando `loteAtual.aberto` é `false` em `src/content/site.ts`) |
| Button (Primary/Secondary/Ghost × M/L) | `ButtonLink` e `Button` em `src/components/ui/button.tsx` (`variant`, `size`) |
| Badge, Chip | `src/components/ui/badge.tsx`, `chip.tsx` |
| Product Card, Event Card, Partner Card | `src/components/cards/` |
| Header, Footer | `src/components/layout/` |
| Variáveis de cor (`color/bg/base`...) | classes `bg-bg-base`, `text-text-secondary`, `border-border-strong`... |

## Regras do projeto (CLAUDE.md)

- Amarelo só em ações principais; sem degradê, sem brilho em botão.
- Toda área de toque com pelo menos 44 px (`min-h-11`, `size-11`).
- `text-balance` em títulos, `text-pretty` em textos, `tabular-nums` em preços.
- Botão só com ícone precisa de `aria-label`. O foco por teclado é o anel amarelo (não remova).
- Movimento sempre com `motion-reduce:` para quem pede menos animação. Faixas deslizantes não avançam sozinhas.
- Use `cn()` (`src/lib/cn.ts`) para juntar classes.

## Antes de enviar mudanças

Crie uma branch a partir de `frontend-fase-1`, faça os commits e rode:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

Depois abra um pull request no GitHub. O CI roda as mesmas verificações (e os testes de banco). Nada entra na `main` nem na `backend-fase-1-2` sem revisão.

## O que ainda não está ligado

- O conteúdo é fixo (`src/content`). A Loja passa a ler `/api/loja` quando o Supabase estiver configurado.
- Páginas Produto, Checkout, Meus pedidos, Eventos, Calouro, Esportes, Sobre e Contato ainda não foram desenhadas; os links levam à página "em construção".
- Fonte grafite: hoje é a Permanent Marker. A Sprite Graffiti só entra depois de conferida a licença para web (`--font-graffiti` em `globals.css`).
- Logo e descrição da Heppi são provisórios.
