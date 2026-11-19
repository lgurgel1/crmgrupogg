import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metas } from "@/components/operacao/metas";

export const Route = createFileRoute("/_app/metas/financeiro")({
  head: () => ({
    meta: [
      { title: "Metas financeiras, Grupo GG" },
      { name: "description", content: "Metas financeiras no Grupo GG." },
      { property: "og:title", content: "Metas financeiras, Grupo GG" },
      { property: "og:description", content: "Metas financeiras no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metas area="financeiro" />
    </Pagina>
  ),
});
