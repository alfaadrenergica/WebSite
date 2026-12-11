import Image from "next/image";
import Link from "next/link";
import { rodape } from "@/content/site";

/** Rodapé (Footer/Desktop e Footer/Mobile do Figma). */
export function SiteFooter() {
  return (
    <footer className="bg-bg-surface px-6 pt-6 pb-[calc(24px+env(safe-area-inset-bottom))] lg:px-16 lg:pt-16 lg:pb-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div className="flex flex-col gap-6 lg:w-80 lg:gap-4">
          <div className="relative h-14 w-[140px] lg:h-16 lg:w-40">
            <Image src="/images/marca/logotipo.png" alt="Atlética Alfa Adrenérgica" fill sizes="160px" className="object-contain object-left" />
          </div>
          <p className="text-[15px] leading-[22px] text-pretty text-text-secondary lg:text-[17px] lg:leading-[26px]">
            {rodape.frase} <br className="hidden lg:block" />
            {rodape.instituicao}
          </p>
          {/* ícones de 24 px com área de toque de 44 px; o -ml alinha o primeiro ícone ao texto */}
          <ul className="-my-2.5 -ml-2.5 flex">
            {rodape.redes.map((r) => (
              <li key={r.label}>
                <a href={r.href} target="_blank" rel="noopener noreferrer" aria-label={r.label} className="flex size-11 items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- ícone SVG pequeno do Figma */}
                  <img src={r.icone} alt="" width={24} height={24} />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Celular: uma coluna de navegação em duas colunas */}
        <nav aria-label="Rodapé" className="flex flex-col gap-3 lg:hidden">
          <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">Navegação</p>
          <ul className="grid grid-flow-col grid-cols-2 grid-rows-4 gap-x-6 text-[17px] leading-[26px]">
            {rodape.navCelular.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex min-h-11 items-center">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Desktop: três colunas */}
        <div className="hidden gap-24 lg:flex">
          {rodape.colunas.map((col) => (
            <nav key={col.titulo} aria-label={col.titulo} className="flex flex-col gap-3">
              <p className="text-[15px] leading-5 font-semibold text-text-accent uppercase">{col.titulo}</p>
              <ul className="flex flex-col gap-3 text-[17px] leading-[26px]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-text-accent">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="my-6 h-px bg-border-default lg:my-8" />
      <div className="flex flex-col gap-2 text-[15px] leading-[22px] text-text-muted lg:flex-row lg:items-center lg:justify-between">
        <p>
          © {new Date().getFullYear()} Atlética Alfa Adrenérgica<span className="hidden lg:inline"> · Todos os direitos reservados</span>
        </p>
        <Link href={rodape.diretoria.href} className="-my-3 flex min-h-11 items-center self-start hover:text-text-accent lg:self-auto">
          {rodape.diretoria.label}
        </Link>
      </div>
    </footer>
  );
}
