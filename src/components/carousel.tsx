"use client";

import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

/**
 * Faixa deslizante (anotação do Figma: "arrastar ou rolar para o lado, scroll-snap;
 * desktop com setas, celular só com o dedo; indicador amarelo no card atual;
 * sem avanço automático; respeita prefers-reduced-motion").
 *
 * Uso:
 *   <Carousel label="Destaques">
 *     <CarouselTrack>{cards}</CarouselTrack>
 *     <CarouselDots /> <CarouselArrows />
 *   </Carousel>
 * As setas e os indicadores podem ficar em qualquer lugar dentro do <Carousel>.
 */

type Ctx = {
  trackRef: React.RefObject<HTMLDivElement | null>;
  index: number;
  count: number;
  canPrev: boolean;
  canNext: boolean;
  goTo: (i: number) => void;
  setCount: (n: number) => void;
  label: string;
  trackId: string;
};

const CarouselContext = createContext<Ctx | null>(null);

function useCarousel() {
  const ctx = useContext(CarouselContext);
  if (!ctx) throw new Error("Use dentro de <Carousel>");
  return ctx;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Carousel({ label, id, children, className }: { label: string; id?: string; children: ReactNode; className?: string }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });
  const trackId = id ?? `faixa-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  const items = useCallback(() => Array.from(trackRef.current?.children ?? []) as HTMLElement[], []);

  // descobre o card atual pela posição de rolagem
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const padStart = parseFloat(getComputedStyle(track).paddingLeft) || 0;
        const list = items();
        let best = 0;
        let bestDist = Infinity;
        list.forEach((el, i) => {
          const dist = Math.abs(el.offsetLeft - padStart - track.scrollLeft);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        });
        const max = track.scrollWidth - track.clientWidth;
        setIndex(track.scrollLeft >= max - 2 ? list.length - 1 : best);
        setEdges({ start: track.scrollLeft <= 2, end: track.scrollLeft >= max - 2 });
      });
    };
    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items, count]);

  const goTo = useCallback(
    (i: number) => {
      const track = trackRef.current;
      const list = items();
      const target = list[Math.max(0, Math.min(i, list.length - 1))];
      if (!track || !target) return;
      const padStart = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      track.scrollTo({ left: target.offsetLeft - padStart, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    },
    [items],
  );

  const value = useMemo<Ctx>(
    () => ({ trackRef, index, count, canPrev: !edges.start, canNext: !edges.end, goTo, setCount, label, trackId }),
    [index, count, edges, goTo, label, trackId],
  );

  return (
    <CarouselContext.Provider value={value}>
      <div className={className}>{children}</div>
    </CarouselContext.Provider>
  );
}

export function CarouselTrack({ children, className }: { children: ReactNode; className?: string }) {
  const { trackRef, setCount, label, trackId } = useCarousel();
  const slides = Children.toArray(children).filter(isValidElement);
  const n = slides.length;
  useEffect(() => setCount(n), [n, setCount]);

  return (
    <div
      id={trackId}
      ref={trackRef}
      role="region"
      aria-roledescription="carrossel"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-offset-[-2px]",
        className,
      )}
    >
      {slides.map((child, i) => (
        <div key={i} role="group" aria-roledescription="item" aria-label={`${i + 1} de ${n}`} className="shrink-0 snap-start">
          {child}
        </div>
      ))}
    </div>
  );
}

export function CarouselDots({ className }: { className?: string }) {
  const { index, count, goTo, trackId } = useCarousel();
  if (count < 2) return null;
  return (
    <div className={cn("flex items-center", className)}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Ir para o item ${i + 1}`}
          aria-current={i === index ? "true" : undefined}
          aria-controls={trackId}
          onClick={() => goTo(i)}
          // área de toque de 24 px em volta do indicador de 8 px
          className="flex h-6 items-center px-1"
        >
          <span
            className={cn(
              "block h-2 rounded-full transition-[width,background-color] duration-200 ease-out motion-reduce:transition-none",
              i === index ? "w-6 bg-bg-accent" : "w-2 bg-border-strong",
            )}
          />
        </button>
      ))}
    </div>
  );
}

export function CarouselArrows({ className }: { className?: string }) {
  const { index, canPrev, canNext, goTo, trackId } = useCarousel();
  return (
    <div className={cn("flex gap-3", className)}>
      <ArrowButton dir="prev" disabled={!canPrev} onClick={() => goTo(index - 1)} controls={trackId} />
      <ArrowButton dir="next" disabled={!canNext} onClick={() => goTo(index + 1)} controls={trackId} />
    </div>
  );
}

function ArrowButton({ dir, disabled, onClick, controls }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void; controls: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-controls={controls}
      aria-label={dir === "prev" ? "Anterior" : "Próximo"}
      className={cn(
        "flex size-11 items-center justify-center rounded-full border border-border-strong bg-bg-surface",
        "transition-transform duration-100 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
        "disabled:opacity-40",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ícone SVG do Figma */}
      <img src={dir === "prev" ? "/icons/chevron-left.svg" : "/icons/chevron-right.svg"} alt="" width={20} height={20} />
    </button>
  );
}
