import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metas } from "@/components/operacao/metas";

export const Route = createFileRoute("/_app/metas/operacional")({
  head: () => ({
    meta: [
      { title: "Metas operacionais, Grupo GG" },
      { name: "description", content: "Metas operacionais no Grupo GG." },
      { property: "og:title", content: "Metas operacionais, Grupo GG" },
      { property: "og:description", content: "Metas operacionais no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metas area="operacional" />
    </Pagina>
  ),
});
