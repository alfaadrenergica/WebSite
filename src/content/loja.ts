/**
 * Vitrine da Loja: provisória, para desenhar e testar as telas.
 * Quando o banco estiver no ar, os produtos passam a vir de /api/loja
 * (preço sempre calculado no servidor; o site nunca envia preço).
 */

export const categorias = [
  { id: "todos", label: "Todos" },
  { id: "roupas", label: "Roupas" },
  { id: "acessorios", label: "Acessórios" },
  { id: "kits", label: "Kits" },
] as const;

export type CategoriaId = (typeof categorias)[number]["id"];

export type Produto = {
  slug: string;
  nome: string;
  /** Em centavos, como no banco. */
  precoCentavos: number;
  categoria: Exclude<CategoriaId, "todos">;
  encerrado?: boolean;
  /** Sem foto ainda: aparece a garra da Alfa no lugar. */
  foto?: { src: string; alt: string };
  /** Segunda foto, mostrada ao passar o mouse (desktop). */
  foto2?: { src: string; alt: string };
};

export const abertura = {
  chamada: "Lote 01/2027 · Pré-venda aberta",
  titulo: "Vista a Alfa",
  texto: "Peças oficiais da maior torcida. Pague agora e retire na faculdade.",
  foto: {
    src: "/images/fotos/vista-a-alfa.png",
    srcCelular: "/images/fotos/vista-a-alfa-celular.png",
    alt: "Torcedora da Alfa com a camisa oficial na arquibancada",
  },
};

export const produtos: Produto[] = [
  { slug: "camisa-de-jogo-2027", nome: "Camisa de jogo 2027", precoCentavos: 8990, categoria: "roupas" },
  { slug: "short-de-torcida", nome: "Short de torcida", precoCentavos: 6990, categoria: "roupas" },
  { slug: "caneca-alfa", nome: "Caneca Alfa", precoCentavos: 3990, categoria: "acessorios" },
  { slug: "bone-garra", nome: "Boné garra", precoCentavos: 5490, categoria: "acessorios" },
  { slug: "kit-calouro", nome: "Kit calouro", precoCentavos: 15990, categoria: "kits" },
  { slug: "copo-termico", nome: "Copo térmico", precoCentavos: 4490, categoria: "acessorios" },
  { slug: "moletom-2026", nome: "Moletom 2026", precoCentavos: 14990, categoria: "roupas", encerrado: true },
  { slug: "tirante", nome: "Tirante", precoCentavos: 1990, categoria: "acessorios", encerrado: true },
];

export const detalheAberto = "Pré-venda · retire na faculdade";
export const detalheEncerrado = "Avise-me no próximo lote";

export const semLote = {
  titulo: "Nenhum lote aberto agora",
  texto: "O próximo lote abre em breve. Deixe seu WhatsApp e a Alfa avisa assim que abrir.",
  acao: "Avise-me quando abrir",
};
