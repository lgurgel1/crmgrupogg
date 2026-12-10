import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarCheck, CalendarClock, Clock, Hourglass, Loader2, Phone, ThumbsDown } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Closer, Etapa, Lead, LeadCompleto } from "@/lib/crm/tipos";
import type { DocPlaybook } from "@/lib/playbook";
import { carregarDocumentosLigacao } from "@/lib/playbook-dados";
import { preencherLigacao, secaoDoDocumento } from "@/lib/modo-ligacao";
import type { ValorRetorno } from "@/lib/retorno";
import { DialogoTransicao, type DadosTransicao } from "@/components/crm/dialogo-transicao";
import { Markdown } from "@/components/playbook/markdown";
import { CamposRetorno, Janela, salvarRetorno } from "@/components/cadencia/retorno";
import { Botao } from "@/components/ui/botao";
import { Entrada } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

const MOTIVOS = ["Sem verba", "Sem interesse", "Fechou com outro", "Fora do perfil"];
const SLUG_NO_SHOW = "evitar-no-show";
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", ...o });

type Passo = "escolha" | "retorno" | "pensar" | "perdido" | "futuro" | "reuniao" | "blindar" | "sair";
type Contexto = { lead: Lead; closers: Closer[]; etapaReuniao: Etapa | null; meuCloser: string | null; noShow: DocPlaybook | undefined };

