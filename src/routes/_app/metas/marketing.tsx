import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { EmBreve } from "@/components/ui/em-breve";

export const Route = createFileRoute("/_app/metas/marketing")({
  head: () => ({
    meta: [
      { title: "Metas de marketing, Grupo GG" },
      { name: "description", content: "Metas de marketing no Grupo GG." },
      { property: "og:title", content: "Metas de marketing, Grupo GG" },
      { property: "og:description", content: "Metas de marketing no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <EmBreve titulo="Metas de marketing" frase="Vai acompanhar metas de leads, custo por lead e investimento em mídia." />
    </Pagina>
  ),
});
