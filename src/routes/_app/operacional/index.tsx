import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Operacional } from "@/components/operacao/operacional";

export const Route = createFileRoute("/_app/operacional/")({
  head: () => ({
    meta: [
      { title: "Operacional, Grupo GG" },
      { name: "description", content: "Operacional no Grupo GG." },
      { property: "og:title", content: "Operacional, Grupo GG" },
      { property: "og:description", content: "Operacional no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Operacional />
    </Pagina>
  ),
});
