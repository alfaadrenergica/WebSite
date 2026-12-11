import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import type { Evento } from "@/content/site";
import { cn } from "@/lib/cn";

/** Card de evento (Figma "Event Card"): À venda (botão Ingressos) ou Em breve. O ingresso é vendido fora. */
export function EventCard({ e, className }: { e: Evento; className?: string }) {
  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-3xl border border-border-default bg-bg-surface shadow-lg",
        className,
      )}
    >
      <div className="relative h-[180px] w-full">
        <Image src={e.foto.src} alt={e.foto.alt} fill sizes="(min-width: 1024px) 420px, 300px" className="object-cover" />
      </div>
      <div className="flex flex-col items-start gap-2 p-4">
        <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">{e.quando}</p>
        <h3 className="text-xl leading-[26px] font-bold tracking-[-0.005em] text-balance">{e.nome}</h3>
        <p className="text-[15px] leading-[22px] text-text-secondary">{e.onde}</p>
        {e.ingressoUrl ? (
          <ButtonLink href={e.ingressoUrl} variant="secondary" className="w-full">
            Ingressos
          </ButtonLink>
        ) : (
          <Badge tone="neutral">Ingressos em breve</Badge>
        )}
      </div>
    </article>
  );
}
