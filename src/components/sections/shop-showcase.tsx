"use client";

import { useMemo, useState } from "react";
import { Carousel, CarouselArrows, CarouselTrack } from "@/components/carousel";
import { ProductCard } from "@/components/cards/product-card";
import { Chip } from "@/components/ui/chip";
import { categorias, type CategoriaId, type Produto } from "@/content/loja";

/**
 * Vitrine da Loja (dinâmica da UseBip): filtros em chips com setas à direita
 * e os produtos numa única linha que desliza para o lado.
 * Lotes abertos aparecem antes dos encerrados.
 */
export function ShopShowcase({ produtos }: { produtos: Produto[] }) {
  const [categoria, setCategoria] = useState<CategoriaId>("todos");

  const visiveis = useMemo(
    () =>
      produtos
        .filter((p) => categoria === "todos" || p.categoria === categoria)
        .sort((a, b) => Number(!!a.encerrado) - Number(!!b.encerrado)),
    [produtos, categoria],
  );

  return (
    <section id="pecas" aria-label="Peças do lote" className="scroll-mt-20">
      {/* key: ao trocar de filtro, a faixa volta para o começo */}
      <Carousel key={categoria} label="Peças do lote">
        <div className="flex items-center justify-between pt-8 pb-4 lg:px-16 lg:pt-12 lg:pb-6">
          <div role="group" aria-label="Filtrar por categoria" className="scrollbar-none flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 lg:flex-none lg:gap-3 lg:px-0">
            {categorias.map((c) => (
              <Chip key={c.id} selected={c.id === categoria} onClick={() => setCategoria(c.id)}>
                {c.label}
              </Chip>
            ))}
          </div>
          <CarouselArrows className="hidden lg:flex" />
        </div>

        {visiveis.length > 0 ? (
          <CarouselTrack className="scroll-px-4 gap-3 px-4 pb-12 lg:scroll-px-16 lg:gap-6 lg:px-16 lg:pb-24 [&>*]:w-60 lg:[&>*]:w-[300px]">
            {visiveis.map((p) => (
              <ProductCard key={p.slug} p={p} />
            ))}
          </CarouselTrack>
        ) : (
          <p className="px-4 pb-12 text-[17px] leading-[26px] text-text-secondary lg:px-16 lg:pb-24" role="status">
            Nenhuma peça nesta categoria neste lote.
          </p>
        )}
      </Carousel>
    </section>
  );
}
