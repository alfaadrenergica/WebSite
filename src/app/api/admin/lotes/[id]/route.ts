import { requireStaff } from "@/lib/auth";
import { lotActionSchema } from "@/lib/domain/schemas";
import { AppError } from "@/lib/errors";
import { ok, parseBody, route } from "@/lib/http";
import { lotAction, setLotOrderLimits } from "@/lib/services/lots";

// POST /api/admin/lotes/<id> · { acao: abrir | encerrar | prorrogar | definir_limites (admin) |
//   registrar_pedido_fornecedor | chegou | cancelar }
// Cadastro de produtos, variantes, ofertas e datas é feito pelo painel direto
// no banco (as regras de acesso liberam a diretoria de produtos). Aqui ficam
// só as ações que mexem em pedidos e disparam e-mails.
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const input = await parseBody(req, lotActionSchema);
  // limites de reserva (P0.5): só admin; o banco confere a faixa e grava o histórico
  if (input.acao === "definir_limites") {
    const admin = await requireStaff("admin");
    if (!input.pecas_por_pedido || !input.pedidos_por_hora) {
      throw new AppError("DADOS_INVALIDOS", "Informe pecas_por_pedido e pedidos_por_hora.");
    }
    return ok({ lote: await setLotOrderLimits(id, input.pecas_por_pedido, input.pedidos_por_hora, admin.person.id) });
  }
  // cancelar estorna dinheiro: exige também o financeiro
  const s = input.acao === "cancelar" ? await requireStaff("financeiro") : await requireStaff("produtos");
  if (input.acao === "prorrogar" && !input.novo_encerramento) {
    throw new AppError("DADOS_INVALIDOS", "Informe novo_encerramento.");
  }
  const lote = await lotAction(id, input.acao, s.person.id, {
    novoEncerramento: input.novo_encerramento,
    motivo: input.motivo,
  });
  return ok({ lote });
});
