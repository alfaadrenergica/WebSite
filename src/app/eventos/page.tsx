import type { Metadata } from "next";
import { EventCard } from "@/components/cards/event-card";
import { PageHeader } from "@/components/sections/page-header";
import { eventos } from "@/content/site";

export const metadata: Metadata = { title: "Eventos" };

export default function EventosPage() {
  return (
    <>
      <PageHeader titulo="Próximos eventos" texto="Festas, jogos e torneios da Alfa. O ingresso é vendido fora do site." />
      <section className="grid gap-3 px-6 py-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 lg:px-16 lg:pb-24">
        {eventos.map((e) => (
          <EventCard key={e.nome} e={e} />
        ))}
      </section>
    </>
  );
}
