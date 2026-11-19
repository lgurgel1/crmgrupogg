import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Materiais } from "@/components/operacao/materiais";

export const Route = createFileRoute("/_app/propostas/apresentacao")({
  head: () => ({
    meta: [
      { title: "Apresentação, Grupo GG" },
      { name: "description", content: "Apresentação no Grupo GG." },
      { property: "og:title", content: "Apresentação, Grupo GG" },
      { property: "og:description", content: "Apresentação no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Materiais />
    </Pagina>
  ),
});
