import type { Metadata } from "next";
import { PageHeader } from "@/components/sections/page-header";
import { ButtonLink } from "@/components/ui/button";
import { semLote } from "@/content/loja";

export const metadata: Metadata = { title: "Avise-me" };

// Formulário liga com POST /api/lista-de-espera quando for desenhado.
export default function AviseMePage() {
  return (
    <PageHeader titulo={semLote.acao} texto={semLote.texto}>
      <ButtonLink href="/contato" size="l" className="mt-2 mb-24 self-start">
        Falar com a Alfa
      </ButtonLink>
    </PageHeader>
  );
}