/** "Como terminou a ligação?": obrigatório depois de "Atendeu". */
export function ResultadoLigacao({ leadId, aoFechar }: { leadId: string; aoFechar: () => void }) {
  const [passo, setPasso] = useState<Passo>("escolha");
  const [anterior, setAnterior] = useState<Passo>("escolha");
  const [ctx, setCtx] = useState<Contexto | null>(null);
  const [retorno, setRetorno] = useState<ValorRetorno>({ data: "", hora: "", nota: "" });
  const [motivo, setMotivo] = useState("");
  const [dataFuturo, setDataFuturo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [reuniao, setReuniao] = useState<{ inicio: string; closerId: string } | null>(null);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const db = supabaseBrowser();
      const { data: lead } = await db.from("leads_lustro").select("*").eq("id", leadId).maybeSingle();
      if (!lead || !vivo) return;
      const org = lead.organizacao_id ?? "";
      const [rClosers, rEtapa, usuario, docs] = await Promise.all([
        db.from("closers_lustro").select("*").eq("ativo", true).order("nome"),
        db.from("etapas_lustro").select("*").eq("funil_id", lead.funil_id).eq("chave", "reuniao_agendada").maybeSingle(),
        db.auth.getUser(),
        carregarDocumentosLigacao(org, [SLUG_NO_SHOW]).catch(() => [] as DocPlaybook[]),
      ]);
      if (!vivo) return;
      const closers = (rClosers.data ?? []).filter((c) => !c.organizacao_id || c.organizacao_id === org);
      const email = usuario.data.user?.email?.toLowerCase();
      setCtx({ lead, closers, etapaReuniao: rEtapa.data ?? null, meuCloser: closers.find((c) => c.email?.toLowerCase() === email)?.id ?? null, noShow: docs.find((d) => d.slug === SLUG_NO_SHOW) });
    })();
    return () => { vivo = false; };
  }, [leadId]);

  function pedirSaida() { if (passo === "blindar") aoFechar(); else { setAnterior(passo); setPasso("sair"); } }

  async function concluir(acao: () => Promise<boolean>) {
    setSalvando(true);
    const ok = await acao();
    setSalvando(false);
    if (ok) aoFechar();
  }

  async function mover(chave: "perdido" | "futuro_contato") {
    const { error } = await supabaseBrowser().rpc("mover_lead_etapa", chave === "perdido"
      ? { p_lead_id: leadId, p_etapa_chave: "perdido", p_motivo: motivo.trim() }
      : { p_lead_id: leadId, p_etapa_chave: "futuro_contato", ...(dataFuturo ? { p_proximo_contato: dataFuturo } : {}) });
    if (error) { toast.error("Não foi possível mover o lead.", { description: error.message }); return false; }
    toast.success(chave === "perdido" ? "Lead movido para Perdido." : "Lead guardado em Futuro contato.");
    return true;
  }

  async function agendar(d: DadosTransicao) {
    if (d.tipo !== "reuniao_agendada" || salvando) return;
    setSalvando(true);
    try {
      const ini = new Date(`${d.data}T${d.hora}:00-03:00`);
      if (!Number.isFinite(ini.getTime()) || !d.closerId) throw new Error("Informe data, hora e closer válidos.");
      const { error } = await supabaseBrowser().rpc("agendar_reuniao_lustro", {
        p_lead_id: leadId, p_closer_id: d.closerId, p_inicio: ini.toISOString(), p_fim: new Date(ini.getTime() + d.duracao * 60_000).toISOString(),
      });
      if (error) throw error;
      toast.success("Reunião agendada.");
      setReuniao({ inicio: ini.toISOString(), closerId: d.closerId });
      setPasso("blindar");
    } catch (e) {
      toast.error("Não foi possível agendar.", { description: e instanceof Error ? e.message : "Tente novamente." });
    } finally { setSalvando(false); }
  }

  if (passo === "reuniao" && ctx) {
    const leadDialogo = { ...ctx.lead, ligacoes_total: 0, ligacoes_atendidas: 0, etiquetas: [], ultima_interacao: null, acoes_cadencia: [], reuniao_atual: null } as LeadCompleto;
    return <DialogoTransicao aberto chave="reuniao_agendada" lead={leadDialogo} etapa={ctx.etapaReuniao} closers={ctx.closers} salvando={salvando}
      aoConfirmar={(d) => void agendar(d)} aoCancelar={() => setPasso("escolha")} aoIrParaBastao={() => setPasso("escolha")} />;
  }

  if (passo === "blindar" && ctx && reuniao) {
    const eu = reuniao.closerId === ctx.meuCloser;
    const md = ctx.noShow ? (secaoDoDocumento(ctx.noShow.conteudo_md, eu ? "Versão 2" : "Versão 1") || ctx.noShow.conteudo_md) : "";
    const contexto = { lead: { nome: ctx.lead.nome, empresa: ctx.lead.empresa, segmento: ctx.lead.segmento }, dia: fmt({ day: "2-digit", month: "2-digit" }).format(new Date(reuniao.inicio)), horario: fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(reuniao.inicio)), especialista: ctx.closers.find((c) => c.id === reuniao.closerId)?.nome };
    return (
      <Janela titulo="Blindar a reunião" descricao={eu ? "Você mesmo vai conduzir: use a versão “Eu mesmo”." : "Leia antes de desligar para garantir o comparecimento."} largura={620} aoFechar={aoFechar}
        rodape={<Botao variante="primario" onClick={aoFechar}>Concluir</Botao>}>
        {md ? <Markdown md={preencherLigacao(md, contexto)} cor="#F97316" /> : <p className="text-[13px] text-muted">O documento “Evitar no-show” não foi encontrado nesta empresa.</p>}
      </Janela>
    );
  }

  if (passo === "sair") {
    return (
      <Janela titulo="Sair sem registrar o resultado?" descricao="O lead fica com o retorno padrão de amanhã às 9h." aoFechar={() => setPasso(anterior)}
        rodape={<><Botao onClick={() => setPasso(anterior)}>Voltar</Botao><Botao variante="perigo" onClick={aoFechar}>Sair sem registrar</Botao></>}>
        <p className="text-[13px] text-muted">Você pode registrar o resultado depois pelo card ou pela fila.</p>
      </Janela>
    );
  }

  const voltar = <Botao onClick={() => setPasso("escolha")}>Voltar</Botao>;

  if (passo === "retorno" || passo === "pensar") {
    return (
      <Janela titulo="Quando ligar de novo?" aoFechar={pedirSaida} bloquear
        rodape={<>{voltar}<Botao variante="primario" disabled={salvando || !retorno.data || !retorno.hora} onClick={() => void concluir(() => salvarRetorno(leadId, retorno))}>{salvando ? <Loader2 className="animate-spin" /> : null}Agendar retorno</Botao></>}>
        <CamposRetorno valor={retorno} aoMudar={setRetorno} />
      </Janela>
    );
  }

  if (passo === "perdido") {
    return (
      <Janela titulo="Sem interesse" descricao="O motivo fica no histórico do lead." aoFechar={pedirSaida} bloquear
        rodape={<>{voltar}<Botao variante="perigo" disabled={salvando || !motivo.trim()} onClick={() => void concluir(() => mover("perdido"))}>Marcar como perdido</Botao></>}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{MOTIVOS.map((m) => <button key={m} type="button" onClick={() => setMotivo(m)} className={cn("rounded-full border px-3 py-1 text-[12px]", motivo === m ? "border-red bg-red/15 text-text" : "border-line text-muted")}>{m}</button>)}</div>
          <Entrada aria-label="Motivo" placeholder="Ou escreva o motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
      </Janela>
    );
  }

  if (passo === "futuro") {
    return (
      <Janela titulo="Não é o momento" descricao="O lead vai para Futuro contato." aoFechar={pedirSaida} bloquear
        rodape={<>{voltar}<Botao variante="primario" disabled={salvando} onClick={() => void concluir(() => mover("futuro_contato"))}>Guardar para futuro contato</Botao></>}>
        <label className="block text-[12px] font-semibold">Retomar o contato em (opcional)<Entrada className="mt-1.5" type="date" value={dataFuturo} onChange={(e) => setDataFuturo(e.target.value)} /></label>
      </Janela>
    );
  }

  const opcoes: { id: Passo; rotulo: string; icone: React.ReactNode; acao?: () => void }[] = [
    { id: "reuniao", rotulo: "Marcou reunião", icone: <CalendarCheck className="size-5 text-ok" /> },
    { id: "retorno", rotulo: "Pediu para ligar em outro horário", icone: <CalendarClock className="size-5 text-red" />, acao: () => setRetorno({ data: "", hora: "", nota: "" }) },
    { id: "pensar", rotulo: "Vai pensar / retomar depois", icone: <Hourglass className="size-5 text-warn" />, acao: () => setRetorno({ data: "", hora: "", nota: "Retomar conversa" }) },
    { id: "perdido", rotulo: "Sem interesse", icone: <ThumbsDown className="size-5 text-red" /> },
    { id: "futuro", rotulo: "Não é o momento (futuro contato)", icone: <Clock className="size-5 text-muted" /> },
  ];

  return (
    <Janela titulo="Como terminou a ligação?" descricao={ctx?.lead.nome} aoFechar={pedirSaida} bloquear>
      <div className="grid gap-2">
        {opcoes.map((o) => (
          <button key={o.id} type="button" disabled={o.id === "reuniao" && !ctx} onClick={() => { o.acao?.(); setPasso(o.id); }}
            className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-bg-soft px-4 text-left text-[14px] font-semibold transition-colors hover:border-line-forte hover:bg-bg disabled:opacity-50">
            {o.icone}{o.rotulo}
          </button>
        ))}
        <Link to="/ligacao/$leadId" params={{ leadId }} search={{ origem: "fila" }} onClick={aoFechar}
          className="mt-1 inline-flex items-center justify-center gap-2 text-[12px] text-muted underline-offset-2 hover:text-text hover:underline">
          <Phone className="size-3.5" />Ainda na ligação? Abrir roteiro
        </Link>
      </div>
    </Janela>
  );
}
