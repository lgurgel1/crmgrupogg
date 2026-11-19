import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { TelaFunil } from "@/components/crm/tela-funil";
import { Vazio } from "@/components/ui/vazio";
import type { BaseFunil } from "@/lib/crm/tipos";

async function carregarBase(): Promise<BaseFunil | null> {
  const [funis, etapas, closers, faixas, etiquetas, regras] = await Promise.all([
    supabase.from("funis_lustro").select("*").eq("ativo", true).order("nome"),
    supabase.from("etapas_lustro").select("*").order("ordem"),
    supabase.from("closers_lustro").select("*").order("nome"),
    supabase.from("scoring_faixas_lustro").select("*").order("pontos_min"),
    supabase.from("etiquetas_lustro").select("*").order("nome"),
    supabase.from("scoring_regras_lustro").select("*").eq("ativo", true),
  ]);
  if (!funis.data || funis.data.length === 0) return null;
  return {
    funis: funis.data,
    etapas: etapas.data ?? [],
    closers: closers.data ?? [],
    faixas: faixas.data ?? [],
    etiquetas: etiquetas.data ?? [],
    regras: regras.data ?? [],
  };
}

export const Route = createFileRoute("/_app/crm")({
  head: () => ({
    meta: [
      { title: "CRM, Lustro" },
      { name: "description", content: "Funil comercial da Lustro em kanban." },
      { property: "og:title", content: "CRM, Lustro" },
      { property: "og:description", content: "Funil comercial da Lustro em kanban." },
    ],
  }),
  loader: () => carregarBase(),
  pendingComponent: () => <p className="px-6 py-6 text-[13px] text-muted">carregando o funil</p>,
  component: PaginaCrm,
});

function PaginaCrm() {
  const base = Route.useLoaderData();
  if (!base) {
    return (
      <div className="px-6 py-6">
        <div className="mx-auto max-w-3xl pt-10">
          <Vazio
            titulo="Nenhum funil ativo"
            frase="O funil padrão vem no schema como Funil Respondi. Confira em funis_lustro se o registro existe e está ativo."
          />
        </div>
      </div>
    );
  }
  return <TelaFunil base={base} />;
}
