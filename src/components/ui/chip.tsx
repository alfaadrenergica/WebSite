import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Filtro de categoria da loja (componente "Chip"). Selecionado = amarelo. */
export function Chip({ selected, className, ...rest }: { selected?: boolean } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 py-3 text-[15px] leading-5 font-semibold whitespace-nowrap",
        "transition-transform duration-100 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
        selected ? "bg-bg-accent text-text-on-accent" : "border border-border-strong bg-bg-elevated text-text-primary",
        className,
      )}
      {...rest}
    />
  );
}
