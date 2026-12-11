import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader } from "@/components/sections/page-header";
import { ButtonLink } from "@/components/ui/button";
import { destaques } from "@/content/site";

export const metadata: Metadata = { title: "Esportes" };

const d = destaques.find((x) => x.id === "esportes")!;

export default function EsportesPage() {
  return (
    <>
      <PageHeader chamada={d.chamada} titulo={d.titulo} texto={d.texto}>
        <ButtonLink href="/contato" size="l" className="mt-2 self-start">
          Quero entrar no time
        </ButtonLink>
      </PageHeader>
      <div className="relative mx-6 my-12 h-[320px] overflow-hidden rounded-[20px] lg:mx-16 lg:mb-24 lg:h-[560px] lg:rounded-3xl">
        <Image src={d.foto!.src} alt={d.foto!.alt} fill sizes="100vw" className="object-cover" />
      </div>
    </>
  );
}
