import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { areas, nomesPerfil } from "@/content/admin";

const slug = (href: string) => href.split("/").pop()!;

export const dynamicParams = false;
export const generateStaticParams = () => areas.map((a) => ({ area: slug(a.href) }));
export const metadata: Metadata = { title: "Painel da diretoria", robots: { index: false, follow: false } };

/** Uma área do painel. As ações ligam com a rota /api/admin/* correspondente. */
export default async function AdminAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  const a = areas.find((x) => slug(x.href) === area);
  if (!a) notFound();

  return (
    <div className="flex flex-col gap-8 px-6 py-12 lg:px-16 lg:py-16">
      <ButtonLink href="/admin/painel" variant="ghost" className="-ml-6 self-start">
        ← Painel
      </ButtonLink>
      <header className="flex flex-col gap-3">
        <SectionTitle as="h1">{a.titulo}</SectionTitle>
        <p className="max-w-2xl text-[17px] leading-[26px] text-pretty text-text-secondary lg:text-xl lg:leading-[30px]">{a.texto}</p>
        <ul className="flex flex-wrap gap-2" aria-label="Perfis com acesso">
          {a.perfis.map((p) => (
            <li key={p}>
              <Badge tone="neutral">{nomesPerfil[p]}</Badge>
            </li>
          ))}
        </ul>
      </header>
      <section className="flex flex-col gap-2 rounded-3xl border border-border-default bg-bg-surface p-6 lg:p-8">
        <p className="flex items-baseline gap-3">
          <span className="font-display text-5xl leading-[48px] font-semibold tabular-nums">{a.numero}</span>
          <span className="text-[17px] leading-[26px] text-text-secondary">{a.legenda}</span>
        </p>
        <p className="text-[15px] leading-[22px] text-text-muted">Número de exemplo. A lista e as ações entram quando o painel ler o banco.</p>
      </section>
    </div>
  );
}
