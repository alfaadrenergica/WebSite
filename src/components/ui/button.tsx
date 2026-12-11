import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Botão do Figma (componente "Button"): Primary, Secondary, Ghost × M, L.
 * "dark" é o botão preto do card amarelo "Seja Alfa".
 * Ao pressionar: escala 0.97 em 100 ms (sem escala para quem pede menos movimento).
 * Foco por teclado: anel amarelo de 2 px (global, em globals.css).
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "dark";
export type ButtonSize = "m" | "l";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold leading-5 text-[15px] whitespace-nowrap select-none " +
  "transition-transform duration-100 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 " +
  "disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-bg-accent text-text-on-accent",
  secondary: "border border-border-strong text-text-primary",
  ghost: "text-text-primary",
  dark: "bg-bg-base text-text-accent",
};

const sizes: Record<ButtonSize, string> = {
  m: "px-6 py-3",
  l: "px-8 py-4",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "m", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; className?: string; children: ReactNode };

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
  ...rest
}: Common & Omit<ComponentProps<typeof Link>, "className" | "children">) {
  const external = typeof href === "string" && /^https?:\/\//.test(href);
  return (
    <Link
      href={href}
      className={buttonClasses(variant, size, className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
    </Link>
  );
}

export function Button({
  variant,
  size,
  className,
  children,
  type = "button",
  ...rest
}: Common & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}
