import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader } from "@/components/sections/page-header";
import { comunidade, rodape } from "@/content/site";

export const metadata: Metadata = { title: "Sobre" };

export default function SobrePage() {
  return (
    <>
      <PageHeader chamada={`${rodape.frase} ${rodape.instituicao}`} titulo={comunidade.titulo} texto={comunidade.texto} />
      <div className="grid grid-cols-2 gap-3 px-6 py-12 lg:grid-cols-[1fr_440px] lg:grid-rows-2 lg:px-16 lg:pb-24">
        {comunidade.fotos.map((f, i) => (
          <div
            key={f.src}
            className={
              i === 0
                ? "relative col-span-2 h-[260px] overflow-hidden rounded-[20px] lg:col-span-1 lg:row-span-2 lg:h-[560px] lg:rounded-3xl"
                : "relative h-[200px] overflow-hidden rounded-[20px] lg:h-[274px] lg:rounded-3xl"
            }
          >
            <Image src={f.src} alt={f.alt} fill sizes={i === 0 ? "(min-width: 1024px) 860px, 100vw" : "(min-width: 1024px) 440px, 50vw"} className="object-cover" />
          </div>
        ))}
      </div>
    </>
  );
}
