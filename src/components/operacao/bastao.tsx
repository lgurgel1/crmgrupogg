import { useMemo, useState } from "react";
import { useSearchParams, useRouter, Link } from "@/lib/navegar";
import { chamarRpc } from "@/lib/crm/rpc";
import { useEmpresas } from "@/lib/empresa";
import { CampoPlano } from "./campo-plano";
import { hoje, dinheiro } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Cabecalho, Escolha, Estado, useSalvar, useTabela } from "./base";

/** Chave da etapa "Fechamento" no funil (a etapa depois da reunião realizada). */
export const CHAVE_FECHAMENTO = "reuniao_realizada";

/** Só aparecem leads na etapa Fechamento que ainda não viraram cliente (e o lead que veio pelo link, se houver). */
export function leadsParaBastao<L extends { id: string; etapa_id: string; organizacao_id: string | null }>(
  leads: L[],
  etapas: { id: string; chave: string }[],
  clientes: { lead_id: string | null }[],
  leadDoLink?: string | null,
  empresaId?: string | null,
) {
  const fechamento = new Set(etapas.filter((e) => e.chave === CHAVE_FECHAMENTO).map((e) => e.id));
  const jaClientes = new Set(clientes.map((c) => c.lead_id).filter(Boolean));
  return leads.filter(
    (l) => !jaClientes.has(l.id) && (!empresaId || l.organizacao_id === empresaId) && (fechamento.has(l.etapa_id) || l.id === leadDoLink),
  );
}

