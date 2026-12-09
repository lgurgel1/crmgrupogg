import { createFileRoute } from "@tanstack/react-router";
import { AnaliseFollowUp } from "@/components/operacao/analise-follow-up";
import { Pagina } from "@/components/layout/pagina";
import { useEmpresaId } from "@/lib/empresa";

export const Route = createFileRoute("/_app/analise-follow-up")({
  head: () => ({
    meta: [
      { title: "Análise de follow up, Grupo GG" },
      { name: "description", content: "Velocidade de atendimento, respostas da cadência e conversão em reuniões e vendas." },
      { property: "og:title", content: "Análise de follow up, Grupo GG" },
      { property: "og:description", content: "Analise o follow up comercial por período, empresa, anúncio, segmento e origem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaginaAnaliseFollowUp,
});

function PaginaAnaliseFollowUp() {
  const { empresas } = Route.useRouteContext();
  const empresaId = useEmpresaId();
  const empresa = empresas.find((item) => item.id === empresaId);
  if (!empresa) return <p className="px-6 py-6 text-[13px] text-muted">Carregando a empresa...</p>;
  return (
    <Pagina>
      <AnaliseFollowUp empresa={empresa} empresas={empresas} />
    </Pagina>
  );
}
