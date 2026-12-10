import { useCallback, useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertTriangle, CalendarDays, Check, CheckCircle2, Copy, Instagram, Loader2,
  MessageCircle, Mic, Pause, Phone, Play, Video, X,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { supabaseBrowser } from "@/lib/supabase/client";
import {
  diaFortaleza, formatarHorarioAcao, lerPassoCadencia, minutosAteAmanha8,
  temColchetes, trechosEntreColchetes, type PassoCadencia, type TipoAcaoFila,
} from "@/lib/cadencia";
import { dataBr, dataHoraBr, horaBr } from "@/lib/operacao";
import { formatarTelefone } from "@/lib/utils";
import type { Etapa, ReuniaoResumo } from "@/lib/crm/tipos";
import { Botao } from "@/components/ui/botao";
import { AreaTexto, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";
import { PlaybookDaEtapa } from "@/components/playbook/playbook-da-etapa";

type LeadResumo = {
  id: string;
  nome: string;
  empresa: string | null;
  telefone: string | null;
  instagram: string | null;
  funil_id: string;
  etapa_id: string;
  segmento: string | null;
  organizacao_id: string | null;
};

export function PainelCadencia({
  leadId,
  tipoAcao = "cadencia",
  reuniaoId = null,
  aoFechar,
  aoAgendar,
  aoMover,
}: {
  leadId: string | null;
  tipoAcao?: TipoAcaoFila;
  reuniaoId?: string | null;
  aoFechar: () => void;
  aoAgendar: (leadId: string) => void;
  aoMover?: (leadId: string, etapaChave: string) => void;
}) {
  const [lead, setLead] = useState<LeadResumo | null>(null);
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [reuniao, setReuniao] = useState<ReuniaoResumo | null>(null);
  const [passo, setPasso] = useState<PassoCadencia | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [observacao, setObservacao] = useState("");
  const [tentouLigar, setTentouLigar] = useState(false);
  const [proximoPasso, setProximoPasso] = useState(false);
  const [atendeu, setAtendeu] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [atalhoRetorno, setAtalhoRetorno] = useState("amanha");
  const [dataRetorno, setDataRetorno] = useState("");
  const [notaRetorno, setNotaRetorno] = useState("");

  const carregar = useCallback(async () => {
    if (!leadId) return;
    setCarregando(true);
    try {
      const db = supabaseBrowser();
      const [respostaPasso, respostaLead] = await Promise.all([
        db.rpc("cadencia_passo_atual", { p_lead_id: leadId }),
        db.from("leads_lustro").select("id,nome,empresa,telefone,instagram,funil_id,etapa_id,segmento,organizacao_id").eq("id", leadId).single(),
      ]);
      if (respostaPasso.error) throw respostaPasso.error;
      if (respostaLead.error) throw respostaLead.error;
      const atual = lerPassoCadencia(respostaPasso.data);
      const dadosLead = respostaLead.data as LeadResumo;
      const [respostaEtapas, respostaReuniao] = await Promise.all([
        db.from("etapas_lustro").select("*").eq("funil_id", dadosLead.funil_id).order("ordem"),
        reuniaoId
          ? db.from("reunioes_lustro").select("id,lead_id,inicio,fim,status,confirmada_em,link_reuniao,closer_id,titulo").eq("id", reuniaoId).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (respostaEtapas.error) throw respostaEtapas.error;
      if (respostaReuniao.error) throw respostaReuniao.error;
      setLead(dadosLead);
      setEtapas(respostaEtapas.data ?? []);
      setReuniao((respostaReuniao.data as ReuniaoResumo | null) ?? null);
      setPasso(atual);
      setMensagem(atual.mensagem);
    } catch (erro) {
      toast.error("Não foi possível abrir a ação.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally {
      setCarregando(false);
    }
  }, [leadId, reuniaoId]);

  useEffect(() => {
    setTentouLigar(false);
    setProximoPasso(false);
    setAtendeu(false);
    setConcluido(false);
    setObservacao("");
    if (leadId) void carregar();
  }, [leadId, tipoAcao, reuniaoId, carregar]);

  async function registrarLigacao(respondeu: boolean) {
    if (!leadId || processando) return;
    setProcessando(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("cadencia_registrar_ligacao", {
        p_lead_id: leadId,
        p_atendeu: respondeu,
        p_descricao: observacao.trim() || undefined,
      });
      if (error) throw error;
      if (respondeu) {
        setAtendeu(true);
        toast.success(tipoAcao === "retorno" ? "Retorno atendido. Defina o próximo passo." : "Lead em Contatado. Defina o próximo passo.");
        await carregar();
        setProximoPasso(true);
      } else if (tipoAcao === "retorno") {
        toast.success("Sem resposta. Reagendado para daqui 2 h");
        await carregar();
        setProximoPasso(true);
      } else {
        const atual = lerPassoCadencia(data);
        setPasso(atual);
        setMensagem(atual.mensagem);
        setTentouLigar(true);
        toast.success("Ligação não atendida registrada.");
      }
    } catch (erro) {
      toast.error("Não foi possível registrar a ligação.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally { setProcessando(false); }
  }

  async function concluirPasso() {
    if (!leadId || processando) return;
    setProcessando(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("cadencia_concluir_passo", { p_lead_id: leadId });
      if (error) throw error;
      const proximo = lerPassoCadencia(data);
      toast.success(proximo.concluida
        ? "Cadência finalizada, lead em Futuro contato"
        : `Próximo: ${proximo.titulo}${proximo.proxima_acao_em ? ` · ${formatarHorarioAcao(proximo.proxima_acao_em)}` : ""}`);
      setTentouLigar(false);
      await carregar();
    } catch (erro) {
      toast.error("Não foi possível concluir o passo.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally { setProcessando(false); }
  }

  async function acaoSimples(acao: "respondeu" | "pausar" | "retomar" | "iniciar") {
    if (!leadId || processando) return;
    setProcessando(true);
    try {
      const db = supabaseBrowser();
      const resultado = acao === "respondeu"
        ? await db.rpc("cadencia_marcar_respondeu", { p_lead_id: leadId })
        : acao === "pausar"
          ? await db.rpc("cadencia_pausar", { p_lead_id: leadId })
          : acao === "retomar"
            ? await db.rpc("cadencia_retomar", { p_lead_id: leadId })
            : await db.rpc("cadencia_iniciar", { p_lead_id: leadId });
      if (resultado.error) throw resultado.error;
      toast.success(acao === "respondeu" ? "Resposta registrada. Defina o próximo passo." : acao === "pausar" ? "Cadência pausada." : acao === "retomar" ? "Cadência retomada." : "Cadência iniciada.");
      await carregar();
      if (acao === "respondeu") setProximoPasso(true);
    } catch (erro) {
      toast.error("Não foi possível atualizar a cadência.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally { setProcessando(false); }
  }

  async function adiar(minutos: number) {
    if (!leadId || processando || !minutos) return;
    setProcessando(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("cadencia_adiar", { p_lead_id: leadId, p_minutos: minutos });
      if (error) throw error;
      toast.success(`Próxima ação adiada para ${formatarHorarioAcao(data)}.`);
      await carregar();
    } catch (erro) {
      toast.error("Não foi possível adiar.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally { setProcessando(false); }
  }

  async function agendarRetorno() {
    if (!leadId || processando) return;
    const quando = horarioRetorno(atalhoRetorno, dataRetorno);
    if (!quando) { toast.error("Escolha uma data e hora válidas."); return; }
    setProcessando(true);
    try {
      const { error } = await supabaseBrowser().rpc("cadencia_agendar_retorno", {
        p_lead_id: leadId,
        p_quando: quando,
        p_nota: notaRetorno.trim() || undefined,
      });
      if (error) throw error;
      toast.success(`Retorno agendado para ${formatarHorarioAcao(quando)}.`);
      setProximoPasso(false);
      await carregar();
    } catch (erro) {
      toast.error("Não foi possível agendar o retorno.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally { setProcessando(false); }
  }

  async function finalizarAcompanhamento() {
    if (!leadId || processando) return;
    setProcessando(true);
    const { error } = await supabaseBrowser().rpc("cadencia_finalizar_acompanhamento", { p_lead_id: leadId });
    if (error) toast.error("Não foi possível finalizar o acompanhamento.", { description: error.message });
    else { toast.success("Lead retirado da fila, sem mudar de etapa."); setConcluido(true); }
    setProcessando(false);
  }

  async function confirmarReuniao() {
    if (!reuniao || processando) return;
    setProcessando(true);
    const { error } = await supabaseBrowser().rpc("confirmar_reuniao_lustro", { p_reuniao_id: reuniao.id });
    if (error) toast.error("Não foi possível confirmar a reunião.", { description: error.message });
    else { toast.success("Reunião confirmada."); setReuniao({ ...reuniao, confirmada_em: new Date().toISOString() }); setConcluido(true); }
    setProcessando(false);
  }

  async function resultadoReuniao(status: "realizada" | "no_show" | "cancelada") {
    if (!reuniao || processando) return;
    setProcessando(true);
    try {
      const { error } = await supabaseBrowser().rpc("atualizar_reuniao_lustro", {
        p_reuniao_id: reuniao.id,
        p_status: status,
        p_notas: observacao.trim() || undefined,
      });
      if (error) throw error;
      if (status === "realizada") { toast.success("Reunião realizada. Lead movido para Fechamento."); setConcluido(true); }
      else {
        toast.success(status === "no_show" ? "Não comparecimento registrado." : "Reunião cancelada.");
        await carregar();
        setProximoPasso(true);
      }
    } catch (erro) {
      toast.error("Não foi possível registrar o resultado.", { description: erro instanceof Error ? erro.message : "Tente novamente." });
    } finally { setProcessando(false); }
  }

  async function copiar(texto: string, rotulo: string) {
    try { await navigator.clipboard.writeText(texto); toast.success(`${rotulo} copiado.`); }
    catch { toast.error("Não foi possível copiar. Selecione o texto manualmente."); }
  }

  const etapaAtual = etapas.find((etapa) => etapa.id === lead?.etapa_id);
  const whatsapp = (passo?.whatsapp || lead?.telefone || "").replace(/\D/g, "");
  const instagram = (passo?.instagram || lead?.instagram || "").replace(/^@/, "").replace(/\/$/, "");
  const pendenteColchetes = temColchetes(mensagem);
  const audio = passo?.canal === "whatsapp_audio";
  const video = passo?.canal === "whatsapp_video";
  const canalInstagram = passo?.canal === "instagram";
  const ativa = passo?.cadencia_status === "ativa" || passo?.cadencia_status === "pausada";
  const mostrarMensagem = Boolean(passo?.tem_passo && (!passo.exige_ligacao || tentouLigar));

  function abrirWhatsApp(comMensagem: boolean, textoAlternativo?: string) {
    if (!whatsapp) return;
    const texto = comMensagem ? `?text=${encodeURIComponent(textoAlternativo ?? mensagem)}` : "";
    window.open(`https://wa.me/${whatsapp}${texto}`, "_blank", "noopener,noreferrer");
  }

  const mensagemReuniao = reuniao && lead ? textoConfirmacaoReuniao(lead.nome, reuniao.inicio) : "";
  const opcoesMover = etapas.map((etapa) => ({ valor: etapa.chave, rotulo: `${etapa.nome}${etapa.id === lead?.etapa_id ? " (atual)" : ""}` }));

  return (
    <Dialog.Root open={Boolean(leadId)} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-fade fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px]" />
        <Dialog.Content className="anim-fade fixed inset-0 z-[71] flex flex-col border-line bg-bg-card shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[540px] sm:border-l">
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="label-secao mb-1">Executar</p>
              <Dialog.Title className="truncate font-display text-[18px] font-bold">{lead?.nome ?? "Follow up"}</Dialog.Title>
              <Dialog.Description className="mt-1 text-[12px] text-muted">
                {[lead?.empresa, formatarTelefone(lead?.telefone), etapaAtual?.nome].filter(Boolean).join(" · ") || "Dados do lead"}
              </Dialog.Description>
            </div>
            {aoMover && leadId && etapas.length > 0 ? (
              <div className="w-[150px]"><Selecao valor="" aoMudar={(chave) => aoMover(leadId, chave)} placeholder="Mover para" aria-label="Mover para" opcoes={opcoesMover} /></div>
            ) : null}
            <Dialog.Close aria-label="Fechar follow up" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-dim hover:bg-bg-soft hover:text-text"><X className="size-4" /></Dialog.Close>
          </div>

          <div className="rolagem-fina flex-1 overflow-y-auto p-5">
            {carregando ? (
              <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted"><Loader2 className="size-4 animate-spin" /> Carregando ação</div>
            ) : proximoPasso && leadId ? (
              <>
              {atendeu ? (
                <Link to="/ligacao/$leadId" params={{ leadId }} search={{ origem: "fila" }} onClick={aoFechar}
                  className="mb-4 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-red text-[14px] font-semibold text-white hover:opacity-90">
                  <Phone className="size-4" />Abrir roteiro da ligação
                </Link>
              ) : null}
              <BlocoProximoPasso
                leadId={leadId} processando={processando} atalho={atalhoRetorno} data={dataRetorno} nota={notaRetorno}
                aoAtalho={setAtalhoRetorno} aoData={setDataRetorno} aoNota={setNotaRetorno}
                aoAgendarReuniao={() => aoAgendar(leadId)} aoAgendarRetorno={() => void agendarRetorno()}
                aoMover={aoMover ? (chave) => aoMover(leadId, chave) : undefined} opcoesMover={opcoesMover}
                aoFinalizar={() => void finalizarAcompanhamento()}
              />
              </>
            ) : concluido ? (
              <div className="rounded-lg border border-ok/30 bg-ok/5 p-5 text-center"><CheckCircle2 className="mx-auto mb-3 size-7 text-ok" /><p className="text-[13px] font-semibold text-ok">Ação concluída</p><p className="mt-1 text-[12px] text-muted">A fila e o card serão atualizados automaticamente.</p></div>
            ) : tipoAcao === "confirmar_reuniao" ? (
              <section className="space-y-4">
                <header className="rounded-lg border border-line bg-bg-soft p-4"><p className="flex items-center gap-2 text-[13px] font-semibold"><CalendarDays className="size-4 text-red" />Confirmar reunião</p><p className="mt-2 text-[12px] text-muted">{reuniao ? dataHoraBr(reuniao.inicio) : "Reunião não encontrada"}</p>{reuniao?.link_reuniao ? <a href={reuniao.link_reuniao} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[12px] text-red underline">Abrir link da reunião</a> : null}</header>
                <div className="rounded-lg border border-line bg-bg-soft p-3 text-[12px] whitespace-pre-wrap">{mensagemReuniao}</div>
                <Botao variante="primario" className="w-full" disabled={!whatsapp || !reuniao} onClick={() => abrirWhatsApp(true, mensagemReuniao)}><MessageCircle />Abrir WhatsApp</Botao>
                {!whatsapp ? <AlertaSemCanal texto="Este lead não tem WhatsApp; o botão de mensagem está desabilitado." /> : null}
                <div className="grid grid-cols-2 gap-2"><Botao variante="sucesso" disabled={!reuniao || processando} onClick={() => void confirmarReuniao()}><Check />Confirmado</Botao><Botao disabled={!leadId || processando} onClick={() => leadId && aoAgendar(leadId)}><CalendarDays />Remarcar</Botao></div>
              </section>
            ) : tipoAcao === "resultado_reuniao" ? (
              <section className="space-y-4">
                <header className="rounded-lg border border-line bg-bg-soft p-4"><p className="text-[13px] font-semibold">Registrar resultado da reunião</p><p className="mt-2 text-[12px] text-muted">{reuniao ? dataHoraBr(reuniao.inicio) : "Reunião não encontrada"}</p></header>
                <AreaTexto aria-label="Notas da reunião" rows={4} value={observacao} onChange={(event) => setObservacao(event.target.value)} placeholder="Notas sobre a reunião, opcional" />
                <Botao variante="sucesso" className="w-full" disabled={!reuniao || processando} onClick={() => void resultadoReuniao("realizada")}><CheckCircle2 />Aconteceu</Botao>
                <div className="grid grid-cols-2 gap-2"><Botao disabled={!reuniao || processando} onClick={() => void resultadoReuniao("no_show")}>Não compareceu</Botao><Botao variante="perigo" disabled={!reuniao || processando} onClick={() => void resultadoReuniao("cancelada")}>Cancelada</Botao></div>
              </section>
            ) : tipoAcao === "retorno" ? (
              <section className="space-y-4">
                <header className="rounded-lg border border-line bg-bg-soft p-4"><p className="flex items-center gap-2 text-[13px] font-semibold"><Phone className="size-4 text-red" />{passo?.retorno_nota || "Retomar conversa"}</p><p className="mt-2 text-[12px] text-muted">{passo?.proxima_acao_em ? formatarHorarioAcao(passo.proxima_acao_em) : "Horário do retorno"}</p></header>
                <div className="grid grid-cols-2 gap-2"><Botao variante="primario" disabled={!whatsapp} onClick={() => abrirWhatsApp(false)}><Phone />Ligar no WhatsApp</Botao><Botao disabled={!whatsapp} onClick={() => abrirWhatsApp(false)}><MessageCircle />Abrir conversa</Botao></div>
                {!whatsapp ? <AlertaSemCanal texto="Este lead não tem WhatsApp; os botões do canal estão desabilitados." /> : null}
                <AreaTexto aria-label="Observação da ligação" rows={2} value={observacao} onChange={(event) => setObservacao(event.target.value)} placeholder="Observação da ligação, opcional" />
                <div className="grid grid-cols-2 gap-2"><Botao variante="primario" disabled={processando} onClick={() => void registrarLigacao(true)}><Check />Atendeu</Botao><Botao disabled={processando} onClick={() => void registrarLigacao(false)}><Phone />Não atendeu</Botao></div>
              </section>
            ) : passo ? (
              <div className="space-y-5">
                {passo.tem_passo ? <header className="rounded-lg border border-line bg-bg-soft p-4"><p className="text-[11px] font-bold text-red">Dia {passo.dia} · Passo {passo.passo} de {passo.total_passos} · {passo.titulo}</p>{passo.objetivo ? <p className="mt-2 text-[13px] font-semibold">{passo.objetivo}</p> : null}{passo.acao ? <p className="mt-1 text-[12px] leading-relaxed text-muted">{passo.acao}</p> : null}</header> : null}

                {passo.tem_passo && passo.exige_ligacao && !tentouLigar ? (
                  <section className="space-y-3">
                    <Botao variante="primario" className="h-12 w-full text-[14px]" disabled={!whatsapp || processando} onClick={() => abrirWhatsApp(false)}><Phone /> Ligar no WhatsApp</Botao>
                    {!whatsapp ? <AlertaSemCanal texto="Este lead não tem WhatsApp; os botões de ligação e mensagem estão desabilitados." /> : null}
                    <AreaTexto aria-label="Observação da ligação" rows={2} value={observacao} onChange={(event) => setObservacao(event.target.value)} placeholder="Observação da ligação, opcional" />
                    <div className="grid grid-cols-2 gap-2"><Botao variante="primario" disabled={processando} onClick={() => void registrarLigacao(true)}><Check />Atendeu</Botao><Botao disabled={processando} onClick={() => void registrarLigacao(false)}><Phone />Não atendeu</Botao></div>
                  </section>
                ) : null}

                {mostrarMensagem ? (
                  <section className="space-y-3">
                    {passo.instrucoes ? <div className="rounded-lg border border-warn/30 bg-warn/5 p-3 text-[12px] leading-relaxed text-muted"><p className="mb-1 flex items-center gap-2 font-semibold text-warn">{audio ? <Mic className="size-4" /> : video ? <Video className="size-4" /> : <MessageCircle className="size-4" />}{audio ? "Roteiro do áudio" : video ? "Roteiro do vídeo" : "Orientações"}</p>{passo.instrucoes}</div> : null}
                    <div>
                      <p className="label-secao mb-2">{audio ? "Roteiro do áudio" : video ? "Mensagem e roteiro do vídeo" : canalInstagram ? "DM do Instagram" : "Mensagem"}</p>
                      <div className="mb-2 rounded-lg border border-line bg-bg-soft p-3 text-[12px] leading-relaxed whitespace-pre-wrap">{trechosEntreColchetes(mensagem).map((trecho, indice) => trecho.startsWith("[") && trecho.endsWith("]") ? <mark key={indice} className="rounded bg-warn/20 px-0.5 text-warn">{trecho}</mark> : <span key={indice}>{trecho}</span>)}</div>
                      <AreaTexto aria-label="Mensagem editável" rows={7} value={mensagem} onChange={(event) => setMensagem(event.target.value)} />
                    </div>
                    {pendenteColchetes ? <p className="flex items-center gap-2 text-[11px] font-semibold text-warn"><AlertTriangle className="size-3.5" /> Troque o texto entre colchetes antes de enviar</p> : null}
                    {!whatsapp && !canalInstagram ? <AlertaSemCanal texto="Este lead não tem WhatsApp; os botões do canal estão desabilitados." /> : null}
                    {canalInstagram ? (
                      <div className="space-y-3"><div className="grid grid-cols-3 gap-2 text-center text-[11px] text-muted">{["Curtir 3 posts", "Comentar em 1", "Mandar DM"].map((item) => <span key={item} className="rounded-md border border-line bg-bg-soft p-2"><Check className="mx-auto mb-1 size-3.5 text-ok" />{item}</span>)}</div><div className="grid grid-cols-2 gap-2"><Botao disabled={!instagram} onClick={() => window.open(`https://instagram.com/${instagram}`, "_blank", "noopener,noreferrer")}><Instagram />Abrir Instagram</Botao><Botao onClick={() => void copiar(mensagem, "DM")}><Copy />Copiar DM</Botao></div></div>
                    ) : audio ? (
                      <div className="grid grid-cols-2 gap-2"><Botao onClick={() => void copiar(mensagem, "Roteiro")}><Copy />Copiar roteiro</Botao><Botao variante="primario" disabled={!whatsapp} onClick={() => abrirWhatsApp(false)}><MessageCircle />Abrir conversa</Botao></div>
                    ) : (
                      <Botao variante="primario" className="w-full" disabled={!whatsapp || pendenteColchetes} onClick={() => abrirWhatsApp(true)}><MessageCircle />Abrir WhatsApp com a mensagem</Botao>
                    )}
                    <Botao className="w-full" disabled={processando} onClick={() => void concluirPasso()}><CheckCircle2 />Feito, agendar próximo</Botao>
                  </section>
                ) : null}
                {!passo.tem_passo ? <p className="rounded-lg border border-line bg-bg-soft p-4 text-center text-[12px] text-muted">Não há um passo ativo agora. Você pode iniciar a cadência no rodapé.</p> : null}
              </div>
            ) : <p className="py-16 text-center text-sm text-muted">Não foi possível carregar os dados deste lead.</p>}
            {lead && !carregando ? <div className="mt-5"><PlaybookDaEtapa organizacaoId={lead.organizacao_id} etapaChave={etapaAtual?.chave} lead={{ nome: lead.nome, empresa: lead.empresa, segmento: lead.segmento }} /></div> : null}
          </div>

          {tipoAcao === "cadencia" && !proximoPasso && !concluido ? (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
              {ativa ? (
                <><Botao variante="fantasma" disabled={processando} onClick={() => void acaoSimples("respondeu")}>Lead respondeu</Botao><div className="w-[132px]"><Selecao valor="" aoMudar={(valor) => void adiar(Number(valor))} placeholder="Adiar" tamanho="sm" opcoes={[{ valor: "15", rotulo: "15 min" }, { valor: "60", rotulo: "1 hora" }, { valor: "180", rotulo: "3 horas" }, { valor: String(minutosAteAmanha8()), rotulo: "Amanhã às 8h" }]} /></div><Botao variante="fantasma" disabled={processando} onClick={() => void acaoSimples(passo?.cadencia_status === "pausada" ? "retomar" : "pausar")}>{passo?.cadencia_status === "pausada" ? <Play /> : <Pause />}{passo?.cadencia_status === "pausada" ? "Retomar" : "Pausar"}</Botao></>
              ) : <Botao variante="primario" disabled={processando || !leadId} onClick={() => void acaoSimples("iniciar")}><Play />Iniciar cadência</Botao>}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function BlocoProximoPasso({
  processando, atalho, data, nota, aoAtalho, aoData, aoNota,
  aoAgendarReuniao, aoAgendarRetorno, aoMover, opcoesMover, aoFinalizar,
}: {
  leadId: string;
  processando: boolean;
  atalho: string;
  data: string;
  nota: string;
  aoAtalho: (valor: string) => void;
  aoData: (valor: string) => void;
  aoNota: (valor: string) => void;
  aoAgendarReuniao: () => void;
  aoAgendarRetorno: () => void;
  aoMover?: (chave: string) => void;
  opcoesMover: { valor: string; rotulo: string }[];
  aoFinalizar: () => void;
}) {
  return (
    <section className="space-y-4 rounded-lg border border-ok/30 bg-ok/5 p-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-ok"><CheckCircle2 className="size-4" />Próximo passo</p>
      <Botao className="w-full" variante="primario" onClick={aoAgendarReuniao}><CalendarDays />Agendar reunião</Botao>
      <div className="rounded-lg border border-line bg-bg-card p-3">
        <p className="label-secao mb-3">Agendar retorno</p>
        <Selecao valor={atalho} aoMudar={aoAtalho} aria-label="Atalho do retorno" opcoes={[{ valor: "2h", rotulo: "Em 2 h" }, { valor: "amanha", rotulo: "Amanhã 9h" }, { valor: "2dias", rotulo: "Em 2 dias 9h" }, { valor: "segunda", rotulo: "Próxima segunda 9h" }, { valor: "custom", rotulo: "Escolher data e hora" }]} />
        {atalho === "custom" ? <Entrada aria-label="Data e hora do retorno" type="datetime-local" className="mt-2" value={data} onChange={(event) => aoData(event.target.value)} /> : null}
        <AreaTexto aria-label="Nota do retorno" rows={2} className="mt-2" value={nota} onChange={(event) => aoNota(event.target.value)} placeholder="Nota do retorno, opcional" />
        <Botao className="mt-2 w-full" disabled={processando} onClick={aoAgendarRetorno}><Phone />Agendar retorno</Botao>
      </div>
      {aoMover ? <Selecao valor="" aoMudar={aoMover} placeholder="Mover para…" aria-label="Mover para a próxima etapa" opcoes={opcoesMover} /> : null}
      <Botao variante="fantasma" className="w-full" disabled={processando} onClick={aoFinalizar}>Sem próximo contato</Botao>
    </section>
  );
}

export function horarioRetorno(atalho: string, personalizado: string, agora = new Date()) {
  if (atalho === "custom") {
    if (!personalizado) return null;
    const data = new Date(`${personalizado}:00-03:00`);
    return Number.isFinite(data.getTime()) ? data.toISOString() : null;
  }
  if (atalho === "2h") return new Date(agora.getTime() + 2 * 60 * 60_000).toISOString();
  const dias = atalho === "2dias" ? 2 : 1;
  const base = new Date(`${diaFortaleza(agora)}T12:00:00.000Z`);
  if (atalho === "segunda") {
    const semana = base.getUTCDay();
    const ateSegunda = ((8 - semana) % 7) || 7;
    base.setUTCDate(base.getUTCDate() + ateSegunda);
  } else base.setUTCDate(base.getUTCDate() + dias);
  return new Date(`${base.toISOString().slice(0, 10)}T09:00:00.000-03:00`).toISOString();
}

export function textoConfirmacaoReuniao(nome: string, inicio: string, agora = new Date()) {
  const dia = diaFortaleza(inicio);
  const hoje = diaFortaleza(agora);
  const amanha = new Date(`${hoje}T12:00:00.000Z`);
  amanha.setUTCDate(amanha.getUTCDate() + 1);
  const quando = dia === hoje ? "hoje" : dia === amanha.toISOString().slice(0, 10) ? "amanhã" : dataBr(inicio).slice(0, 5);
  return `Oi, ${nome.trim().split(/\s+/)[0] || nome}! Passando para confirmar nossa reunião ${quando} às ${horaBr(inicio)}. Posso confirmar?`;
}

function AlertaSemCanal({ texto }: { texto: string }) {
  return <p className="flex items-start gap-2 rounded-md border border-warn/30 bg-warn/5 p-3 text-[11px] leading-relaxed text-warn"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{texto}</p>;
}
