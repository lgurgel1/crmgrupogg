import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metricas } from "@/components/operacao/metricas";

export const Route = createFileRoute("/_app/metricas")({
  head: () => ({
    meta: [
      { title: "Métricas, Grupo GG" },
      { name: "description", content: "Métricas no Grupo GG." },
      { property: "og:title", content: "Métricas, Grupo GG" },
      { property: "og:description", content: "Métricas no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metricas />
    </Pagina>
  ),
});
