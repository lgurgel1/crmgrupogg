import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Marketing } from "@/components/operacao/marketing";

export const Route = createFileRoute("/_app/marketing")({
  head: () => ({
    meta: [
      { title: "Marketing, Lustro" },
      { name: "description", content: "Marketing no painel da Lustro." },
      { property: "og:title", content: "Marketing, Lustro" },
      { property: "og:description", content: "Marketing no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Marketing />
    </Pagina>
  ),
});
