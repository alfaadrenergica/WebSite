import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";

export const metadata: Metadata = { title: "Sacola" };

/** Sacola vazia (mesmo cartão do "Sem lote aberto"). Itens entram com o checkout (/api/checkout). */
export default function SacolaPage() {
  return (
    <section className="flex flex-col gap-6 px-6 py-12 lg:mx-auto lg:max-w-xl lg:px-0 lg:py-24">
      <SectionTitle as="h1">Sacola</SectionTitle>
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border-default bg-bg-surface p-8 text-center">
        <div className="relative h-16 w-[72px]">
          <Image src="/images/marca/garra.png" alt="" fill sizes="72px" className="object-contain" />
        </div>
        <h2 className="text-[28px] leading-[34px] font-bold tracking-[-0.01em] text-balance">Sua sacola está vazia</h2>
        <p className="text-[17px] leading-[26px] text-pretty text-text-secondary">Escolha suas peças do lote aberto e pague por Pix ou cartão.</p>
        <ButtonLink href="/loja#pecas" size="l" className="w-full">
          Ver peças
        </ButtonLink>
      </div>
    </section>
  );
}
