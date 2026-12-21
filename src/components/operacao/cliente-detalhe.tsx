import { useState } from "react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro } from "@/lib/operacao";
import { fimDoContrato } from "@/lib/cliente-schema";
import type { Tables } from "@/types/database";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Escolha, erroMensagem } from "./base";
import { CampoPlano } from "./campo-plano";

type Cliente = Tables<"clientes_lustro">;
const STATUS = [
  { id: "onboarding", nome: "Onboarding" },
  { id: "ativo", nome: "Ativo" },
  { id: "pausado", nome: "Pausado" },
  { id: "encerrado", nome: "Encerrado" },
];

type Form = {
  status: string; responsavel: string; nome: string; empresa: string; telefone: string; email: string; cnpj: string;
  cidade: string; instagram: string; faturamento_mensal: string; plano: string; valor_mensal: string; valor_pago: string;
  data_pagamento: string; inicio_contrato: string; duracao_contrato_meses: string; nps: string; briefing: string;
};

const txt = (v: string | number | null | undefined) => (v == null ? "" : String(v));
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

export function formDoCliente(c: Cliente): Form {
  return {
    status: c.status, responsavel: txt(c.responsavel), nome: c.nome, empresa: txt(c.empresa), telefone: txt(c.telefone),
    email: txt(c.email), cnpj: txt(c.cnpj), cidade: txt(c.cidade), instagram: txt(c.instagram),
    faturamento_mensal: txt(c.faturamento_mensal), plano: txt(c.plano), valor_mensal: txt(c.valor_mensal),
    valor_pago: txt(c.valor_pago), data_pagamento: txt(c.data_pagamento), inicio_contrato: txt(c.inicio_contrato),
    duracao_contrato_meses: txt(c.duracao_contrato_meses), nps: txt(c.nps), briefing: txt(c.briefing),
  };
}

/** Valida e monta o update do cliente. Devolve a mensagem de erro, se houver. */
export function montarAtualizacao(f: Form): { erro: string } | { dados: Partial<Cliente> } {
  if (!f.nome.trim()) return { erro: "Informe o nome do cliente." };
  const numeros = { faturamento_mensal: num(f.faturamento_mensal), valor_mensal: num(f.valor_mensal), valor_pago: num(f.valor_pago), nps: num(f.nps) };
  for (const [k, v] of Object.entries(numeros)) if (v != null && (!Number.isFinite(v) || v < 0)) return { erro: `Valor inválido em ${k.replace("_", " ")}.` };
  if (numeros.nps != null && numeros.nps > 10) return { erro: "O NPS vai de 0 a 10." };
  if ((numeros.valor_pago ?? 0) > 0 && !f.data_pagamento) return { erro: "Informe a data do pagamento." };
  const meses = f.duracao_contrato_meses.trim() === "" ? null : Number(f.duracao_contrato_meses);
  if (meses != null && (!Number.isInteger(meses) || meses < 1 || meses > 120)) return { erro: "A duração vai de 1 a 120 meses." };
  const tel = f.telefone.replace(/\D/g, "");
  if (tel && (tel.length < 10 || tel.length > 13)) return { erro: "Informe um telefone válido, com DDD." };
  const vazio = (s: string) => (s.trim() === "" ? null : s.trim());
  return {
    dados: {
      status: f.status, responsavel: vazio(f.responsavel), nome: f.nome.trim(), empresa: vazio(f.empresa), telefone: vazio(f.telefone),
      email: vazio(f.email), cnpj: vazio(f.cnpj), cidade: vazio(f.cidade), instagram: vazio(f.instagram), plano: vazio(f.plano),
      ...numeros, data_pagamento: f.data_pagamento || null, inicio_contrato: f.inicio_contrato || null, duracao_contrato_meses: meses,
      fim_contrato: f.inicio_contrato && meses ? fimDoContrato(f.inicio_contrato, meses) : null, briefing: vazio(f.briefing),
    },
  };
}

