import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Despesas } from "@/components/financeiro/despesas";

export const Route = createFileRoute("/_app/financeiro/despesas")({
  head: () => ({
    meta: [
      { title: "Despesas, Grupo GG" },
      { name: "description", content: "Despesas do Grupo GG por empresa." },
      { property: "og:title", content: "Despesas, Grupo GG" },
      { property: "og:description", content: "Despesas do Grupo GG por empresa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Pagina>
      <Despesas />
    </Pagina>
  ),
});
