import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { Escolha, useTabela } from "./base";
import { definirEmpresa, useEmpresas } from "@/lib/empresa";
import { hoje } from "@/lib/operacao";
import { clienteSchema, type NovoCliente } from "@/lib/cliente-schema";
import { cadastrarCliente } from "@/lib/clientes.functions";

export function NovoClienteBotao({ aoSalvar }: { aoSalvar: () => void }) {
  const { operacionais, atual } = useEmpresas();
  const [aberto, setAberto] = useState(false);
  return <>
    <Botao variante="primario" onClick={() => setAberto(true)}><Plus /> Novo cliente</Botao>
    <Dialogo aberto={aberto} aoFechar={() => setAberto(false)} titulo="Novo cliente" largura={720}>
      {aberto && <FormularioCliente empresas={operacionais} empresaInicial={atual && !atual.consolidadora ? atual.id : operacionais.find(e => e.slug === "voatech")?.id ?? ""} aoSalvar={id => { if (atual && !atual.consolidadora && atual.id !== id) definirEmpresa(id); aoSalvar(); setAberto(false); }} />}
    </Dialogo>
  </>;
}

function FormularioCliente({ empresas, empresaInicial, aoSalvar }: { empresas: { id: string; nome: string }[]; empresaInicial: string; aoSalvar: (empresaId: string) => void }) {
  const leads = useTabela("leads_lustro"), clientes = useTabela("clientes_lustro");
  const criar = useServerFn(cadastrarCliente);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [form, setForm] = useState<NovoCliente>({ organizacao_id: empresaInicial, lead_id: "", nome: "", empresa: "", telefone: "", email: "", cnpj: "", instagram: "", cidade: "", plano: "", responsavel: "", briefing: "", faturamento_mensal: null, valor_mensal: null, valor_pago: 0, data_pagamento: "", inicio_contrato: hoje(), duracao_contrato_meses: 12 });
  function mudar<K extends keyof NovoCliente>(campo: K, valor: NovoCliente[K]) { setForm(f => ({ ...f, [campo]: valor })); }
  const elegiveis = leads.dados.filter(l => l.organizacao_id === form.organizacao_id && !clientes.dados.some(c => c.lead_id === l.id));
  function escolherLead(id: string) {
    const l = elegiveis.find(l => l.id === id);
    setForm(f => ({ ...f, lead_id: id, ...(l ? { nome: l.nome, empresa: l.empresa ?? "", telefone: l.telefone ?? "", email: l.email ?? "", instagram: l.instagram ?? "", faturamento_mensal: l.faturamento_valor, briefing: l.briefing_closer ?? "" } : {}) }));
  }
  function entrada(campo: "nome" | "empresa" | "telefone" | "email" | "cnpj" | "instagram" | "cidade" | "plano" | "responsavel", rotulo: string, required = false, type = "text") {
    return <Campo rotulo={rotulo}><Entrada aria-label={rotulo} type={type} required={required} maxLength={500} value={form[campo]} onChange={e => mudar(campo, e.target.value)} /></Campo>;
  }
  return <form className="space-y-5" onSubmit={async e => {
    e.preventDefault(); if (salvando) return;
    const validado = clienteSchema.safeParse(form);
    if (!validado.success) { setErro(validado.error.issues[0]?.message ?? "Confira os campos"); return; }
    setSalvando(true); setErro("");
    try { await criar({ data: validado.data }); toast.success("Cliente cadastrado."); aoSalvar(validado.data.organizacao_id); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar o cliente."); }
    finally { setSalvando(false); }
  }}>
    <fieldset disabled={salvando} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="EMPRESA DO GRUPO"><Escolha valor={form.organizacao_id} aoMudar={id => setForm(f => ({ ...f, organizacao_id: id, lead_id: "" }))} opcoes={empresas} todos="Selecione a empresa" /></Campo>
        <Campo rotulo="LEAD DE ORIGEM (OPCIONAL)"><Escolha valor={form.lead_id} aoMudar={escolherLead} opcoes={elegiveis} todos="Cadastro direto, sem lead" /></Campo>
      </div>
      <h3 className="border-b border-line pb-2 text-sm font-semibold">Empresa e contato</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {entrada("empresa", "NOME DA EMPRESA", true)}{entrada("nome", "NOME DO SÓCIO / CONTATO", true)}
        {entrada("telefone", "TELEFONE", true, "tel")}{entrada("email", "E-MAIL", false, "email")}
        {entrada("cnpj", "CNPJ")}{entrada("cidade", "CIDADE")}{entrada("instagram", "INSTAGRAM")}
        <Campo rotulo="FATURAMENTO MENSAL DA EMPRESA (R$)"><Entrada aria-label="FATURAMENTO MENSAL DA EMPRESA (R$)" type="number" min="0" step="0.01" value={form.faturamento_mensal ?? ""} onChange={e => mudar("faturamento_mensal", e.target.value === "" ? null : Number(e.target.value))} /></Campo>
      </div>
      <h3 className="border-b border-line pb-2 text-sm font-semibold">Contrato e pagamento</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {entrada("plano", "PLANO / SERVIÇO")}{entrada("responsavel", "RESPONSÁVEL PELA CONTA")}
        <Campo rotulo="VALOR MENSAL DO CONTRATO (R$)"><Entrada aria-label="VALOR MENSAL DO CONTRATO (R$)" type="number" min="0" step="0.01" value={form.valor_mensal ?? ""} onChange={e => mudar("valor_mensal", e.target.value === "" ? null : Number(e.target.value))} /></Campo>
        <Campo rotulo="VALOR JÁ PAGO (R$)"><Entrada aria-label="VALOR JÁ PAGO (R$)" type="number" required min="0" step="0.01" value={form.valor_pago} onChange={e => mudar("valor_pago", Number(e.target.value))} /></Campo>
        <Campo rotulo="DATA DO PAGAMENTO"><Entrada aria-label="DATA DO PAGAMENTO" type="date" required={form.valor_pago > 0} value={form.data_pagamento} onChange={e => mudar("data_pagamento", e.target.value)} /></Campo>
        <Campo rotulo="INÍCIO DO CONTRATO"><Entrada aria-label="INÍCIO DO CONTRATO" type="date" required value={form.inicio_contrato} onChange={e => mudar("inicio_contrato", e.target.value)} /></Campo>
        <Campo rotulo="DURAÇÃO DO CONTRATO (MESES)"><Entrada aria-label="DURAÇÃO DO CONTRATO (MESES)" type="number" required min="1" max="120" value={form.duracao_contrato_meses} onChange={e => mudar("duracao_contrato_meses", Number(e.target.value))} /></Campo>
      </div>
      <Campo rotulo="BRIEFING / OBSERVAÇÕES"><AreaTexto aria-label="BRIEFING / OBSERVAÇÕES" rows={3} maxLength={10000} value={form.briefing} onChange={e => mudar("briefing", e.target.value)} /></Campo>
    </fieldset>
    {erro && <p role="alert" className="text-sm text-red">{erro}</p>}
    <div className="flex justify-end"><Botao type="submit" variante="primario" disabled={salvando || !form.organizacao_id}>{salvando ? "Salvando…" : "Salvar cliente"}</Botao></div>
  </form>;
}