import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Agenda } from "@/components/operacao/agenda";

export const Route = createFileRoute("/_app/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda, Lustro" },
      { name: "description", content: "Agenda no painel da Lustro." },
      { property: "og:title", content: "Agenda, Lustro" },
      { property: "og:description", content: "Agenda no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Agenda />
    </Pagina>
  ),
});
