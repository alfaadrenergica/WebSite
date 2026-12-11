import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/teko/600.css";
import "@fontsource/teko/700.css";
import "@fontsource/permanent-marker/400.css";
import "./globals.css";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: { default: "Atlética Alfa Adrenérgica · A maior torcida", template: "%s · Alfa Adrenérgica" },
  description: "Loja, eventos e jogos da Atlética Alfa Adrenérgica (Medicina UNIMA, Maceió) num lugar só.",
};

export const viewport: Viewport = {
  themeColor: "#0f0f0f",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-bg-accent focus:px-4 focus:py-2 focus:text-text-on-accent"
        >
          Pular para o conteúdo
        </a>
        <SiteHeader />
        <main id="conteudo">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
