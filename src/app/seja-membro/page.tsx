import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { destaques } from "@/content/site";

export const metadata: Metadata = { title: "Seja membro" };

const d = destaques.find((x) => x.id === "seja-alfa")!;

/** Mesmo card amarelo do destaque "Seja Alfa" da Início. */
export default function SejaMembroPage() {
  return (
    <section className="px-6 py-12 lg:px-16 lg:py-24">
      <div className="relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-bg-accent p-8 text-text-on-accent lg:min-h-[480px] lg:justify-center lg:p-16">
        <p className="text-[15px] leading-5 font-semibold uppercase">{d.chamada}</p>
        <h1 className="font-graffiti text-[56px] leading-[1.1] lg:text-8xl lg:leading-none">{d.titulo}</h1>
        <p className="max-w-md text-[17px] leading-[26px] text-pretty lg:text-xl lg:leading-[30px]">{d.texto}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          {/* Liga com POST /api/lista-de-espera quando o formulário for desenhado */}
          <ButtonLink href="/contato" variant="dark" size="l">
            {d.acoes[0]?.label ?? "Entrar na lista de espera"}
          </ButtonLink>
          <ButtonLink href="/membro" variant="ghost" size="l" className="text-text-on-accent">
            Já sou membro
          </ButtonLink>
        </div>
        {d.imagemExtra && (
          <div className="pointer-events-none relative -mb-8 h-48 w-48 self-end lg:absolute lg:right-16 lg:bottom-0 lg:mb-0 lg:h-80 lg:w-80">
            <Image src={d.imagemExtra.src} alt={d.imagemExtra.alt} fill sizes="320px" className="object-contain object-bottom" />
          </div>
        )}
      </div>
    </section>
  );
}