export function Bastao() {
  const params = useSearchParams(),
    router = useRouter();
  const leads = useTabela("leads_lustro"),
    clientes = useTabela("clientes_lustro"),
    etapas = useTabela("etapas_lustro");
  const leadDoLink = params.get("lead");
  const { atual, operacionais } = useEmpresas();
  const [empresaEscolhida, setEmpresaEscolhida] = useState("");
  // Na visão do grupo, a passagem é feita para uma empresa por vez (VoaTech por padrão).
  const empresaId = atual && !atual.consolidadora
    ? atual.id
    : empresaEscolhida || leads.dados.find((l) => l.id === leadDoLink)?.organizacao_id || operacionais.find((e) => e.slug === "voatech")?.id || null;
  const [leadId, setLead] = useState(leadDoLink ?? "");
  const [plano, setPlano] = useState("");
  const [mensal, setMensal] = useState("");
  const [total, setTotal] = useState("");
  const [totalEditado, setTotalEditado] = useState(false);
  const [inicio, setInicio] = useState(hoje);
  const [meses, setMeses] = useState("3");
  const [pago, setPago] = useState("");
  const [dataPagamento, setDataPagamento] = useState(hoje);
  const [responsavel, setResponsavel] = useState("");
  const [briefing, setBriefing] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    clientes.recarregar();
    router.push("/operacional/clientes");
  });
  const elegiveis = useMemo(
    () => leadsParaBastao(leads.dados, etapas.dados, clientes.dados, leadDoLink, empresaId).sort((a, b) => a.nome.localeCompare(b.nome)),
    [leads.dados, etapas.dados, clientes.dados, leadDoLink, empresaId],
  );
  const lead = elegiveis.find((l) => l.id === leadId);
  const totalSugerido = Number(mensal) > 0 && Number(meses) > 0 ? String(Math.round(Number(mensal) * Number(meses) * 100) / 100) : "";
  const totalFinal = totalEditado ? total : totalSugerido;
  const valorPago = Number(pago) || 0;

  return (
    <Estado fontes={[leads, clientes, etapas]}>
      <Cabecalho
        titulo="Passagem de bastão"
        descricao="Escolha um lead que está em Fechamento, registre o contrato e envie para o operacional. O lead vai para Ganho, vira cliente e as mensalidades entram no financeiro."
      />
      <form
        className="max-w-2xl space-y-5 rounded-lg border border-line bg-bg-card p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          await salvar(() =>
            chamarRpc("passagem_de_bastao_v2", {
              p_dados: {
                lead_id: leadId,
                plano: plano.trim(),
                valor_mensal: Number(mensal),
                valor_fechado: Number(totalFinal),
                inicio,
                meses: Number(meses),
                valor_pago: valorPago,
                data_pagamento: valorPago > 0 ? dataPagamento : "",
                responsavel: responsavel.trim(),
                briefing: briefing.trim(),
              },
            }),
          );
        }}
      >
        {atual?.consolidadora ? (
          <Campo rotulo="EMPRESA">
            <Escolha valor={empresaId ?? ""} aoMudar={(id) => { setEmpresaEscolhida(id); setLead(""); }} opcoes={operacionais} />
          </Campo>
        ) : null}
        <Campo rotulo="LEAD EM FECHAMENTO">
          <Escolha valor={leadId} aoMudar={setLead} opcoes={elegiveis} todos={elegiveis.length ? "Selecione o lead" : "Nenhum lead em Fechamento"} />
        </Campo>
        {!elegiveis.length ? (
          <p className="rounded-[6px] border border-line bg-bg-soft px-4 py-3 text-[12px] text-muted">
            Nenhum lead está na etapa Fechamento agora. Mova o lead para Fechamento no{" "}
            <Link href="/crm" className="text-red hover:underline">CRM</Link> depois da reunião e ele aparece aqui.
          </p>
        ) : lead ? (
          <p className="rounded-[6px] border border-line bg-bg-soft px-4 py-3 text-[12px] text-muted">
            {lead.empresa ? <>{lead.empresa} · </> : null}
            {lead.telefone ?? "sem telefone"}
            {lead.instagram ? <> · {lead.instagram}</> : null}
            {lead.categoria ? <> · Categoria {lead.categoria}</> : null}
          </p>
        ) : null}

        <CampoPlano valor={plano} aoMudar={setPlano} obrigatorio />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="VALOR MENSAL (R$)">
            <Entrada type="number" inputMode="decimal" min="0.01" step="0.01" required value={mensal} onChange={(e) => setMensal(e.target.value)} />
          </Campo>
          <Campo rotulo="DURAÇÃO (MESES)">
            <div className="flex gap-2">
              <Entrada type="number" min="1" max="120" required value={meses} onChange={(e) => setMeses(e.target.value)} className="w-20" />
              {["1", "3", "6", "12"].map((m) => (
                <Botao key={m} type="button" tamanho="sm" variante={meses === m ? "primario" : "secundario"} className="h-9" onClick={() => setMeses(m)}>
                  {m}
                </Botao>
              ))}
            </div>
          </Campo>
          <Campo rotulo="VALOR TOTAL FECHADO (R$)" dica={totalEditado ? undefined : "Calculado: mensal × meses. Pode alterar."}>
            <Entrada type="number" inputMode="decimal" min="0.01" step="0.01" required value={totalFinal} onChange={(e) => { setTotalEditado(true); setTotal(e.target.value); }} />
          </Campo>
          <Campo rotulo="INÍCIO DO CONTRATO">
            <Entrada type="date" required value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </Campo>
          <Campo rotulo="VALOR JÁ PAGO (R$)" dica="Deixe vazio se ainda não pagou.">
            <Entrada type="number" inputMode="decimal" min="0" step="0.01" value={pago} onChange={(e) => setPago(e.target.value)} placeholder="0,00" />
          </Campo>
          <Campo rotulo="DATA DO PAGAMENTO">
            <Entrada type="date" required={valorPago > 0} disabled={valorPago <= 0} value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} />
          </Campo>
        </div>
        <Campo rotulo="RESPONSÁVEL OPERACIONAL (OPCIONAL)">
          <Entrada value={responsavel} onChange={(e) => setResponsavel(e.target.value)} />
        </Campo>
        <Campo rotulo="BRIEFING (OPCIONAL)">
          <AreaTexto rows={5} value={briefing} onChange={(e) => setBriefing(e.target.value)} placeholder="O que foi vendido, combinados da call, dores do cliente..." />
        </Campo>
        <p className="text-sm text-muted">
          Serão geradas {meses || 0} mensalidades de {dinheiro(Number(mensal) || 0)}, totalizando {dinheiro((Number(mensal) || 0) * (Number(meses) || 0))}.
          {valorPago > 0 ? ` As mensalidades cobertas pelos ${dinheiro(valorPago)} já pagos entram como pagas.` : ""}
        </p>
        <Botao type="submit" variante="primario" disabled={salvando || !lead || !plano.trim()}>
          {salvando ? "Registrando contrato..." : "Confirmar fechamento e passagem"}
        </Botao>
      </form>
    </Estado>
  );
}
