import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Bastao } from "@/components/operacao/bastao";

export const Route = createFileRoute("/_app/propostas/bastao")({
  head: () => ({
    meta: [
      { title: "Passagem de bastão, Grupo GG" },
      { name: "description", content: "Passagem de bastão no Grupo GG." },
      { property: "og:title", content: "Passagem de bastão, Grupo GG" },
      { property: "og:description", content: "Passagem de bastão no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Bastao />
    </Pagina>
  ),
});
