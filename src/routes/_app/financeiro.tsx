import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Financeiro } from "@/components/operacao/financeiro";

export const Route = createFileRoute("/_app/financeiro")({
  head: () => ({
    meta: [
      { title: "Financeiro, Lustro" },
      { name: "description", content: "Financeiro no painel da Lustro." },
      { property: "og:title", content: "Financeiro, Lustro" },
      { property: "og:description", content: "Financeiro no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Financeiro />
    </Pagina>
  ),
});
