import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Operacional } from "@/components/operacao/operacional";

export const Route = createFileRoute("/_app/operacional/")({
  head: () => ({
    meta: [
      { title: "Operacional, Lustro" },
      { name: "description", content: "Operacional no painel da Lustro." },
      { property: "og:title", content: "Operacional, Lustro" },
      { property: "og:description", content: "Operacional no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Operacional />
    </Pagina>
  ),
});