export function ClienteDetalhe({
  cliente, empresaNome, financeiro, tarefas, aoSalvar,
}: {
  cliente: Cliente;
  empresaNome: string;
  financeiro: Tables<"financeiro_lustro">[];
  tarefas: { id: string; titulo: string; status: string }[];
  aoSalvar: () => void;
}) {
  const [f, setF] = useState<Form>(() => formDoCliente(cliente));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const mudar = (k: keyof Form, v: string) => setF((x) => ({ ...x, [k]: v }));
  const meses = Number(f.duracao_contrato_meses);
  const fim = f.inicio_contrato && meses ? fimDoContrato(f.inicio_contrato, meses) : null;
  const mensalidades = financeiro.filter((m) => m.cliente_id === cliente.id && !m.cancelado && m.tipo === "receita");
  const pagas = mensalidades.filter((m) => m.pago_em);
  const campo = (k: keyof Form, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Campo rotulo={rotulo}>
      <Entrada aria-label={rotulo} value={f[k]} onChange={(e) => mudar(k, e.target.value)} {...extra} />
    </Campo>
  );

  async function salvar() {
    const r = montarAtualizacao(f);
    if ("erro" in r) { setErro(r.erro); return; }
    setErro(""); setSalvando(true);
    try {
      const { error } = await supabaseBrowser().from("clientes_lustro").update(r.dados).eq("id", cliente.id);
      if (error) throw error;
      toast.success("Cliente atualizado.");
      aoSalvar();
    } catch (e) {
      setErro(erroMensagem(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void salvar(); }}>
      <fieldset disabled={salvando} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="STATUS"><Escolha valor={f.status} aoMudar={(v) => mudar("status", v)} opcoes={STATUS} /></Campo>
          {campo("responsavel", "RESPONSÁVEL")}
        </div>

        <h3 className="border-b border-line pb-2 text-sm font-semibold">Contato · {empresaNome}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {campo("nome", "NOME DO CLIENTE / CONTATO", { required: true })}
          {campo("empresa", "NOME DA EMPRESA")}
          {campo("telefone", "TELEFONE", { type: "tel" })}
          {campo("email", "E-MAIL", { type: "email" })}
          {campo("instagram", "INSTAGRAM")}
          {campo("cidade", "CIDADE")}
          {campo("cnpj", "CNPJ")}
          {campo("faturamento_mensal", "FATURAMENTO MENSAL DA EMPRESA (R$)", { type: "number", min: "0", step: "0.01", inputMode: "decimal" })}
        </div>

        <h3 className="border-b border-line pb-2 text-sm font-semibold">Contrato e pagamento</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><CampoPlano valor={f.plano} aoMudar={(v) => mudar("plano", v)} /></div>
          {campo("valor_mensal", "VALOR MENSAL (R$)", { type: "number", min: "0", step: "0.01", inputMode: "decimal" })}
          {campo("valor_pago", "VALOR JÁ PAGO (R$)", { type: "number", min: "0", step: "0.01", inputMode: "decimal", placeholder: "0,00" })}
          {campo("data_pagamento", "DATA DO PAGAMENTO", { type: "date" })}
          {campo("inicio_contrato", "INÍCIO DO CONTRATO", { type: "date" })}
          <Campo rotulo="DURAÇÃO (MESES)" dica={fim ? `Termina em ${dataBr(fim)}` : "Informe o início e a duração."}>
            <div className="flex gap-2">
              <Entrada aria-label="DURAÇÃO (MESES)" className="w-20" type="number" min="1" max="120" value={f.duracao_contrato_meses} onChange={(e) => mudar("duracao_contrato_meses", e.target.value)} />
              {["1", "3", "6", "12"].map((m) => (
                <Botao key={m} type="button" tamanho="sm" className="h-9" variante={f.duracao_contrato_meses === m ? "primario" : "secundario"} onClick={() => mudar("duracao_contrato_meses", m)}>{m}</Botao>
              ))}
            </div>
          </Campo>
        </div>
        {mensalidades.length ? (
          <p className="rounded-[6px] border border-line bg-bg-soft px-4 py-3 text-[12px] text-muted">
            No financeiro: {mensalidades.length} mensalidade{mensalidades.length > 1 ? "s" : ""} lançada{mensalidades.length > 1 ? "s" : ""} ({dinheiro(mensalidades.reduce((s, m) => s + Number(m.valor), 0))}), {pagas.length} marcada{pagas.length === 1 ? "" : "s"} como paga{pagas.length === 1 ? "" : "s"} ({dinheiro(pagas.reduce((s, m) => s + Number(m.valor), 0))}). Para dar baixa em cada mensalidade, use Financeiro → Receitas.
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          {campo("nps", "NPS (0 A 10)", { type: "number", min: "0", max: "10", step: "1" })}
        </div>
        <Campo rotulo="BRIEFING">
          <AreaTexto aria-label="BRIEFING" rows={5} value={f.briefing} onChange={(e) => mudar("briefing", e.target.value)} placeholder="O que foi vendido, combinados, dores e objetivos do cliente..." />
        </Campo>
      </fieldset>
      {erro ? <p role="alert" className="text-sm text-red">{erro}</p> : null}
      <div className="flex justify-end">
        <Botao type="submit" variante="primario" disabled={salvando}>{salvando ? "Salvando..." : "Salvar alterações"}</Botao>
      </div>

      <div>
        <h3 className="label-secao mb-2">Entregas do cliente</h3>
        {tarefas.length ? tarefas.map((t) => (
          <div key={t.id} className="flex justify-between border-b border-line py-2 text-sm">
            <span>{t.titulo}</span>
            <span className="text-muted">{{ a_fazer: "A fazer", fazendo: "Fazendo", revisao: "Revisão", concluida: "Concluída" }[t.status] ?? t.status}</span>
          </div>
        )) : <p className="text-sm text-muted">Nenhuma tarefa cadastrada para este cliente. Crie em Operacional → Nova tarefa.</p>}
      </div>
    </form>
  );
}
