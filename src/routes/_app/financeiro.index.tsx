import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Financeiro } from "@/components/operacao/financeiro";

export const Route = createFileRoute("/_app/financeiro/")({
  head: () => ({
    meta: [
      { title: "Resultado financeiro, Grupo GG" },
      { name: "description", content: "Financeiro no Grupo GG." },
      { property: "og:title", content: "Financeiro, Grupo GG" },
      { property: "og:description", content: "Financeiro no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Financeiro />
    </Pagina>
  ),
});
