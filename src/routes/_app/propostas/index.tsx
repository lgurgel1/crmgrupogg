import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Propostas } from "@/components/operacao/propostas";

export const Route = createFileRoute("/_app/propostas/")({
  head: () => ({
    meta: [
      { title: "Propostas, Grupo GG" },
      { name: "description", content: "Propostas no Grupo GG." },
      { property: "og:title", content: "Propostas, Grupo GG" },
      { property: "og:description", content: "Propostas no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Propostas />
    </Pagina>
  ),
});
