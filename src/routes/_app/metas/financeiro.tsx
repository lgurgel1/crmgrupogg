import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metas } from "@/components/operacao/metas";

export const Route = createFileRoute("/_app/metas/financeiro")({
  head: () => ({
    meta: [
      { title: "Metas financeiras, Lustro" },
      { name: "description", content: "Metas financeiras no painel da Lustro." },
      { property: "og:title", content: "Metas financeiras, Lustro" },
      { property: "og:description", content: "Metas financeiras no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metas area="financeiro" />
    </Pagina>
  ),
});
