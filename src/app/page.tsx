import Image from "next/image";
import { Carousel, CarouselArrows, CarouselDots, CarouselTrack } from "@/components/carousel";
import { EventCard } from "@/components/cards/event-card";
import { HighlightCard } from "@/components/cards/highlight-card";
import { PartnerCard } from "@/components/cards/partner-card";
import { LotBanner } from "@/components/sections/lot-banner";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { abertura, comunidade, destaques, eventos, parceiros } from "@/content/site";

/** Início (Figma: "Início · Desktop" 43:449 e "Início · Mobile" 44:532). */
export default function InicioPage() {
  return (
    <>
      {/* Abertura */}
      <section className="flex flex-col items-center gap-3 pt-12 lg:gap-4 lg:pt-[72px]">
        <div className="flex flex-col items-center gap-3 px-6 text-center lg:gap-4">
          <p className="font-graffiti text-[32px] leading-[1.1] text-text-accent">{abertura.chamada}</p>
          <h1 className="font-graffiti text-[56px] leading-[1.1] text-balance lg:text-8xl lg:leading-none lg:uppercase">
            {abertura.titulo}
          </h1>
          <p className="max-w-xl text-[17px] leading-[26px] text-pretty text-text-secondary lg:max-w-none lg:text-xl lg:leading-[30px]">
            {abertura.texto}
          </p>
          <div className="flex gap-3">
            <ButtonLink href="/loja" size="l">
              Ver loja
            </ButtonLink>
            <ButtonLink href="/eventos" size="l" variant="secondary">
              Ver eventos
            </ButtonLink>
          </div>
        </div>
        <div className="relative mt-5 h-[480px] w-full lg:mt-8 lg:h-[720px]">
          <Image src={abertura.foto.src} alt={abertura.foto.alt} fill priority sizes="100vw" className="object-cover" />
        </div>
      </section>

      <LotBanner />

      {/* Destaques: faixa deslizante (estilo "Endless entertainment" da Apple) */}
      <section aria-label="Destaques" className="pt-8 pb-12 lg:pt-12 lg:pb-16">
        <Carousel label="Destaques" className="flex flex-col gap-6">
          <CarouselTrack className="scroll-px-4 gap-3 px-4 lg:scroll-px-[120px] lg:gap-6 lg:px-[120px]">
            {destaques.map((d, i) => (
              <HighlightCard key={d.id} d={d} priority={i === 0} />
            ))}
          </CarouselTrack>
          <div className="flex items-center justify-center px-4 lg:justify-between lg:px-[120px]">
            <CarouselDots className="-ml-1" />
            <CarouselArrows className="hidden lg:flex" />
          </div>
        </Carousel>
      </section>

      {/* Próximos eventos */}
      <section className="flex flex-col gap-6 py-16 pl-6 lg:gap-8 lg:px-16 lg:py-24">
        <div className="flex items-end justify-between">
          <SectionTitle>Próximos eventos</SectionTitle>
          <ButtonLink href="/eventos" variant="ghost" className="hidden lg:inline-flex">
            Ver todos os eventos
          </ButtonLink>
        </div>
        <Carousel label="Próximos eventos">
          <CarouselTrack className="scroll-pr-6 gap-3 pr-6 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:pr-0 [&>*]:w-[300px] lg:[&>*]:w-auto">
            {eventos.map((e) => (
              <EventCard key={e.nome} e={e} />
            ))}
          </CarouselTrack>
        </Carousel>
        <ButtonLink href="/eventos" variant="ghost" className="-ml-6 self-start lg:hidden">
          Ver todos os eventos
        </ButtonLink>
      </section>

      {/* Mais que uma atlética */}
      <section className="flex flex-col gap-3 bg-bg-surface px-6 py-16 lg:items-center lg:gap-4 lg:px-16 lg:py-24">
        <SectionTitle className="lg:text-center">{comunidade.titulo}</SectionTitle>
        <p className="text-[17px] leading-[26px] text-pretty text-text-secondary lg:text-center lg:text-xl lg:leading-[30px]">
          {comunidade.texto}
        </p>
        <div className="mt-0 grid w-full grid-cols-2 gap-3 lg:mt-6 lg:grid-cols-[1fr_440px] lg:grid-rows-2">
          {comunidade.fotos.map((f, i) => (
            <div
              key={f.src}
              className={
                i === 0
                  ? "relative col-span-2 h-[260px] overflow-hidden rounded-[20px] lg:col-span-1 lg:row-span-2 lg:h-[560px] lg:rounded-3xl"
                  : "relative h-[200px] overflow-hidden rounded-[20px] lg:h-[274px] lg:rounded-3xl"
              }
            >
              <Image src={f.src} alt={f.alt} fill sizes={i === 0 ? "(min-width: 1024px) 860px, 100vw" : "(min-width: 1024px) 440px, 50vw"} className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* Nossos parceiros */}
      <section className="flex flex-col gap-4 py-16 pl-6 lg:gap-6 lg:px-16 lg:py-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2">
            <SectionTitle>Nossos parceiros</SectionTitle>
            <p className="text-[17px] leading-[26px] text-text-secondary lg:text-xl lg:leading-[30px]">Empresas que caminham com a Alfa.</p>
          </div>
          <ButtonLink href="/parceiros#seja-parceiro" variant="ghost" className="hidden lg:inline-flex">
            Seja um parceiro
          </ButtonLink>
        </div>
        <Carousel label="Nossos parceiros">
          <CarouselTrack className="scroll-pr-6 gap-3 pr-6 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:pr-0 [&>*]:w-[300px] lg:[&>*]:w-auto">
            {parceiros.map((p) => (
              <PartnerCard key={p.nome} p={p} />
            ))}
          </CarouselTrack>
        </Carousel>
        <ButtonLink href="/parceiros#seja-parceiro" variant="ghost" className="-ml-6 self-start lg:hidden">
          Seja um parceiro
        </ButtonLink>
      </section>
    </>
  );
}
