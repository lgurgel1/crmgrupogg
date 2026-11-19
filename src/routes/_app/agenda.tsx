import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Agenda } from "@/components/operacao/agenda";

export const Route = createFileRoute("/_app/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda, Grupo GG" },
      { name: "description", content: "Agenda no Grupo GG." },
      { property: "og:title", content: "Agenda, Grupo GG" },
      { property: "og:description", content: "Agenda no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Agenda />
    </Pagina>
  ),
});
