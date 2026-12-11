import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { areas, exemploUsuario, nomesPerfil } from "@/content/admin";
import { loteAtual } from "@/content/site";

export const metadata: Metadata = {
  title: "Painel da diretoria",
  robots: { index: false, follow: false },
};

/** Painel inicial da diretoria: lote atual e um atalho por área. Dados de exemplo (src/content/admin.ts). */
export default function AdminPainelPage() {
  const { nome, perfis } = exemploUsuario;

  return (
    <div className="flex flex-col gap-8 px-6 py-12 lg:gap-12 lg:px-16 lg:py-16">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">Olá, {nome}</p>
          <SectionTitle as="h1">Painel da diretoria</SectionTitle>
          <ul className="flex flex-wrap gap-2" aria-label="Seus perfis">
            {perfis.map((p) => (
              <li key={p}>
                <Badge tone="neutral">{nomesPerfil[p]}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <ButtonLink href="/admin" variant="ghost" className="-ml-6 self-start lg:ml-0 lg:self-auto">
          Sair
        </ButtonLink>
      </header>

      {/* Lote atual: mesmo conteúdo da faixa amarela do site */}
      <section
        aria-label="Lote atual"
        className="flex flex-col gap-4 rounded-3xl border border-border-default bg-bg-surface p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8"
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-[32px] leading-8 font-semibold uppercase">{loteAtual.nome}</h2>
            <Badge tone={loteAtual.aberto ? "accent" : "neutral"}>{loteAtual.aberto ? "Aberto" : "Fechado"}</Badge>
          </div>
          <p className="text-[17px] leading-[26px] text-text-secondary">
            {loteAtual.prazo} · {loteAtual.faltam}
          </p>
          <p className="text-[15px] leading-[22px] text-text-muted">{loteAtual.retirada}</p>
        </div>
        <ButtonLink href="/admin/lotes" className="self-start lg:self-auto">
          Gerenciar lote
        </ButtonLink>
      </section>

      <section aria-label="Áreas" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {areas.map((a) => {
          const liberada = a.perfis.some((p) => perfis.includes(p)) || perfis.includes("admin");
          return (
            <Link
              key={a.href}
              href={a.href}
              aria-disabled={!liberada || undefined}
              tabIndex={liberada ? undefined : -1}
              className="group flex flex-col gap-4 rounded-3xl border border-border-default bg-bg-surface p-6 transition-colors hover:border-border-strong aria-disabled:pointer-events-none aria-disabled:opacity-40 lg:p-8"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[22px] leading-7 font-bold group-hover:text-text-accent">{a.titulo}</h2>
                {!liberada && <Badge tone="neutral">Sem acesso</Badge>}
              </div>
              <p className="text-[17px] leading-[26px] text-pretty text-text-secondary">{a.texto}</p>
              <div className="mt-auto flex items-end justify-between gap-3 border-t border-border-default pt-4">
                <p className="flex flex-col">
                  <span className="font-display text-5xl leading-[48px] font-semibold tabular-nums">{a.numero}</span>
                  <span className="text-[15px] leading-5 text-text-muted">{a.legenda}</span>
                </p>
                <span className="text-xs leading-4 tracking-[0.04em] text-text-muted uppercase">
                  {a.perfis.map((p) => nomesPerfil[p]).join(" · ")}
                </span>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
