import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { exemploMembro, exemploPedidos } from "@/content/membro";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false, follow: false } };

/** Área do membro: pedidos e carteirinha. Dados de exemplo (src/content/membro.ts). */
export default function MembroPainelPage() {
  const m = exemploMembro;
  return (
    <div className="flex flex-col gap-8 px-6 py-12 lg:gap-12 lg:px-16 lg:py-16">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">Olá, {m.nome}</p>
          <SectionTitle as="h1">Minha conta</SectionTitle>
        </div>
        <ButtonLink href="/membro" variant="ghost" className="-ml-6 self-start lg:ml-0 lg:self-auto">
          Sair
        </ButtonLink>
      </header>

      <div className="grid gap-3 lg:grid-cols-[1fr_400px] lg:gap-6">
        <section aria-labelledby="pedidos" className="flex flex-col gap-4 rounded-3xl border border-border-default bg-bg-surface p-6 lg:p-8">
          <h2 id="pedidos" className="text-[22px] leading-7 font-bold">
            Meus pedidos
          </h2>
          <ul className="flex flex-col divide-y divide-border-default">
            {exemploPedidos.map((p) => (
              <li key={p.codigo} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-1">
                  <p className="text-[17px] leading-[26px] font-semibold">{p.item}</p>
                  <p className="text-[15px] leading-[22px] text-text-muted tabular-nums">
                    {p.codigo} · {p.retirada}
                  </p>
                </div>
                <Badge tone={p.tom} className="self-start lg:self-auto">
                  {p.status}
                </Badge>
              </li>
            ))}
          </ul>
          <ButtonLink href="/loja" variant="secondary" className="self-start">
            Ver loja
          </ButtonLink>
        </section>

        {/* Carteirinha: card amarelo como o "Seja Alfa" */}
        <section aria-labelledby="carteirinha" className="flex flex-col gap-3 rounded-3xl bg-bg-accent p-6 text-text-on-accent lg:p-8">
          <h2 id="carteirinha" className="font-display text-[32px] leading-8 font-semibold uppercase">
            Carteirinha Alfa
          </h2>
          <p className="text-[17px] leading-[26px] font-semibold">
            {m.nome} · {m.periodo}º período
          </p>
          <p className="text-[15px] leading-[22px]">Situação: {m.situacao}. A carteirinha e os cupons de membro abrem em 2027.</p>
          <ButtonLink href="/seja-membro" variant="dark" className="mt-auto self-start">
            Seja Alfa
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}
