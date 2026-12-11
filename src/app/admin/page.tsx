import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { login } from "@/content/admin";

export const metadata: Metadata = {
  title: "Área da diretoria",
  robots: { index: false, follow: false },
};

/** Entrada da diretoria. Mesmo cartão do estado "Sem lote aberto" da Loja. */
export default function AdminLoginPage() {
  return (
    <section className="flex flex-col gap-6 px-6 py-12 lg:mx-auto lg:max-w-xl lg:px-0 lg:py-24">
      <SectionTitle as="h1">{login.titulo}</SectionTitle>
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border-default bg-bg-surface p-8 text-center">
        <div className="relative h-16 w-[72px]">
          <Image src="/images/marca/garra.png" alt="" fill sizes="72px" className="object-contain" />
        </div>
        <p className="text-[17px] leading-[26px] text-pretty text-text-secondary">{login.texto}</p>

        <div className="flex w-full flex-col gap-2 text-left">
          <label htmlFor="admin-email" className="text-[15px] leading-5 font-semibold">
            E-mail
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            className="min-h-11 w-full rounded-full border border-border-strong bg-bg-elevated px-4 py-3 text-[17px] leading-[26px] placeholder:text-text-muted"
          />
        </div>

        {/* Provisório: liga com o Supabase Auth (link no e-mail ou Google, volta por /auth/callback). Por ora leva ao painel de exemplo. */}
        <ButtonLink href="/admin/painel" size="l" className="w-full">
          Receber link de acesso
        </ButtonLink>
        <ButtonLink href="/admin/painel" size="l" variant="secondary" className="w-full">
          Entrar com Google
        </ButtonLink>

        <p className="text-[15px] leading-[22px] text-pretty text-text-muted">{login.aviso}</p>
      </div>
    </section>
  );
}
