import { createFileRoute } from "@tanstack/react-router";
import { TelaPlaybook } from "@/components/playbook/tela-playbook";
import { useEmpresaId } from "@/lib/empresa";
import { SLUG_INICIAL } from "@/lib/playbook";

export const Route = createFileRoute("/_app/playbook/")({
  head: () => ({
    meta: [
      { title: "Playbook, Grupo GG" },
      { name: "description", content: "Scripts, guias e estratégias comerciais por etapa do funil." },
      { property: "og:title", content: "Playbook, Grupo GG" },
      { property: "og:description", content: "O script certo na hora certa para o time comercial." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaginaPlaybook,
});

function PaginaPlaybook() {
  const { empresas } = Route.useRouteContext();
  const empresaId = useEmpresaId();
  const empresa = empresas.find((item) => item.id === empresaId);
  if (!empresa) return <p className="px-6 py-6 text-[13px] text-muted">Carregando a empresa...</p>;
  return <TelaPlaybook key={empresa.id} empresa={empresa} empresas={empresas} slug={SLUG_INICIAL} />;
}
