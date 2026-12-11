import { SectionTitle } from "@/components/ui/section-title";
import { comoFunciona } from "@/content/site";

/** "Como funciona" da pré-venda. Celular: lista; desktop: três cards. */
export function HowItWorks() {
  return (
    <section id="como-funciona" className="flex scroll-mt-20 flex-col gap-4 bg-bg-surface px-6 py-12 lg:gap-8 lg:p-16">
      <SectionTitle>Como funciona</SectionTitle>
      <ol className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        {comoFunciona.map((passo, i) => (
          <li
            key={passo.titulo}
            className="flex gap-4 lg:flex-1 lg:flex-col lg:rounded-2xl lg:border lg:border-border-default lg:bg-bg-base lg:p-6 lg:shadow-lg"
          >
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-bg-accent font-display text-[32px] leading-8 font-semibold text-text-on-accent lg:size-12"
            >
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-1 lg:gap-4">
              <h3 className="text-xl leading-[26px] font-bold tracking-[-0.005em] lg:text-[28px] lg:leading-[34px] lg:tracking-[-0.01em]">
                <span className="sr-only">Passo {i + 1}: </span>
                {passo.titulo}
              </h3>
              <p className="text-[15px] leading-[22px] text-pretty text-text-secondary lg:text-[17px] lg:leading-[26px]">{passo.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
