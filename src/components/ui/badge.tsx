import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Etiqueta de status (componente "Badge").
 * accent: lote aberto e destaques · success: pago e ativo · error: vencido e esgotado · neutral: informação.
 */
type Tone = "accent" | "success" | "error" | "neutral";

const tones: Record<Tone, string> = {
  accent: "bg-bg-accent text-text-on-accent",
  success: "bg-success text-text-on-accent",
  error: "bg-error text-text-on-accent",
  neutral: "bg-bg-elevated text-text-secondary",
};

export function Badge({ tone = "accent", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-1 text-xs leading-4 font-semibold tracking-[0.04em] uppercase whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
