/**
 * Área do membro. Conteúdo provisório: pedidos e cupons de exemplo até ler
 * /api/me/pedidos, /api/socio/carteirinha e /api/socio/cupons.
 */

export const login = {
  titulo: "Minha conta",
  texto: "Entre para ver seus pedidos, sua carteirinha e seus cupons.",
  rodape: { texto: "Ainda não é membro?", href: "/seja-membro", label: "Seja Alfa" },
};

export const exemploMembro = { nome: "Ana", periodo: 3, situacao: "Lista de espera" };

export const exemploPedidos = [
  { codigo: "ALFA-2711", item: "Camisa de jogo 2027 · M", status: "Pago", tom: "success" as const, retirada: "Retirada prevista: 15/03" },
  { codigo: "ALFA-2650", item: "Caneca Alfa", status: "Aguardando pagamento", tom: "accent" as const, retirada: "Pix vence hoje" },
];
