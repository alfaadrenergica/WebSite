import { ButtonLink } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";

/** Páginas ainda não desenhadas (Eventos, Calouro, Produto...) caem aqui por enquanto. */
export default function NotFound() {
  return (
    <section className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <SectionTitle as="h1">Página em construção</SectionTitle>
      <p className="max-w-md text-[17px] leading-[26px] text-pretty text-text-secondary">
        Esta parte do site ainda está sendo feita. Enquanto isso, veja as peças do lote aberto.
      </p>
      <ButtonLink href="/loja" size="l">
        Ver loja
      </ButtonLink>
    </section>
  );
}
