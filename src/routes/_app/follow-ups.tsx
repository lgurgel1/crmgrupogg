import { createFileRoute } from "@tanstack/react-router";
import { FollowUps } from "@/components/crm/follow-ups";
import { useEmpresaId } from "@/lib/empresa";

export const Route = createFileRoute("/_app/follow-ups")({
  head: () => ({
    meta: [
      { title: "Follow ups, Grupo GG" },
      { name: "description", content: "Fila de cadência com ações atrasadas, de hoje e próximas." },
      { property: "og:title", content: "Follow ups, Grupo GG" },
      { property: "og:description", content: "Execute os próximos contatos da cadência comercial." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaginaFollowUps,
});

function PaginaFollowUps() {
  const { empresas } = Route.useRouteContext();
  const empresaId = useEmpresaId();
  const empresa = empresas.find((item) => item.id === empresaId);
  if (!empresa) return <p className="px-6 py-6 text-[13px] text-muted">Carregando a empresa...</p>;
  return <FollowUps key={empresa.id} empresa={empresa} empresas={empresas} />;
}
