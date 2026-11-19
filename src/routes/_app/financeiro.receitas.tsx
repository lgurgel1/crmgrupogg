import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Receitas } from "@/components/financeiro/receitas";

export const Route = createFileRoute("/_app/financeiro/receitas")({
  head: () => ({
    meta: [
      { title: "Receitas, Grupo GG" },
      { name: "description", content: "Receitas do Grupo GG por empresa." },
      { property: "og:title", content: "Receitas, Grupo GG" },
      { property: "og:description", content: "Receitas do Grupo GG por empresa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Pagina>
      <Receitas />
    </Pagina>
  ),
});
