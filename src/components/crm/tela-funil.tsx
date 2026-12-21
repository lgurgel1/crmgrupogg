import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "@/lib/navegar";
import { Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { carregarLeads, recarregarLead } from "@/lib/crm/dados";
import { excluirLeads, textoConfirmacaoExclusao } from "@/lib/crm/excluir";
import { baixarCsv, montarCsv } from "@/lib/crm/csv";
import type { ChaveExigente } from "@/lib/funil";
import { usePeriodo } from "@/lib/usar-periodo";
import { chaveBusca, normalizarTelefone } from "@/lib/utils";
import type { BaseFunil, LeadCompleto } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import {
  TODAS_AS_EMPRESAS,
  destinoDoLead,
  escolherFunil,
  etapasVisiveis,
  filtrarLeadsBase,
  funisDaEmpresa,
  guardarFunil,
  guardarOcultarTestes,
  lerFunilSalvo,
  lerOcultarTestes,
  mapaColunas,
} from "@/lib/crm/pipeline";
import type { TablesUpdate } from "@/types/database";
import { BarraControles, type Visual } from "@/components/crm/barra-controles";
import { Quadro } from "@/components/crm/quadro";
import { Lista } from "@/components/crm/lista";
import { PainelLead } from "@/components/crm/painel-lead";
import { DialogoNovoLead } from "@/components/crm/dialogo-novo-lead";
import { DialogoNota } from "@/components/crm/dialogo-nota";
import { DialogoTransicao, type DadosTransicao } from "@/components/crm/dialogo-transicao";
import { Vazio } from "@/components/ui/vazio";
import { Botao } from "@/components/ui/botao";
import { Selecao } from "@/components/ui/selecao";
import { Dialogo } from "@/components/ui/dialogo";

type Transicao = { leadIds: string[]; etapaDestino: string; chave: ChaveExigente };

export function TelaFunil({ base, empresa, empresas }: { base: BaseFunil; empresa: Empresa; empresas: Empresa[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const { periodo } = usePeriodo();
  const [funilId, setFunilId] = useState(() => escolherFunil(empresa, base.funis, lerFunilSalvo(empresa.id)));
  const [leads, setLeads] = useState<LeadCompleto[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [visual, setVisual] = useState<Visual>("kanban");
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [closerFiltro, setCloserFiltro] = useState("");
  const [ocultarTestes, setOcultarTestes] = useState(lerOcultarTestes);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [abertoId, setAbertoId] = useState<string | null>(params.get("lead"));
  const [leadExterno, setLeadExterno] = useState<LeadCompleto | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);
  const [notaId, setNotaId] = useState<string | null>(null);
  const [transicao, setTransicao] = useState<Transicao | null>(null);
  const [salvandoTransicao, setSalvandoTransicao] = useState(false);
  const [exclusao, setExclusao] = useState<string[] | null>(null);
  const [apagando, setApagando] = useState(false);

  const agendarPedido = params.get("agendar") === "reuniao" ? params.get("lead") : null;
  const moverPedido = params.get("mover");
  const consolidado = empresa.consolidadora && funilId === TODAS_AS_EMPRESAS;
  const funisDisponiveis = useMemo(() => funisDaEmpresa(base.funis, empresa), [base.funis, empresa]);
  const funisSelecionados = useMemo(() => consolidado ? funisDisponiveis : funisDisponiveis.filter((funil) => funil.id === funilId), [consolidado, funisDisponiveis, funilId]);
  const listaFunilIds = useMemo(() => funisSelecionados.map((funil) => funil.id).sort(), [funisSelecionados]);
  const funilIds = useMemo(() => new Set(listaFunilIds), [listaFunilIds]);
  const etapasSelecionadas = useMemo(() => base.etapas.filter((etapa) => funilIds.has(etapa.funil_id)), [base.etapas, funilIds]);
  const etapas = useMemo(() => etapasVisiveis(base.etapas, funilIds, consolidado), [base.etapas, funilIds, consolidado]);
  const colunaPorEtapa = useMemo(() => mapaColunas(etapasSelecionadas, etapas), [etapasSelecionadas, etapas]);
  const closersAtivos = useMemo(() => {
    const organizacaoId = empresa.consolidadora ? (funisSelecionados.length === 1 ? funisSelecionados[0]?.organizacao_id : null) : empresa.id;
    return base.closers.filter((closer) => closer.ativo && (!organizacaoId || closer.organizacao_id === organizacaoId));
  }, [base.closers, empresa, funisSelecionados]);

  useEffect(() => {
    const valido = (consolidado && empresa.consolidadora) || funisDisponiveis.some((funil) => funil.id === funilId);
    if (!valido) setFunilId(escolherFunil(empresa, funisDisponiveis, lerFunilSalvo(empresa.id)));
  }, [empresa, funisDisponiveis, funilId, consolidado]);

  function trocarFunil(id: string) {
    guardarFunil(empresa.id, id);
    setFunilId(id);
    setCloserFiltro("");
    setSelecionados(new Set());
  }
  function alternarTestes() {
    setOcultarTestes((atual) => { guardarOcultarTestes(!atual); return !atual; });
  }

  const inicioMs = periodo.inicio?.getTime() ?? null;
  const fimMs = periodo.fim?.getTime() ?? null;
  const chaveCarga = `${listaFunilIds.join(",")}|${inicioMs}|${fimMs}|${tentativa}`;
  const [chaveCarregada, setChaveCarregada] = useState<string | null>(null);
  const carregando = listaFunilIds.length > 0 && chaveCarregada !== chaveCarga;

  useEffect(() => {
    if (listaFunilIds.length === 0) return;
    let ativo = true;
    carregarLeads({ funilIds: listaFunilIds, inicio: inicioMs ? new Date(inicioMs) : null, fim: fimMs ? new Date(fimMs) : null })
      .then((dados) => {
        if (!ativo) return;
        setLeads(dados);
        setErro(null);
        setChaveCarregada(chaveCarga);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Falha ao carregar os leads.");
        setChaveCarregada(chaveCarga);
      });
    return () => { ativo = false; };
  }, [listaFunilIds, inicioMs, fimMs, chaveCarga]);

  const aplicarLocal = useCallback((id: string, patch: Partial<LeadCompleto>) => {
    setLeads((atuais) => atuais.map((lead) => lead.id === id ? { ...lead, ...patch } : lead));
    setLeadExterno((atual) => atual?.id === id ? { ...atual, ...patch } : atual);
  }, []);

  const recarregarUm = useCallback(async (id: string) => {
    const atualizado = await recarregarLead(id);
    setLeads((atuais) => {
      if (!atualizado) return atuais.filter((lead) => lead.id !== id);
      if (atuais.some((lead) => lead.id === id)) return atuais.map((lead) => lead.id === id ? atualizado : lead);
      return funilIds.has(atualizado.funil_id) ? [atualizado, ...atuais] : atuais;
    });
    setLeadExterno((atual) => atual?.id === id ? atualizado : atual);
  }, [funilIds]);

  useEffect(() => {
    const db = supabaseBrowser();
    const canal = db.channel(`funil-${funilId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "leads_lustro" }, (payload) => {
        if (payload.eventType === "DELETE") {
          const id = (payload.old as { id?: string }).id;
          if (id) setLeads((atuais) => atuais.filter((lead) => lead.id !== id));
        } else {
          const id = (payload.new as { id?: string }).id;
          if (id) void recarregarUm(id).catch(() => undefined);
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "reunioes_lustro" }, (payload) => {
        const registro = (payload.new ?? payload.old) as { lead_id?: string | null };
        if (registro.lead_id) void recarregarUm(registro.lead_id).catch(() => undefined);
      })
      .subscribe();
    return () => { void db.removeChannel(canal); };
  }, [funilId, recarregarUm]);

  useEffect(() => {
    if (!abertoId) return;
    let ativo = true;
    recarregarLead(abertoId)
      .then((lead) => { if (ativo) setLeadExterno(lead); })
      .catch(() => toast.error("Não foi possível abrir os detalhes do lead."));
    return () => { ativo = false; };
  }, [abertoId]);

  const atualizarLead = useCallback(async (id: string, patch: TablesUpdate<"leads_lustro">) => {
    const anterior = leads.find((lead) => lead.id === id) ?? (leadExterno?.id === id ? leadExterno : null);
    if (!anterior) return;
    aplicarLocal(id, patch as Partial<LeadCompleto>);
    const { error } = await supabaseBrowser().from("leads_lustro").update(patch).eq("id", id);
    if (error) {
      aplicarLocal(id, anterior);
      toast.error("Não foi possível salvar.", { description: error.message });
      throw error;
    }
  }, [leads, leadExterno, aplicarLocal]);

  const destinoPorChave = useCallback((lead: LeadCompleto, chave: string) =>
    base.etapas.find((etapa) => etapa.funil_id === lead.funil_id && etapa.chave === chave), [base.etapas]);

  const executarMovimento = useCallback(async (ids: string[], chave: string, motivo?: string, proximoContato?: string) => {
    if (ids.length === 0) return false;
    if (ids.length > 200) {
      toast.error("Selecione no máximo 200 leads por vez.");
      return false;
    }
    const anteriores = new Map(leads.filter((lead) => ids.includes(lead.id)).map((lead) => [lead.id, lead]));
    const destinos = new Map<string, string>();
    for (const id of ids) {
      const lead = leads.find((item) => item.id === id) ?? (leadExterno?.id === id ? leadExterno : null);
      const destino = lead ? destinoPorChave(lead, chave) : undefined;
      if (lead && destino) {
        destinos.set(id, destino.id);
        aplicarLocal(id, { etapa_id: destino.id, etapa_alterada_em: new Date().toISOString() });
      }
    }
    try {
      const db = supabaseBrowser();
      const resultado = ids.length === 1
        ? await db.rpc("mover_lead_etapa", {
            p_lead_id: ids[0]!,
            p_etapa_chave: chave,
            ...(motivo ? { p_motivo: motivo } : {}),
            ...(proximoContato ? { p_proximo_contato: proximoContato } : {}),
          })
        : await db.rpc("mover_leads_etapa", {
            p_lead_ids: ids,
            p_etapa_chave: chave,
            ...(motivo ? { p_motivo: motivo } : {}),
            ...(proximoContato ? { p_proximo_contato: proximoContato } : {}),
          });
      if (resultado.error) throw resultado.error;
      const nomeEtapa = base.etapas.find((etapa) => etapa.chave === chave && ids.some((id) => destinos.get(id) === etapa.id))?.nome
        ?? base.etapas.find((etapa) => etapa.chave === chave)?.nome ?? chave;
      if (ids.length > 1) toast.success(`${typeof resultado.data === "number" ? resultado.data : ids.length} leads movidos para ${nomeEtapa}`);
      else toast.success(`Lead movido para ${nomeEtapa}`);
      setSelecionados(new Set());
      await Promise.all(ids.map((id) => recarregarUm(id)));
      return true;
    } catch (e) {
      for (const [id, anterior] of anteriores) aplicarLocal(id, anterior);
      toast.error("Não foi possível mover. O lead voltou para a etapa anterior.", { description: e instanceof Error ? e.message : "Tente novamente." });
      return false;
    }
  }, [leads, leadExterno, destinoPorChave, aplicarLocal, base.etapas, recarregarUm]);

  const solicitarMovimento = useCallback((ids: string[], chave: string) => {
    const validos = ids.filter((id) => {
      const lead = leads.find((item) => item.id === id) ?? (leadExterno?.id === id ? leadExterno : null);
      return lead && destinoPorChave(lead, chave)?.id !== lead.etapa_id;
    });
    if (validos.length === 0) return;
    const primeiro = leads.find((lead) => lead.id === validos[0]) ?? (leadExterno?.id === validos[0] ? leadExterno : null);
    const destino = primeiro ? destinoPorChave(primeiro, chave) : undefined;
    if (!primeiro || !destino) return;
    if (chave === "reuniao_agendada" && validos.length === 1) {
      setTransicao({ leadIds: validos, etapaDestino: destino.id, chave: "reuniao_agendada" });
      return;
    }
    if (chave === "ganho" || chave === "perdido" || chave === "futuro_contato") {
      setTransicao({ leadIds: validos, etapaDestino: destino.id, chave });
      return;
    }
    void executarMovimento(validos, chave);
  }, [leads, leadExterno, destinoPorChave, executarMovimento]);

  const moverLead = useCallback((leadId: string, etapaDestino: string) => {
    const lead = leads.find((item) => item.id === leadId);
    const destino = lead ? destinoDoLead(etapaDestino, lead, base.etapas, consolidado) : undefined;
    if (destino) solicitarMovimento([leadId], destino.chave);
  }, [leads, base.etapas, consolidado, solicitarMovimento]);

  // Menu "Mover para" do card: recebe a chave da etapa (não o id da coluna).
  const moverLeadPorChave = useCallback((leadId: string, chave: string) => {
    solicitarMovimento([leadId], chave);
  }, [solicitarMovimento]);

  const agendarPeloCard = useCallback((leadId: string) => {
    const lead = leads.find((item) => item.id === leadId) ?? (leadExterno?.id === leadId ? leadExterno : null);
    const destino = lead ? destinoPorChave(lead, "reuniao_agendada") : undefined;
    if (lead && destino) setTransicao({ leadIds: [leadId], etapaDestino: destino.id, chave: "reuniao_agendada" });
  }, [leads, leadExterno, destinoPorChave]);

  const acaoCadencia = useCallback(async (leadId: string, acao: "iniciar" | "retomar") => {
    const { error } = await supabaseBrowser().rpc(acao === "iniciar" ? "cadencia_iniciar" : "cadencia_retomar", { p_lead_id: leadId });
    if (error) toast.error("Não foi possível atualizar a cadência.", { description: error.message });
    else {
      toast.success(acao === "iniciar" ? "Follow up iniciado." : "Cadência retomada.");
      await recarregarUm(leadId);
    }
  }, [recarregarUm]);

  function limparParametro(nome: string) {
    const query = new URLSearchParams(params.toString());
    query.delete(nome);
    const texto = query.toString();
    router.replace(`/crm${texto ? `?${texto}` : ""}`, { scroll: false });
  }

  useEffect(() => {
    if (!agendarPedido || carregando) return;
    if (!leads.some((lead) => lead.id === agendarPedido) && leadExterno?.id !== agendarPedido) return;
    agendarPeloCard(agendarPedido);
    limparParametro("agendar");
  }, [agendarPedido, carregando, leads, leadExterno, agendarPeloCard]);

  useEffect(() => {
    if (!moverPedido || carregando) return;
    const id = params.get("lead");
    if (!id || (!leads.some((lead) => lead.id === id) && leadExterno?.id !== id)) return;
    solicitarMovimento([id], moverPedido);
    limparParametro("mover");
  }, [moverPedido, carregando, leads, leadExterno, params, solicitarMovimento]);

  async function confirmarTransicao(dados: DadosTransicao) {
    if (!transicao || salvandoTransicao) return;
    setSalvandoTransicao(true);
    try {
      if (dados.tipo === "reuniao_agendada") {
        const inicio = new Date(`${dados.data}T${dados.hora}:00-03:00`);
        if (!Number.isFinite(inicio.getTime()) || !dados.closerId) throw new Error("Informe data, hora e closer válidos.");
        const { error } = await supabaseBrowser().rpc("agendar_reuniao_lustro", {
          p_lead_id: transicao.leadIds[0]!,
          p_closer_id: dados.closerId,
          p_inicio: inicio.toISOString(),
          p_fim: new Date(inicio.getTime() + dados.duracao * 60_000).toISOString(),
        });
        if (error) throw error;
        await recarregarUm(transicao.leadIds[0]!);
        toast.success("Reunião agendada.");
      } else {
        const ok = await executarMovimento(
          transicao.leadIds,
          transicao.chave,
          dados.tipo === "perdido" ? dados.motivo : undefined,
          dados.tipo === "futuro_contato" ? dados.data : undefined,
        );
        if (!ok) return;
      }
      setTransicao(null);
    } catch (e) {
      toast.error("Não foi possível concluir.", { description: e instanceof Error ? e.message : "Tente novamente." });
    } finally {
      setSalvandoTransicao(false);
    }
  }

  function solicitarExclusao(ids: string[]) {
    const unicos = [...new Set(ids)].filter((id) => leads.some((lead) => lead.id === id) || leadExterno?.id === id);
    if (unicos.length > 0) setExclusao(unicos);
  }

  async function confirmarExclusao() {
    if (!exclusao) return;
    const ids = exclusao;
    const anteriores = leads;
    setApagando(true);
    setLeads((atuais) => atuais.filter((lead) => !ids.includes(lead.id)));
    try {
      const apagados = await excluirLeads(ids);
      setExclusao(null);
      setSelecionados((atual) => { const novo = new Set(atual); ids.forEach((id) => novo.delete(id)); return novo; });
      if (abertoId && ids.includes(abertoId)) setAbertoId(null);
      if (leadExterno && ids.includes(leadExterno.id)) setLeadExterno(null);
      toast.success(apagados === 1 ? "Lead apagado." : `${apagados} leads apagados.`);
    } catch (e: unknown) {
      setLeads(anteriores);
      toast.error("Não foi possível apagar.", { description: e instanceof Error ? e.message : "Tente novamente." });
    } finally {
      setApagando(false);
    }
  }

  // O painel do lead já pede confirmação própria; aqui só executa.
  async function excluirLead(id: string) {
    const anteriores = leads;
    setLeads((atuais) => atuais.filter((lead) => lead.id !== id));
    setAbertoId(null);
    try {
      await excluirLeads([id]);
      toast.success("Lead apagado.");
    } catch (e: unknown) {
      setLeads(anteriores);
      toast.error("Não foi possível apagar o lead.", { description: e instanceof Error ? e.message : "Tente novamente." });
    }
  }

  // O filtro de responsável compara pelo nome: na visão do grupo, "Lucas" da VoaTech e da Lustro são a mesma pessoa.
  const nomeDoCloser = useMemo(() => new Map(base.closers.map((closer) => [closer.id, closer.nome])), [base.closers]);
  const closersDoFiltro = useMemo(() => {
    const vistos = new Set<string>();
    return closersAtivos.filter((closer) => (vistos.has(closer.nome) ? false : (vistos.add(closer.nome), true)));
  }, [closersAtivos]);

  // Quantos leads de cada categoria há no período e funil escolhidos (para o filtro de categoria).
  const contagemCategorias = useMemo(() => {
    const contagem: Record<string, number> = {};
    for (const lead of filtrarLeadsBase(leads, {
      empresaId: empresa.consolidadora ? null : empresa.id,
      funilIds,
      inicio: periodo.inicio,
      fim: periodo.fim,
      ocultarTestes,
      etiquetas: base.etiquetas,
    })) {
      const chave = lead.categoria ?? "sem";
      contagem[chave] = (contagem[chave] ?? 0) + 1;
    }
    return contagem;
  }, [leads, empresa, funilIds, periodo, ocultarTestes, base.etiquetas]);

  const filtrados = useMemo(() => {
    const termo = chaveBusca(busca);
    const digitos = busca.replace(/\D/g, "");
    return filtrarLeadsBase(leads, {
      empresaId: empresa.consolidadora ? null : empresa.id,
      funilIds,
      inicio: periodo.inicio,
      fim: periodo.fim,
      ocultarTestes,
      etiquetas: base.etiquetas,
    }).filter((lead) => {
      if (categoria === "sem" && lead.categoria !== null) return false;
      if (categoria && categoria !== "sem" && lead.categoria !== categoria) return false;
      if (closerFiltro === "sem" && lead.closer_id !== null) return false;
      if (closerFiltro && closerFiltro !== "sem" && nomeDoCloser.get(lead.closer_id ?? "") !== closerFiltro) return false;
      if (!termo) return true;
      return chaveBusca(lead.nome).includes(termo) || chaveBusca(lead.email).includes(termo) || chaveBusca(lead.empresa).includes(termo)
        || (digitos.length >= 4 && normalizarTelefone(lead.telefone).includes(digitos));
    });
  }, [leads, busca, categoria, closerFiltro, nomeDoCloser, empresa, funilIds, periodo, ocultarTestes, base.etiquetas]);

  const leadAberto = filtrados.find((lead) => lead.id === abertoId) ?? leads.find((lead) => lead.id === abertoId) ?? (leadExterno?.id === abertoId ? leadExterno : null);
  const leadNota = leads.find((lead) => lead.id === notaId) ?? null;
  const leadTransicao = leads.find((lead) => lead.id === transicao?.leadIds[0]) ?? (leadExterno?.id === transicao?.leadIds[0] ? leadExterno : null);
  const etapaTransicao = base.etapas.find((etapa) => etapa.id === transicao?.etapaDestino) ?? null;
  const closersLeadAberto = leadAberto ? base.closers.filter((closer) => closer.ativo && closer.organizacao_id === leadAberto.organizacao_id) : closersAtivos;
  const closersLeadTransicao = leadTransicao ? base.closers.filter((closer) => closer.ativo && closer.organizacao_id === leadTransicao.organizacao_id) : closersAtivos;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <BarraControles
        funis={funisDisponiveis} funilId={funilId} aoTrocarFunil={trocarFunil} empresa={empresa} empresas={empresas}
        visual={visual} aoTrocarVisual={setVisual} busca={busca} aoBuscar={setBusca} categoria={categoria} aoFiltrarCategoria={setCategoria} contagemCategorias={contagemCategorias}
        faixas={base.faixas} closers={closersDoFiltro} closerId={closerFiltro} aoFiltrarCloser={setCloserFiltro}
        ocultarTestes={ocultarTestes} aoAlternarTestes={alternarTestes} aoNovoLead={() => setNovoAberto(true)}
        aoExportar={() => baixarCsv(montarCsv(filtrados, base.etapas, base.closers))} totalFiltrado={filtrados.length}
      />
      <p className="px-6 pb-3 text-[11px] text-dim">Filtrando por data de recebimento do lead. Período: {periodo.rotulo}.</p>

      {carregando ? (
        <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />carregando os leads</div>
      ) : erro ? (
        <div className="px-6 pb-6"><Vazio titulo="Não foi possível carregar o funil" frase={erro} acao={<Botao variante="primario" tamanho="sm" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</Botao>} /></div>
      ) : filtrados.length === 0 ? (
        <div className="px-6 pb-6"><Vazio titulo="Nenhum lead com estes filtros" frase="Troque o período, mostre os testes ou ajuste os filtros acima. Você também pode cadastrar um lead manualmente." acao={<Botao variante="primario" tamanho="sm" onClick={() => setNovoAberto(true)}>Novo lead</Botao>} /></div>
      ) : visual === "kanban" ? (
        <Quadro
          etapas={etapas} etapasTodas={base.etapas} leads={filtrados} colunaPorEtapa={colunaPorEtapa} empresas={empresas}
          faixas={base.faixas} regras={base.regras} selecionados={selecionados}
          aoAlternarSelecao={(id) => setSelecionados((atuais) => { const proximo = new Set(atuais); if (proximo.has(id)) proximo.delete(id); else proximo.add(id); return proximo; })}
          aoMover={moverLead} aoMoverPorChave={moverLeadPorChave} aoCadencia={(id, acao) => void acaoCadencia(id, acao)} aoAbrir={setAbertoId}
          aoSalvarValor={(id, valor) => void atualizarLead(id, { valor_negociacao: valor }).catch(() => {})}
          aoAgendar={agendarPeloCard} aoAnotar={setNotaId} aoApagar={(id) => solicitarExclusao([id])}
          closers={base.closers}
          aoDefinirCloser={(id, closerId) => void atualizarLead(id, { closer_id: closerId }).catch(() => {})}
        />
      ) : (
        <Lista leads={filtrados} etapas={base.etapas} empresas={empresas} closers={base.closers} faixas={base.faixas} aoAbrir={setAbertoId} />
      )}

      {selecionados.size > 0 ? (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-[620px] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-xl border border-line bg-bg-card px-4 py-3 shadow-2xl">
          <span className="text-[13px] font-semibold">{selecionados.size} selecionados</span>
          <Selecao valor="" aoMudar={(chave) => solicitarMovimento([...selecionados], chave)} placeholder="Mover para" aria-label="Mover leads selecionados" opcoes={etapas.map((etapa) => ({ valor: etapa.chave, rotulo: etapa.nome }))} />
          <Botao variante="perigo" tamanho="sm" onClick={() => solicitarExclusao([...selecionados])}><Trash2 />Apagar</Botao>
          <Botao variante="fantasma" tamanho="sm" onClick={() => setSelecionados(new Set())}><X />Limpar seleção</Botao>
        </div>
      ) : null}

      <PainelLead key={abertoId ?? "painel-fechado"} lead={leadAberto} etapas={base.etapas} closers={closersLeadAberto} faixas={base.faixas} etiquetas={base.etiquetas} regras={base.regras} aoFechar={() => setAbertoId(null)} aoAtualizar={atualizarLead} aoRecarregar={recarregarUm} aoExcluir={excluirLead} />
      <DialogoNovoLead key={`${empresa.id}-${funilId}-${novoAberto ? "aberto" : "fechado"}`} aberto={novoAberto} aoFechar={() => setNovoAberto(false)} empresa={empresa} empresas={empresas} funis={funisDisponiveis} funilId={funilId} etapas={base.etapas} closers={base.closers.filter((closer) => closer.ativo)} regras={base.regras} aoCriar={(id) => { setTentativa((atual) => atual + 1); setAbertoId(id); }} />
      <DialogoNota key={notaId ?? "nota-fechada"} lead={leadNota} aoFechar={() => setNotaId(null)} aoSalvar={() => { if (notaId) void recarregarUm(notaId); }} />
      <DialogoTransicao
        key={transicao ? `${transicao.leadIds.join("-")}-${transicao.chave}` : "transicao-fechada"}
        aberto={Boolean(transicao)} chave={transicao?.chave ?? null} lead={leadTransicao} quantidade={transicao?.leadIds.length ?? 1}
        etapa={etapaTransicao} closers={closersLeadTransicao} salvando={salvandoTransicao} aoConfirmar={confirmarTransicao} aoCancelar={() => setTransicao(null)}
        aoIrParaBastao={() => { const id = transicao?.leadIds[0]; setTransicao(null); if (id) router.push(`/propostas/bastao?lead=${id}`); }}
      />
      {exclusao ? (() => {
        const nomes = exclusao.map((id) => (leads.find((lead) => lead.id === id) ?? (leadExterno?.id === id ? leadExterno : null))?.nome ?? "Lead");
        const texto = textoConfirmacaoExclusao(nomes);
        return (
          <Dialogo
            aberto
            aoFechar={() => { if (!apagando) setExclusao(null); }}
            titulo={texto.titulo}
            descricao={texto.descricao}
            rodape={<>
              <Botao variante="fantasma" tamanho="sm" disabled={apagando} onClick={() => setExclusao(null)}>Cancelar</Botao>
              <Botao variante="perigo" tamanho="sm" disabled={apagando} onClick={() => void confirmarExclusao()}>
                {apagando ? <Loader2 className="animate-spin" /> : <Trash2 />}Apagar de vez
              </Botao>
            </>}
          >
            {nomes.length > 1 ? (
              <ul className="list-disc space-y-1 pl-5 text-[12px] text-muted">
                {nomes.slice(0, 8).map((nome, i) => <li key={`${nome}-${i}`}>{nome}</li>)}
                {nomes.length > 8 ? <li>e mais {nomes.length - 8}</li> : null}
              </ul>
            ) : (
              <p className="text-[12px] text-muted">Se a pessoa só preencheu o formulário de propósito, você também pode mover para a etapa Troll e manter o registro.</p>
            )}
          </Dialogo>
        );
      })() : null}
    </div>
  );
}
