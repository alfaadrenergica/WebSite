"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { navegacao } from "@/content/site";
import { cn } from "@/lib/cn";

/** Cabeçalho (Header/Desktop e Header/Mobile do Figma). Fixo no topo, fundo quase sólido. */
export function SiteHeader() {
  const pathname = usePathname();
  // o menu guarda em qual página foi aberto: ao trocar de página, fecha sozinho
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setOpenAt((typeof v === "function" ? v(open) : v) ? pathname : null);
  const menuId = useId();

  // fecha com Esc
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-border-default bg-bg-base/[0.96] pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center justify-between px-4 lg:h-20 lg:px-16">
        <Link href="/" aria-label="Alfa Adrenérgica, página inicial" className="relative h-10 w-[100px] lg:h-12 lg:w-[120px]">
          <Image src="/images/marca/logotipo.png" alt="" fill sizes="120px" className="object-contain" priority />
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-[15px] leading-5 font-semibold">
            {navegacao.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn("py-3 hover:text-text-accent", isActive(item.href) ? "text-text-accent" : "text-text-primary")}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 lg:gap-2">
          <IconLink href="/meus-pedidos" icon="/icons/conta.svg" label="Minha conta e meus pedidos" />
          <IconLink href="/sacola" icon="/icons/sacola.svg" label="Sacola" />
          <ButtonLink href="/seja-membro" className="hidden lg:inline-flex">
            Seja membro
          </ButtonLink>
          <button
            type="button"
            className="flex size-11 items-center justify-center lg:hidden"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((v) => !v)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ícone SVG pequeno do Figma */}
            <img src="/icons/menu.svg" alt="" width={24} height={24} />
          </button>
        </div>
      </div>

      <nav
        id={menuId}
        aria-label="Principal"
        hidden={!open}
        className="border-t border-border-default bg-bg-base px-4 pb-[calc(16px+env(safe-area-inset-bottom))] lg:hidden"
      >
        <ul className="flex flex-col py-2 text-[17px] leading-[26px]">
          {navegacao.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center",
                  isActive(item.href) ? "font-semibold text-text-accent" : "text-text-primary",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/seja-membro" className="w-full">
          Seja membro
        </ButtonLink>
      </nav>
    </header>
  );
}

function IconLink({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className="flex size-11 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- ícone SVG pequeno do Figma */}
      <img src={icon} alt="" width={24} height={24} />
    </Link>
  );
}
