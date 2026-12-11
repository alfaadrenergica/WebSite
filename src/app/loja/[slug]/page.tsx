import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { detalheAberto, detalheEncerrado, produtos } from "@/content/loja";
import { formatBRL } from "@/lib/money";

export const dynamicParams = false;
export const generateStaticParams = () => produtos.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: produtos.find((x) => x.slug === slug)?.nome ?? "Loja" };
}

/** Página do produto. Escolha de tamanho e sacola entram com o checkout (/api/checkout). */
export default async function ProdutoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = produtos.find((x) => x.slug === slug);
  if (!p) notFound();
  const encerrado = !!p.encerrado;

  return (
    <div className="flex flex-col gap-6 px-6 py-12 lg:grid lg:grid-cols-2 lg:gap-16 lg:px-16 lg:py-24">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-bg-elevated lg:rounded-3xl">
        {p.foto ? (
          <Image src={p.foto.src} alt={p.foto.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain" />
        ) : (
          <Image src="/images/marca/garra.png" alt="" fill sizes="200px" className="object-contain p-[30%] opacity-40" />
        )}
      </div>
      <div className="flex flex-col items-start gap-4 lg:justify-center">
        <ButtonLink href="/loja#pecas" variant="ghost" className="-ml-6">
          ← Loja
        </ButtonLink>
        {encerrado ? <Badge tone="neutral">Lote encerrado</Badge> : <Badge>Pré-venda</Badge>}
        <h1 className="font-display text-5xl leading-[48px] font-semibold uppercase text-balance lg:text-[64px] lg:leading-[60px] lg:font-bold">{p.nome}</h1>
        <p className={encerrado ? "text-[28px] leading-[34px] font-bold text-text-muted tabular-nums" : "text-[28px] leading-[34px] font-bold tabular-nums"}>
          {formatBRL(p.precoCentavos)}
        </p>
        <p className="text-[17px] leading-[26px] text-text-secondary">{encerrado ? detalheEncerrado : detalheAberto}</p>
        {encerrado ? (
          <ButtonLink href="/contato" size="l" variant="secondary" className="w-full lg:w-auto">
            Avise-me no próximo lote
          </ButtonLink>
        ) : (
          <>
            <Button size="l" className="w-full lg:w-auto" disabled>
              Adicionar à sacola
            </Button>
            <p className="text-[15px] leading-[22px] text-text-muted">A compra pelo site abre quando o pagamento estiver ligado.</p>
          </>
        )}
      </div>
    </div>
  );
}
