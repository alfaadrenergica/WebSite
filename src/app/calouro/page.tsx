import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader } from "@/components/sections/page-header";
import { ButtonLink } from "@/components/ui/button";
import { destaques } from "@/content/site";

export const metadata: Metadata = { title: "Calouro" };

const d = destaques.find((x) => x.id === "calouro")!;

export default function CalouroPage() {
  return (
    <>
      <PageHeader chamada={d.chamada} titulo={d.titulo} texto={d.texto}>
        <div className="mt-2 flex flex-wrap gap-3">
          <ButtonLink href="/loja/kit-calouro" size="l">
            Ver kit calouro
          </ButtonLink>
          <ButtonLink href="/seja-membro" size="l" variant="secondary">
            Seja Alfa
          </ButtonLink>
        </div>
      </PageHeader>
      <div className="relative mx-6 my-12 h-[320px] overflow-hidden rounded-[20px] lg:mx-16 lg:mb-24 lg:h-[560px] lg:rounded-3xl">
        <Image src={d.foto!.src} alt={d.foto!.alt} fill sizes="100vw" className="object-cover" />
      </div>
    </>
  );
}
