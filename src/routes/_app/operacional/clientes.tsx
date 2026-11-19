import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Operacional } from "@/components/operacao/operacional";

export const Route = createFileRoute("/_app/operacional/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes, Grupo GG" },
      { name: "description", content: "Clientes no Grupo GG." },
      { property: "og:title", content: "Clientes, Grupo GG" },
      { property: "og:description", content: "Clientes no Grupo GG." },
    ],
  }),
  component: () => (
    <Pagina>
      <Operacional somenteClientes />
    </Pagina>
  ),
});
