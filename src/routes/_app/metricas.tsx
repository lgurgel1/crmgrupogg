import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Metricas } from "@/components/operacao/metricas";

export const Route = createFileRoute("/_app/metricas")({
  head: () => ({
    meta: [
      { title: "Métricas, Lustro" },
      { name: "description", content: "Métricas no painel da Lustro." },
      { property: "og:title", content: "Métricas, Lustro" },
      { property: "og:description", content: "Métricas no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Metricas />
    </Pagina>
  ),
});
