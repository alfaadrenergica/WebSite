import type { Metadata } from "next";
import { PageHeader } from "@/components/sections/page-header";
import { ButtonLink } from "@/components/ui/button";
import { rodape } from "@/content/site";

export const metadata: Metadata = { title: "Contato" };

export default function ContatoPage() {
  return (
    <>
      <PageHeader titulo="Fale com a Alfa" texto="O jeito mais rápido de falar com a diretoria é pelas redes da atlética." />
      <div className="flex flex-wrap gap-3 px-6 py-12 lg:px-16 lg:pb-24">
        {rodape.redes.map((r, i) => (
          <ButtonLink key={r.href} href={r.href} size="l" variant={i === 0 ? "primary" : "secondary"}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ícone SVG pequeno do Figma */}
            <img src={r.icone} alt="" width={20} height={20} className={i === 0 ? "invert" : undefined} />
            {r.label.replace(" da Alfa", "")}
          </ButtonLink>
        ))}
      </div>
    </>
  );
}
