import Image from "next/image";
import Link from "next/link";
import type { Produto } from "@/content/loja";
import { detalheAberto, detalheEncerrado } from "@/content/loja";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/cn";

/**
 * Card de produto (Figma "Product Card", estilo vitrine da UseBip).
 * O card inteiro abre a página do produto; o tamanho é escolhido lá.
 * Foto 3:4. Com "foto2", a foto troca ao passar o mouse (só em quem tem mouse).
 * Encerrado: foto esmaecida, selo "Lote encerrado", preço apagado e "Avise-me no próximo lote".
 */
export function ProductCard({ p, className }: { p: Produto; className?: string }) {
  const encerrado = !!p.encerrado;
  return (
    <Link href={`/loja/${p.slug}`} className={cn("group flex flex-col gap-3 rounded-2xl", className)}>
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-bg-elevated">
        {p.foto ? (
          <>
            <Image
              src={p.foto.src}
              alt={p.foto.alt}
              fill
              sizes="(min-width: 1024px) 300px, 240px"
              className={cn("object-contain", encerrado && "opacity-50")}
            />
            {p.foto2 && (
              <Image
                src={p.foto2.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 300px, 240px"
                className="object-contain opacity-0 transition-opacity duration-200 [@media(hover:hover)]:group-hover:opacity-100 motion-reduce:transition-none"
              />
            )}
          </>
        ) : (
          // sem foto ainda: a garra da Alfa ocupa o lugar
          <Image
            src="/images/marca/garra.png"
            alt=""
            fill
            sizes="(min-width: 1024px) 300px, 240px"
            className={cn("object-contain", encerrado ? "opacity-50" : "opacity-55")}
          />
        )}
        {encerrado && (
          <span className="absolute top-3 left-3 rounded-full bg-bg-elevated px-2 py-1 text-xs leading-4 font-semibold tracking-[0.04em] text-text-secondary uppercase">
            Lote encerrado
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex gap-3 text-[17px] leading-[26px] font-semibold">
          <h3 className="min-w-0 flex-1 text-pretty group-hover:underline group-hover:underline-offset-4">{p.nome}</h3>
          <p className={cn("shrink-0 text-right tabular-nums", encerrado ? "text-text-muted" : "text-text-primary")}>
            {formatBRL(p.precoCentavos)}
          </p>
        </div>
        <p className={cn("text-[15px] leading-[22px]", encerrado ? "text-text-accent" : "text-text-secondary")}>
          {encerrado ? detalheEncerrado : detalheAberto}
        </p>
      </div>
    </Link>
  );
}
