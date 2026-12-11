import type { ReactNode } from "react";
import { SectionTitle } from "@/components/ui/section-title";

/** Topo das páginas internas: chamada amarela, título Teko e texto, como as seções da Início. */
export function PageHeader({ chamada, titulo, texto, children }: { chamada?: string; titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-3 px-6 pt-12 lg:gap-4 lg:px-16 lg:pt-24">
      {chamada && <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">{chamada}</p>}
      <SectionTitle as="h1">{titulo}</SectionTitle>
      {texto && <p className="max-w-2xl text-[17px] leading-[26px] text-pretty text-text-secondary lg:text-xl lg:leading-[30px]">{texto}</p>}
      {children}
    </header>
  );
}
