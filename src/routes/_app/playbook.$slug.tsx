import { createFileRoute } from "@tanstack/react-router";
import { TelaPlaybook } from "@/components/playbook/tela-playbook";
import { useEmpresaId } from "@/lib/empresa";

export const Route = createFileRoute("/_app/playbook/$slug")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  head: () => ({
    meta: [
      { title: "Playbook, Grupo GG" },
      { name: "description", content: "Documento do Playbook comercial do Grupo GG." },
      { property: "og:title", content: "Playbook, Grupo GG" },
      { property: "og:description", content: "Scripts e guias comerciais por etapa do funil." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaginaDocumento,
});

function PaginaDocumento() {
  const { empresas } = Route.useRouteContext();
  const { slug } = Route.useParams();
  const { q } = Route.useSearch();
  const empresaId = useEmpresaId();
  const empresa = empresas.find((item) => item.id === empresaId);
  if (!empresa) return <p className="px-6 py-6 text-[13px] text-muted">Carregando a empresa...</p>;
  return <TelaPlaybook key={empresa.id} empresa={empresa} empresas={empresas} slug={slug} q={q} />;
}
