import { createFileRoute } from "@tanstack/react-router";
import { ModoLigacao } from "@/components/ligacao/modo-ligacao";

export const Route = createFileRoute("/_app/ligacao/$leadId")({
  validateSearch: (search: Record<string, unknown>): { origem?: string; roteiro?: string } => ({
    ...(typeof search["origem"] === "string" && search["origem"] ? { origem: search["origem"] } : {}),
    ...(typeof search["roteiro"] === "string" && search["roteiro"] ? { roteiro: search["roteiro"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Modo ligação, Grupo GG" },
      { name: "description", content: "Roteiro da ligação com o lead, etapa por etapa, e registro da qualificação." },
      { property: "og:title", content: "Modo ligação, Grupo GG" },
      { property: "og:description", content: "Playbook na hora da ligação, com qualificação BANT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaginaLigacao,
});

function PaginaLigacao() {
  const { empresas } = Route.useRouteContext();
  const { leadId } = Route.useParams();
  const { origem, roteiro } = Route.useSearch();
  return <ModoLigacao key={leadId} leadId={leadId} origem={origem} roteiro={roteiro} empresas={empresas} />;
}
