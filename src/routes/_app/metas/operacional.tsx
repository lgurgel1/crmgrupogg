import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metas } from "@/components/operacao/metas";

export const Route = createFileRoute("/_app/metas/operacional")({
  head: () => ({
    meta: [
      { title: "Metas operacionais, Lustro" },
      { name: "description", content: "Metas operacionais no painel da Lustro." },
      { property: "og:title", content: "Metas operacionais, Lustro" },
      { property: "og:description", content: "Metas operacionais no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metas area="operacional" />
    </Pagina>
  ),
});
