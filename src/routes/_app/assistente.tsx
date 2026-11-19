import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout/pagina";
import { EmBreve } from "@/components/ui/em-breve";

export const Route = createFileRoute("/_app/assistente")({
  head: () => ({
    meta: [
      { title: "Assistente IA, Lustro" },
      { name: "description", content: "Assistente IA no painel da Lustro." },
      { property: "og:title", content: "Assistente IA, Lustro" },
      { property: "og:description", content: "Assistente IA no painel da Lustro." },
    ],
  }),
  component: () => (
    <Pagina>
      <EmBreve titulo="Assistente IA" frase="Vai responder perguntas sobre leads, reuniões, vendas e caixa usando os dados que já estão neste painel. Nenhuma chamada de IA acontece nesta versão." />
    </Pagina>
  ),
});
