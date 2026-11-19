import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Propostas } from "@/components/operacao/propostas";

export const Route = createFileRoute("/_app/propostas/")({
  head: () => ({
    meta: [
      { title: "Propostas, Lustro" },
      { name: "description", content: "Propostas no painel da Lustro." },
      { property: "og:title", content: "Propostas, Lustro" },
      { property: "og:description", content: "Propostas no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Propostas />
    </Pagina>
  ),
});
