import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { EmBreve } from "@/components/ui/em-breve";

export const Route = createFileRoute("/_app/metas/marketing")({
  head: () => ({
    meta: [
      { title: "Metas de marketing, Lustro" },
      { name: "description", content: "Metas de marketing no painel da Lustro." },
      { property: "og:title", content: "Metas de marketing, Lustro" },
      { property: "og:description", content: "Metas de marketing no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <EmBreve titulo="Metas de marketing" frase="Vai acompanhar metas de leads, custo por lead e investimento em mídia." />
    </Pagina>
  ),
});
