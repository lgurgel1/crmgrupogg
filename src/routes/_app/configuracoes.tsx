import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Pagina } from "@/components/layout/pagina";
import { SecaoPontuacao } from "@/components/configuracoes/secao-pontuacao";
import { SecaoWebhook } from "@/components/configuracoes/secao-webhook";
import { SecaoOperacao } from "@/components/configuracoes/secao-operacao";

export const Route = createFileRoute("/_app/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações, Lustro" },
      { name: "description", content: "Pontuação, webhook e operação do painel Lustro." },
      { property: "og:title", content: "Configurações, Lustro" },
      { property: "og:description", content: "Pontuação, webhook e operação do painel Lustro." },
    ],
  }),
  loader: async () => {
    const [regras, faixas, eventos] = await Promise.all([
      supabase.from("scoring_regras_lustro").select("*").order("pontos"),
      supabase.from("scoring_faixas_lustro").select("*").order("pontos_min"),
      supabase.from("webhook_eventos_lustro").select("*").order("criado_em", { ascending: false }).limit(20),
    ]);
    return { regras: regras.data ?? [], faixas: faixas.data ?? [], eventos: eventos.data ?? [] };
  },
  component: PaginaConfiguracoes,
});

function PaginaConfiguracoes() {
  const { regras, faixas, eventos } = Route.useLoaderData();
  return (
    <Pagina>
      <div className="max-w-5xl">
        <SecaoPontuacao regrasIniciais={regras} faixasIniciais={faixas} />
        <div className="mt-10">
          <SecaoWebhook eventosIniciais={eventos} />
        </div>
        <div className="mt-10">
          <div className="mb-4 flex items-center gap-4">
            <p className="label-secao shrink-0">Resto das configurações</p>
            <div className="h-px flex-1 bg-line" />
          </div>
          <SecaoOperacao />
        </div>
      </div>
    </Pagina>
  );
}
