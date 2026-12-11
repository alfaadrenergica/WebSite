import type { Metadata } from "next";
import { PartnerCard } from "@/components/cards/partner-card";
import { PageHeader } from "@/components/sections/page-header";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { parceiros } from "@/content/site";

export const metadata: Metadata = { title: "Parceiros" };

export default function ParceirosPage() {
  return (
    <>
      <PageHeader titulo="Nossos parceiros" texto="Empresas que caminham com a Alfa." />
      <section className="grid gap-3 px-6 py-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 lg:px-16">
        {parceiros.map((p) => (
          <PartnerCard key={p.nome} p={p} />
        ))}
      </section>
      <section id="seja-parceiro" className="flex scroll-mt-20 flex-col gap-3 bg-bg-surface px-6 py-16 lg:items-center lg:gap-4 lg:px-16 lg:py-24 lg:text-center">
        <SectionTitle>Seja um parceiro</SectionTitle>
        <p className="max-w-2xl text-[17px] leading-[26px] text-pretty text-text-secondary lg:text-xl lg:leading-[30px]">
          Sua marca perto da maior torcida da medicina em Maceió. Fale com a diretoria.
        </p>
        <ButtonLink href="/contato" size="l" className="mt-2 self-start lg:self-auto">
          Falar com a Alfa
        </ButtonLink>
      </section>
    </>
  );
}
