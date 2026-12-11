import type { Metadata } from "next";
import { PageHeader } from "@/components/sections/page-header";

export const metadata: Metadata = { title: "Transparência" };

// Dados virão de GET /api/transparencia (receita por mês, taxas do gateway e sócios ativos).
const itens = ["Receita por mês (produtos e sócios)", "Taxas do gateway de pagamento", "Número de sócios ativos"];

export default function TransparenciaPage() {
  return (
    <>
      <PageHeader titulo="Transparência" texto="Para onde vai o dinheiro da Alfa. Só números agregados, sem dados de ninguém." />
      <section className="px-6 py-12 lg:px-16 lg:pb-24">
        <div className="flex flex-col gap-4 rounded-3xl border border-border-default bg-bg-surface p-6 lg:max-w-2xl lg:p-8">
          <h2 className="text-[22px] leading-7 font-bold">O que aparece aqui</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[17px] leading-[26px] text-text-secondary">
            {itens.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="text-[15px] leading-[22px] text-text-muted">Os números entram quando o primeiro mês de vendas fechar.</p>
        </div>
      </section>
    </>
  );
}
