
import { useState } from "react";
import { useSearchParams, useRouter } from "@/lib/navegar";
import { supabaseBrowser } from "@/lib/supabase/client";
import { hoje, dinheiro } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Cabecalho, Escolha, Estado, useSalvar, useTabela } from "./base";
export function Bastao() {
  const params = useSearchParams(),
    router = useRouter();
  const leads = useTabela("leads_lustro"),
    clientes = useTabela("clientes_lustro");
  const [leadId, setLead] = useState(params.get("lead") ?? "");
  const [plano, setPlano] = useState("");
  const [mensal, setMensal] = useState("");
  const [total, setTotal] = useState("");
  const [inicio, setInicio] = useState(hoje);
  const [meses, setMeses] = useState("12");
  const [responsavel, setResponsavel] = useState("");
  const [briefing, setBriefing] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    clientes.recarregar();
    router.push("/operacional/clientes");
  });
  const elegiveis = leads.dados.filter(
    (l) => !clientes.dados.some((c) => c.lead_id === l.id),
  );
  return (
    <Estado fontes={[leads, clientes]}>
      <Cabecalho
        titulo="Passagem de bastão"
        descricao="Feche o contrato, envie o briefing ao operacional e gere as mensalidades em uma única operação."
      />
      <form
        className="max-w-2xl space-y-5 rounded-lg border border-line bg-bg-card p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          await salvar(() =>
            supabaseBrowser().rpc("passagem_de_bastao_lustro", {
              p_lead_id: leadId,
              p_plano: plano.trim(),
              p_valor_mensal: Number(mensal),
              p_valor_fechado: Number(total),
              p_inicio: inicio,
              p_meses: Number(meses),
              p_responsavel: responsavel.trim(),
              p_briefing: briefing.trim(),
            }),
          );
        }}
      >
        <Campo rotulo="LEAD">
          <Escolha
            valor={leadId}
            aoMudar={setLead}
            opcoes={elegiveis}
            todos="Selecione o lead"
          />
        </Campo>
        <Campo rotulo="PLANO">
          <Entrada
            required
            value={plano}
            onChange={(e) => setPlano(e.target.value)}
          />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="VALOR MENSAL (R$)">
            <Entrada
              type="number"
              min="0.01"
              step="0.01"
              required
              value={mensal}
              onChange={(e) => setMensal(e.target.value)}
            />
          </Campo>
          <Campo rotulo="VALOR TOTAL FECHADO (R$)">
            <Entrada
              type="number"
              min="0.01"
              step="0.01"
              required
              value={total}
              onChange={(e) => setTotal(e.target.value)}
            />
          </Campo>
          <Campo rotulo="INÍCIO">
            <Entrada
              type="date"
              required
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
            />
          </Campo>
          <Campo rotulo="DURAÇÃO EM MESES">
            <Entrada
              type="number"
              min="1"
              max="120"
              required
              value={meses}
              onChange={(e) => setMeses(e.target.value)}
            />
          </Campo>
        </div>
        <Campo rotulo="RESPONSÁVEL OPERACIONAL">
          <Entrada
            required
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
          />
        </Campo>
        <Campo rotulo="BRIEFING">
          <AreaTexto
            required
            rows={6}
            value={briefing}
            onChange={(e) => setBriefing(e.target.value)}
          />
        </Campo>
        <p className="text-sm text-muted">
          Serão geradas {meses || 0} mensalidades, totalizando{" "}
          {dinheiro(Number(mensal) * Number(meses))}. O valor total fechado fica
          registrado na venda.
        </p>
        <Botao
          type="submit"
          variante="primario"
          disabled={salvando || !elegiveis.some((l) => l.id === leadId)}
        >
          {salvando
            ? "Registrando contrato..."
            : "Confirmar fechamento e passagem"}
        </Botao>
      </form>
    </Estado>
  );
}
