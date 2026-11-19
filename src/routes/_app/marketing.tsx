import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Marketing } from "@/components/operacao/marketing";

export const Route = createFileRoute("/_app/marketing")({
  head: () => ({
    meta: [
      { title: "Marketing, Grupo GG" },
      { name: "description", content: "Marketing no Grupo GG." },
      { property: "og:title", content: "Marketing, Grupo GG" },
      { property: "og:description", content: "Marketing no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Marketing />
    </Pagina>
  ),
});
