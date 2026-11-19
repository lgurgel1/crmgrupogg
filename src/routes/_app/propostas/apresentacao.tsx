import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Materiais } from "@/components/operacao/materiais";

export const Route = createFileRoute("/_app/propostas/apresentacao")({
  head: () => ({
    meta: [
      { title: "Apresentação, Lustro" },
      { name: "description", content: "Apresentação no painel da Lustro." },
      { property: "og:title", content: "Apresentação, Lustro" },
      { property: "og:description", content: "Apresentação no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Materiais />
    </Pagina>
  ),
});
