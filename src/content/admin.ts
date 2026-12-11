/**
 * Área da diretoria. Conteúdo provisório: os números são de exemplo até o painel
 * ler as rotas /api/admin/* (ver docs/arquitetura.md).
 */

export type Perfil = "produtos" | "patrimonio" | "eventos_marketing" | "financeiro" | "admin";

export const nomesPerfil: Record<Perfil, string> = {
  produtos: "Produtos",
  patrimonio: "Patrimônio",
  eventos_marketing: "Eventos e marketing",
  financeiro: "Financeiro",
  admin: "Admin",
};

export const login = {
  titulo: "Área da diretoria",
  texto: "Entre com o e-mail da sua conta. Só quem faz parte da diretoria vê o painel.",
  aviso: "Admin e financeiro precisam da verificação em duas etapas ativa.",
};

/** Exemplo de quem está logado. */
export const exemploUsuario = { nome: "Ana", perfis: ["produtos", "financeiro"] as Perfil[] };

export type Area = {
  href: string;
  titulo: string;
  texto: string;
  perfis: Perfil[];
  /** Número de exemplo e o que ele conta */
  numero: string;
  legenda: string;
};

/** Uma área por grupo de rotas /api/admin/*. */
export const areas: Area[] = [
  {
    href: "/admin/lotes",
    titulo: "Lotes",
    texto: "Abrir, encerrar, prorrogar, registrar o pedido ao fornecedor e marcar a chegada.",
    perfis: ["produtos"],
    numero: "1",
    legenda: "lote aberto",
  },
  {
    href: "/admin/plantao",
    titulo: "Plantão",
    texto: "Venda presencial com Pix, registrada no mesmo sistema.",
    perfis: ["produtos", "patrimonio", "financeiro"],
    numero: "12",
    legenda: "vendas hoje",
  },
  {
    href: "/admin/retirada",
    titulo: "Retirada",
    texto: "Conferir os itens pelo código do pedido e confirmar a entrega.",
    perfis: ["patrimonio"],
    numero: "34",
    legenda: "pedidos prontos",
  },
  {
    href: "/admin/envios",
    titulo: "Envios",
    texto: "Informar o rastreio dos Correios e avisar o comprador.",
    perfis: ["patrimonio"],
    numero: "5",
    legenda: "sem rastreio",
  },
  {
    href: "/admin/estornos",
    titulo: "Estornos",
    texto: "Estornar pelo gateway e avisar o comprador.",
    perfis: ["financeiro"],
    numero: "2",
    legenda: "pedidos de estorno",
  },
  {
    href: "/admin/relatorios",
    titulo: "Relatórios",
    texto: "Relatório do lote e resumo para o fornecedor por produto, tamanho e cor.",
    perfis: ["financeiro", "produtos"],
    numero: "CSV",
    legenda: "lote e fornecedor",
  },
];
