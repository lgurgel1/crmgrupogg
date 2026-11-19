import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Bastao } from "@/components/operacao/bastao";

export const Route = createFileRoute("/_app/propostas/bastao")({
  head: () => ({
    meta: [
      { title: "Passagem de bastão, Lustro" },
      { name: "description", content: "Passagem de bastão no painel da Lustro." },
      { property: "og:title", content: "Passagem de bastão, Lustro" },
      { property: "og:description", content: "Passagem de bastão no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Bastao />
    </Pagina>
  ),
});
