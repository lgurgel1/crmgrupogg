import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { MetasComerciais } from "@/components/operacao/metas-comerciais";

export const Route = createFileRoute("/_app/metas/comercial")({
  head: () => ({
    meta: [
      { title: "Metas comerciais, Grupo GG" },
      { name: "description", content: "Metas comerciais no Grupo GG." },
      { property: "og:title", content: "Metas comerciais, Grupo GG" },
      { property: "og:description", content: "Metas comerciais no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <MetasComerciais />
    </Pagina>
  ),
});
