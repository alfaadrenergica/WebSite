import type { Metadata } from "next";
import Image from "next/image";
import { HowItWorks } from "@/components/sections/how-it-works";
import { LotBanner } from "@/components/sections/lot-banner";
import { ShopShowcase } from "@/components/sections/shop-showcase";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { abertura, produtos, semLote } from "@/content/loja";
import { loteAtual } from "@/content/site";

export const metadata: Metadata = {
  title: "Loja",
  description: "Peças oficiais da Alfa Adrenérgica em pré-venda por lote. Pague agora e retire na faculdade.",
};

/**
 * Loja (Figma: "Loja · Desktop" 13:284, "Loja · Mobile" 9:175 e
 * "Loja · Sem lote aberto · Mobile" 32:444). Dinâmica da loja da UseBip.
 */
export default function LojaPage() {
  if (!loteAtual.aberto) return <SemLoteAberto />;

  return (
    <>
      <section className="relative h-[520px] overflow-hidden lg:h-[640px]">
        <Image src={abertura.foto.srcCelular} alt={abertura.foto.alt} fill priority sizes="100vw" className="object-cover lg:hidden" />
        <Image src={abertura.foto.src} alt={abertura.foto.alt} fill priority sizes="100vw" className="hidden object-cover lg:block" />
        <div className="absolute inset-0 bg-black/55" aria-hidden />
        <div className="absolute inset-x-0 top-1/2 flex translate-y-[calc(-50%+40px)] flex-col items-center gap-3 px-6 text-center lg:translate-y-[calc(-50%+60px)] lg:gap-4">
          <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">{abertura.chamada}</p>
          <h1 className="font-display text-5xl leading-[48px] font-semibold uppercase lg:text-[72px] lg:leading-[60px] lg:font-bold">
            {abertura.titulo}
          </h1>
          <p className="max-w-[300px] text-[17px] leading-[26px] text-pretty lg:max-w-none lg:text-xl lg:leading-[30px]">{abertura.texto}</p>
          <div className="flex gap-3 pt-2">
            <ButtonLink href="#pecas" className="lg:px-8 lg:py-4">
              Ver peças
            </ButtonLink>
            <ButtonLink href="#como-funciona" variant="secondary" className="lg:px-8 lg:py-4">
              Como funciona
            </ButtonLink>
          </div>
        </div>
      </section>

      <LotBanner mostrarBotao={false} />
      <ShopShowcase produtos={produtos} />
      <HowItWorks />
    </>
  );
}

/** Estado vazio: uma única ação. */
function SemLoteAberto() {
  return (
    <section className="flex flex-col gap-6 px-6 py-12 lg:mx-auto lg:max-w-xl lg:px-0 lg:py-24">
      <SectionTitle as="h1">{abertura.titulo}</SectionTitle>
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border-default bg-bg-surface p-8 text-center">
        <div className="relative h-16 w-[72px]">
          <Image src="/images/marca/garra.png" alt="" fill sizes="72px" className="object-contain" />
        </div>
        <h2 className="text-[28px] leading-[34px] font-bold tracking-[-0.01em] text-balance">{semLote.titulo}</h2>
        <p className="text-[17px] leading-[26px] text-pretty text-text-secondary">{semLote.texto}</p>
        {/* Liga com POST /api/lista-de-espera quando o formulário for desenhado */}
        <ButtonLink href="/loja/avise-me" size="l" className="w-full">
          {semLote.acao}
        </ButtonLink>
      </div>
    </section>
  );
}
