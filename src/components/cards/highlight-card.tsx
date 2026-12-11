import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import type { Destaque } from "@/content/site";
import { cn } from "@/lib/cn";

/**
 * Card grande da faixa de destaques do Início ("Bloco · Loja", "Bloco · Esportes"...).
 * Celular 320 × 480; desktop 1080 × 608. Foto com véu escuro liso (sem degradê).
 */
export function HighlightCard({ d, priority }: { d: Destaque; priority?: boolean }) {
  const amarelo = !!d.amarelo;
  return (
    <article
      className={cn(
        "relative h-[480px] w-[320px] overflow-hidden rounded-3xl lg:h-[608px] lg:w-[1080px]",
        amarelo ? "bg-bg-accent text-text-on-accent" : "bg-bg-elevated",
      )}
    >
      {d.foto && (
        <>
          {/* celular: foto em retrato; desktop: foto em paisagem (quando houver as duas) */}
          <Image
            src={d.foto.srcCelular ?? d.foto.src}
            alt={d.foto.alt}
            fill
            sizes="320px"
            className={cn("object-cover", d.foto.srcCelular && "lg:hidden")}
            priority={priority}
          />
          {d.foto.srcCelular && (
            <Image src={d.foto.src} alt={d.foto.alt} fill sizes="1080px" className="hidden object-cover lg:block" priority={priority} />
          )}
          <div className="absolute inset-0 bg-black/50" aria-hidden />
        </>
      )}

      {d.imagemExtra && (
        <div className="absolute bottom-4 left-1/2 h-[200px] w-[242px] -translate-x-1/2 lg:bottom-6 lg:h-[348px] lg:w-[420px]">
          <Image src={d.imagemExtra.src} alt={d.imagemExtra.alt} fill sizes="(min-width: 1024px) 420px, 242px" className="object-contain" />
        </div>
      )}

      <div
        className={cn(
          "absolute inset-x-0 flex flex-col items-center gap-2.5 px-6 text-center lg:gap-3 lg:px-12",
          d.posicaoTexto === "baixo" ? "bottom-10 lg:bottom-14" : "top-10 lg:top-14",
        )}
      >
        <p
          className={cn(
            "text-xs leading-4 font-semibold uppercase lg:text-[15px] lg:leading-5",
            amarelo ? "text-text-on-accent" : "text-text-accent",
          )}
        >
          {d.chamada}
        </p>
        <h3
          className={cn(
            "text-balance uppercase",
            d.grafite
              ? "font-graffiti text-[32px] leading-[1.1] normal-case lg:text-[56px]"
              : "font-display text-5xl leading-[48px] font-semibold lg:text-[64px] lg:leading-[60px] lg:font-bold",
          )}
        >
          {d.titulo}
        </h3>
        <p className="text-[17px] leading-[26px] text-pretty lg:text-xl lg:leading-[30px]">{d.texto}</p>
        <div className="flex gap-2 lg:gap-3">
          {d.acoes.map((a) => (
            <ButtonLink
              key={a.label}
              href={a.href}
              variant={a.estilo ?? "primary"}
              size={a.estilo === "dark" ? "l" : "m"}
              className="lg:px-8 lg:py-4"
            >
              {a.label}
            </ButtonLink>
          ))}
        </div>
      </div>
    </article>
  );
}
