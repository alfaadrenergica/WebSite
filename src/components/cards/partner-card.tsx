import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import type { Parceiro } from "@/content/site";
import { cn } from "@/lib/cn";

/**
 * Card de parceiro (Figma "Partner Card").
 * Fundo do logo branco; escuro com contorno para logos brancos (ex.: Master).
 */
export function PartnerCard({ p, className }: { p: Parceiro; className?: string }) {
  return (
    <article className={cn("flex h-full flex-col items-start gap-3 rounded-3xl border border-border-default bg-bg-surface p-6", className)}>
      <div
        className={cn(
          "relative mb-1 flex h-32 w-full items-center justify-center rounded-2xl px-7 py-5",
          p.fundoEscuro ? "border border-border-strong bg-bg-base" : "bg-white",
        )}
      >
        <div className="relative size-full">
          <Image src={p.logo.src} alt={p.logo.alt} fill sizes="320px" className="object-contain" />
        </div>
      </div>
      <p className="text-xs leading-4 font-semibold text-text-muted uppercase">{p.categoria}</p>
      <h3 className="text-xl leading-[26px] font-bold tracking-[-0.005em]">{p.nome}</h3>
      <p className="text-[15px] leading-[22px] text-pretty text-text-secondary">{p.descricao}</p>
      <ButtonLink href={p.site} variant="secondary" className="mt-auto" aria-label={`Visitar o site da ${p.nome} (abre em nova aba)`}>
        Visitar site
      </ButtonLink>
    </article>
  );
}
