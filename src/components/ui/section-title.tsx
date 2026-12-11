import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Título de seção: Teko, caixa alta. 48 px no celular, 64 px no desktop. */
export function SectionTitle({ children, className, as: Tag = "h2" }: { children: ReactNode; className?: string; as?: "h1" | "h2" }) {
  return (
    <Tag
      className={cn(
        "font-display text-5xl leading-[48px] font-semibold uppercase text-balance lg:text-[64px] lg:leading-[60px] lg:font-bold",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
