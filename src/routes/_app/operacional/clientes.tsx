import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { Operacional } from "@/components/operacao/operacional";

export const Route = createFileRoute("/_app/operacional/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes, Grupo GG" },
      { name: "description", content: "Clientes da Lustro e VoaTech, contatos, contratos e pagamentos registrados." },
      { property: "og:title", content: "Clientes, Grupo GG" },
      { property: "og:description", content: "Clientes da Lustro e VoaTech, contatos, contratos e pagamentos registrados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Pagina>
      <Operacional somenteClientes />
    </Pagina>
  ),
});
