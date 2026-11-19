import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Operacional } from "@/components/operacao/operacional";

export const Route = createFileRoute("/_app/operacional/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes, Lustro" },
      { name: "description", content: "Clientes no painel da Lustro." },
      { property: "og:title", content: "Clientes, Lustro" },
      { property: "og:description", content: "Clientes no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <Operacional somenteClientes />
    </Pagina>
  ),
});
