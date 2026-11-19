import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metas } from "@/components/operacao/metas";

export const Route = createFileRoute("/_app/metas/comercial")({
  head: () => ({
    meta: [
      { title: "Metas comerciais, Lustro" },
      { name: "description", content: "Metas comerciais no painel da Lustro." },
      { property: "og:title", content: "Metas comerciais, Lustro" },
      { property: "og:description", content: "Metas comerciais no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metas area="comercial" />
    </Pagina>
  ),
});
