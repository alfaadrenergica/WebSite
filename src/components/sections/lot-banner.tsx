import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { loteAtual } from "@/content/site";

/**
 * Faixa do lote aberto. Desktop: barra com contorno laranja em cima e embaixo.
 * Celular: card com contorno laranja.
 * mostrarBotao: no Início leva à Loja; na própria Loja fica escondido.
 */
export function LotBanner({ mostrarBotao = true }: { mostrarBotao?: boolean }) {
  if (!loteAtual.aberto) return null;
  return (
    <section aria-label="Lote aberto" className="px-6 pt-6 lg:p-0">
      <div className="flex flex-col items-start gap-2 rounded-2xl border border-border-accent bg-bg-surface p-4 lg:flex-row lg:items-center lg:justify-between lg:rounded-none lg:border-x-0 lg:px-16 lg:py-6">
        <div className="flex flex-col items-start gap-2 lg:flex-row lg:items-center lg:gap-6">
          <Badge>{loteAtual.nome} aberto</Badge>
          <p className="text-xl leading-[26px] font-bold tracking-[-0.005em]">
            {loteAtual.prazo}
            <span className="hidden lg:inline"> · {loteAtual.faltam}</span>
          </p>
          <p className="text-[15px] leading-[22px] text-text-secondary">
            <span className="lg:hidden">{loteAtual.resumoCelular}</span>
            <span className="hidden lg:inline">{loteAtual.retirada}</span>
          </p>
        </div>
        {mostrarBotao && (
          <>
            <ButtonLink href="/loja" variant="ghost" className="-ml-6 lg:hidden">
              Ver produtos <span aria-hidden>→</span>
            </ButtonLink>
            <ButtonLink href="/loja" className="hidden lg:inline-flex">
              Ver produtos
            </ButtonLink>
          </>
        )}
      </div>
    </section>
  );
}
