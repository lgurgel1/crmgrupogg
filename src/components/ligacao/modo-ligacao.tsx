import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Loader2, Phone, PhoneOff, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Empresa } from "@/lib/empresa";
import type { Closer, Etapa, Lead, LeadCompleto } from "@/lib/crm/tipos";
import type { Json } from "@/types/database";
import type { DocPlaybook } from "@/lib/playbook";
import { carregarDocumentosLigacao } from "@/lib/playbook-dados";
import {
  dividirEtapas, faixaInicial, introducaoRoteiro, gerarResumo, lerBant, preencherLigacao, secaoDoDocumento, type Bant,
} from "@/lib/modo-ligacao";
import { MOTIVOS_PERDA } from "@/lib/funil";
import { linkWhatsApp, cn, formatarTelefone } from "@/lib/utils";
import { Markdown } from "@/components/playbook/markdown";
import { SeloEmpresa } from "@/components/crm/selo-empresa";
import { DialogoTransicao, type DadosTransicao } from "@/components/crm/dialogo-transicao";
import { CamposEtapa, Chips } from "@/components/ligacao/campos-etapa";
import { Botao } from "@/components/ui/botao";
import { AreaTexto, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";
import { Dialogo } from "@/components/ui/dialogo";
import { CamposRetorno, salvarRetorno } from "@/components/cadencia/retorno";
import type { ValorRetorno } from "@/lib/retorno";

const CHAVE_SEU_NOME = "gg-seu-nome-roteiros";
const SLUG_NO_SHOW = "evitar-no-show";
const SLUG_COMPARECIMENTO = "comparecimento-85";
const fmt = (opcoes: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", ...opcoes });

type Reuniao = { inicio: string; closerId: string | null; closerNome: string };
type Resultado = "reuniao" | "retorno" | "sem_interesse" | "nao_qualificado";

export function ModoLigacao({ leadId, origem, roteiro, empresas }: { leadId: string; origem?: string | undefined; roteiro?: string | undefined; empresas: Empresa[] }) {
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [erro, setErro] = useState(false);
  const [docs, setDocs] = useState<DocPlaybook[]>([]);
  const [closers, setClosers] = useState<Closer[]>([]);
  const [etapaReuniao, setEtapaReuniao] = useState<Etapa | null>(null);
  const [meuCloser, setMeuCloser] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | undefined>(roteiro);
  const [indice, setIndice] = useState(0);
  const [bant, setBant] = useState<Bant>({});
  const [seuNome, setSeuNome] = useState("");
  const [reuniao, setReuniao] = useState<Reuniao | null>(null);
  const [agendando, setAgendando] = useState(false);
  const [salvandoAgenda, setSalvandoAgenda] = useState(false);
  const [hesitou, setHesitou] = useState(false);
  const [encerrar, setEncerrar] = useState<Resultado | null | "aberto">(null);
  const [gaveta, setGaveta] = useState(false);
  const [inicio] = useState(() => Date.now());
  const [agora, setAgora] = useState(() => Date.now());
  const bantRef = useRef<Bant>({});
  const salvoRef = useRef("{}");

  // carrega lead, roteiros, closers e reunião já marcada
  useEffect(() => {
    let vivo = true;
    void (async () => {
      try {
        const db = supabaseBrowser();
        const { data: dadosLead, error } = await db.from("leads_lustro").select("*").eq("id", leadId).maybeSingle();
        if (error || !dadosLead) throw error ?? new Error("Lead não encontrado");
        const org = dadosLead.organizacao_id ?? "";
        const [documentos, rClosers, rEtapas, usuario, rReuniao] = await Promise.all([
          carregarDocumentosLigacao(org, [SLUG_NO_SHOW, SLUG_COMPARECIMENTO]),
          db.from("closers_lustro").select("*").eq("ativo", true).order("nome"),
          db.from("etapas_lustro").select("*").eq("funil_id", dadosLead.funil_id).eq("chave", "reuniao_agendada").maybeSingle(),
          db.auth.getUser(),
          db.from("reunioes_lustro").select("inicio, closer_id").eq("lead_id", leadId).eq("status", "agendada").order("inicio", { ascending: false }).limit(1).maybeSingle(),
        ]);
        if (!vivo) return;
        const listaClosers = (rClosers.data ?? []).filter((c) => !c.organizacao_id || c.organizacao_id === org);
        const email = usuario.data.user?.email?.toLowerCase();
        const meu = listaClosers.find((c) => c.email?.toLowerCase() === email)?.id ?? null;
        const inicial = lerBant(dadosLead.bant);
        if (!inicial.faturamento) {
          const faixa = faixaInicial(dadosLead.faturamento_faixa);
          if (faixa) inicial.faturamento = faixa;
        }
        setLead(dadosLead);
        setDocs(documentos);
        setClosers(listaClosers);
        setEtapaReuniao(rEtapas.data ?? null);
        setMeuCloser(meu);
        setBant(inicial);
        bantRef.current = inicial;
        salvoRef.current = JSON.stringify(lerBant(dadosLead.bant));
        if (rReuniao.data) {
          setReuniao({ inicio: rReuniao.data.inicio, closerId: rReuniao.data.closer_id, closerNome: listaClosers.find((c) => c.id === rReuniao.data?.closer_id)?.nome ?? "" });
        }
        setSlug((atual) => (atual && documentos.some((d) => d.slug === atual && d.modo_ligacao) ? atual : documentos.find((d) => d.slug === "playbook-sdr")?.slug ?? documentos.find((d) => d.modo_ligacao)?.slug));
      } catch {
        if (vivo) setErro(true);
      }
    })();
    try { setSeuNome(localStorage.getItem(CHAVE_SEU_NOME) ?? ""); } catch { /* sem armazenamento */ }
    return () => { vivo = false; };
  }, [leadId]);

  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t); }, []);

  const salvar = useCallback(async (resumo?: string) => {
    const texto = JSON.stringify(bantRef.current);
    if (resumo === undefined && texto === salvoRef.current) return true;
    const { error } = await supabaseBrowser().rpc("salvar_qualificacao_lustro", {
      p_lead_id: leadId,
      p_bant: bantRef.current as Json,
      ...(resumo !== undefined ? { p_resumo: resumo } : {}),
    });
    if (error) { toast.error("Não foi possível salvar as respostas.", { description: error.message }); return false; }
    salvoRef.current = texto;
    return true;
  }, [leadId]);

  // salva a cada 5 segundos, ao trocar de etapa e ao fechar a tela
  useEffect(() => {
    if (!lead) return;
    const t = setInterval(() => void salvar(), 5000);
    const aoSair = () => void salvar();
    window.addEventListener("beforeunload", aoSair);
    return () => { clearInterval(t); window.removeEventListener("beforeunload", aoSair); void salvar(); };
  }, [lead, salvar]);

  const definir = useCallback((patch: Partial<Bant>) => {
    setBant((atual) => { const novo = { ...atual, ...patch }; bantRef.current = novo; return novo; });
  }, []);

  const doc = docs.find((d) => d.slug === slug);
  const noShow = docs.find((d) => d.slug === SLUG_NO_SHOW);
  const comparecimento = docs.find((d) => d.slug === SLUG_COMPARECIMENTO);
  const etapas = useMemo(() => (doc ? dividirEtapas(doc.conteudo_md) : []), [doc]);
  const etapa = etapas[Math.min(indice, Math.max(etapas.length - 1, 0))];

  const irPara = useCallback((i: number) => {
    void salvar();
    setIndice(Math.max(0, Math.min(i, etapas.length - 1)));
    window.scrollTo({ top: 0 });
  }, [etapas.length, salvar]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.closest("input, textarea, select, [contenteditable=true], [role=dialog]"))) return;
      if (e.key === "ArrowRight") irPara(indice + 1);
      if (e.key === "ArrowLeft") irPara(indice - 1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, irPara]);

  // pré-seleciona "Eu mesmo" quando o closer da reunião é o próprio usuário
  useEffect(() => {
    if (etapa?.chave === "blindar" && !bantRef.current.quem_conduz && reuniao) {
      definir({ quem_conduz: reuniao.closerId && reuniao.closerId === meuCloser ? "eu" : "especialista" });
    }
  }, [etapa?.chave, reuniao, meuCloser, definir]);

  if (erro) return <Tela><p className="p-10 text-center text-[13px] text-muted">Não foi possível abrir este lead. Confira se ele pertence à empresa selecionada.</p></Tela>;
  if (!lead) return <Tela><p className="flex items-center justify-center gap-2 p-10 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />Abrindo o Modo ligação</p></Tela>;

  const empresa = empresas.find((e) => e.id === lead.organizacao_id);
  const whats = linkWhatsApp(lead.telefone);
  const segundos = Math.floor((agora - inicio) / 1000);
  const cronometro = `${String(Math.floor(segundos / 60)).padStart(2, "0")}:${String(segundos % 60).padStart(2, "0")}`;
  const dia = reuniao ? fmt({ day: "2-digit", month: "2-digit" }).format(new Date(reuniao.inicio)) : undefined;
  const horario = reuniao ? fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(reuniao.inicio)) : undefined;
  const reuniaoTexto = reuniao ? `Reunião marcada: ${dia} às ${horario}${reuniao.closerNome ? ` com ${reuniao.closerNome}` : ""}` : null;
  const ctx = { lead: { nome: lead.nome, empresa: lead.empresa, segmento: lead.segmento }, seuNome, dia, horario, especialista: reuniao?.closerNome };

  const intro = doc ? introducaoRoteiro(doc.conteudo_md) : "";
  const roteiros = docs.filter((d) => d.modo_ligacao);
  let conteudo = etapa?.md ?? "";
  if (etapa?.chave === "blindar" && bant.quem_conduz === "eu" && noShow) conteudo = secaoDoDocumento(noShow.conteudo_md, "Versão 2") || conteudo;
  if (etapa?.chave === "blindar" && hesitou && noShow) conteudo += `\n\n${secaoDoDocumento(noShow.conteudo_md, "Se o lead hesitar")}`;

  async function agendar(dados: DadosTransicao) {
    if (dados.tipo !== "reuniao_agendada" || salvandoAgenda) return;
    setSalvandoAgenda(true);
    try {
      const ini = new Date(`${dados.data}T${dados.hora}:00-03:00`);
      if (!Number.isFinite(ini.getTime()) || !dados.closerId) throw new Error("Informe data, hora e closer válidos.");
      const { error } = await supabaseBrowser().rpc("agendar_reuniao_lustro", {
        p_lead_id: leadId, p_closer_id: dados.closerId, p_inicio: ini.toISOString(), p_fim: new Date(ini.getTime() + dados.duracao * 60_000).toISOString(),
      });
      if (error) throw error;
      setReuniao({ inicio: ini.toISOString(), closerId: dados.closerId, closerNome: closers.find((c) => c.id === dados.closerId)?.nome ?? "" });
      if (!bantRef.current.quem_conduz || dados.closerId === meuCloser) definir({ quem_conduz: dados.closerId === meuCloser ? "eu" : "especialista" });
      setAgendando(false);
      toast.success("Reunião agendada.");
    } catch (e) {
      toast.error("Não foi possível agendar.", { description: e instanceof Error ? e.message : "Tente novamente." });
    } finally { setSalvandoAgenda(false); }
  }

  const leadDialogo = { ...lead, ligacoes_total: 0, ligacoes_atendidas: 0, etiquetas: [], ultima_interacao: null, acoes_cadencia: [], reuniao_atual: null } as LeadCompleto;

  return (
    <Tela>
      {/* topo fixo */}
      <header className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-[17px] font-bold">{lead.nome}</h1>
              <SeloEmpresa empresa={empresa} />
              {lead.segmento ? <span className="text-[12px] text-muted">{lead.segmento}</span> : null}
            </div>
            <p className="mt-0.5 text-[12px] text-muted">{lead.telefone ? formatarTelefone(lead.telefone) : "Sem telefone"}</p>
          </div>
          <Botao variante="primario" disabled={!whats} onClick={() => whats && window.open(whats, "_blank", "noopener,noreferrer")}><Phone />Ligar no WhatsApp</Botao>
          <span className="num inline-flex items-center gap-1.5 rounded-md border border-line bg-bg-soft px-2.5 py-1.5 text-[13px] font-semibold" aria-label="Tempo de ligação"><Timer className="size-4 text-red" />{cronometro}</span>
          {roteiros.length > 1 ? (
            <div className="w-[230px]">
              <Selecao aria-label="Roteiro" valor={slug ?? ""} aoMudar={(v) => { void salvar(); setSlug(v); setIndice(0); }} opcoes={roteiros.map((d) => ({ valor: d.slug, rotulo: d.titulo }))} />
            </div>
          ) : doc ? <span className="text-[13px] font-semibold">{doc.titulo}</span> : null}
          <label className="flex items-center gap-2 text-[12px] text-muted">
            Seu nome nos roteiros
            <Entrada className="h-8 w-32" value={seuNome} placeholder="Seu nome" onChange={(e) => { setSeuNome(e.target.value); try { localStorage.setItem(CHAVE_SEU_NOME, e.target.value); } catch { /* ok */ } }} />
          </label>
          <button type="button" aria-label="Sair do Modo ligação" onClick={() => setEncerrar("aberto")} className="rounded-md p-1.5 text-muted hover:bg-bg-soft hover:text-text"><X className="size-5" /></button>
        </div>
        {etapas.length ? (
          <nav aria-label="Etapas da ligação" className="rolagem-fina flex gap-1 overflow-x-auto px-4 pb-3 md:px-6">
            {etapas.map((e, i) => (
              <button key={`${e.chave}-${i}`} type="button" onClick={() => irPara(i)} aria-current={i === indice ? "step" : undefined}
                className={cn("min-w-[92px] flex-1 border-t-[3px] pt-1.5 text-left text-[11px] whitespace-nowrap transition-colors",
                  i < indice ? "border-red/60 text-muted" : i === indice ? "border-red font-semibold text-text" : "border-line text-dim hover:text-muted")}>
                {i + 1}. {e.nome}
              </button>
            ))}
          </nav>
        ) : null}
      </header>

      {!doc ? (
        <p className="p-10 text-center text-[13px] text-muted">Nenhum roteiro de ligação disponível para esta empresa.</p>
      ) : !etapa ? (
        <p className="p-10 text-center text-[13px] text-muted">Este roteiro não tem etapas marcadas.</p>
      ) : (
        <main className="grid flex-1 gap-6 px-4 py-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label="O que falar" className="min-w-0">
            <p className="label-secao mb-3">O que falar</p>
            {etapa.chave === "blindar" ? (
              <div className="mb-4">
                <Chips rotulo="Quem vai conduzir a reunião?" opcoes={[{ valor: "especialista" as const, rotulo: "Outro especialista" }, { valor: "eu" as const, rotulo: "Eu mesmo" }]} valor={bant.quem_conduz} aoMudar={(v) => definir({ quem_conduz: v })} />
              </div>
            ) : null}
            {etapa.chave === "posicionamento" && bant.acima_minimo === false ? (
              <p className="mb-4 rounded-lg border border-red/40 bg-red/5 p-3 text-[13px] font-semibold">Faturamento abaixo do mínimo: siga o trecho "Se o faturamento for abaixo de…".</p>
            ) : null}
            {intro ? (
              <details className="mb-4 rounded-[8px] border border-line bg-bg-soft p-4">
                <summary className="cursor-pointer text-[13px] font-semibold">Sobre este roteiro</summary>
                <div className="mt-3"><Markdown md={preencherLigacao(intro, ctx)} cor={empresa?.cor ?? "#F97316"} /></div>
              </details>
            ) : null}
            <div className="rounded-[8px] border border-line bg-bg-card p-5">
              <Markdown md={preencherLigacao(conteudo, ctx)} cor={empresa?.cor ?? "#F97316"} />
            </div>
          </section>
          <aside aria-label="Respostas" className="min-w-0">
            <p className="label-secao mb-3">Respostas</p>
            <div className="rounded-[8px] border border-line bg-bg-card p-4">
              <CamposEtapa chave={etapa.chave} bant={bant} definir={definir} reuniaoTexto={reuniaoTexto}
                aoAgendar={() => setAgendando(true)} aoHesitou={() => { setHesitou(true); setAgendando(true); }}
                aoAgoraNao={() => setEncerrar("retorno")} aoAbrirComparecimento={() => setGaveta(true)} />
            </div>
          </aside>
        </main>
      )}

      <footer className="sticky bottom-0 mt-auto flex items-center gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur md:px-6">
        <Botao disabled={indice === 0} onClick={() => irPara(indice - 1)}><ArrowLeft />Anterior</Botao>
        <Botao variante="primario" disabled={indice >= etapas.length - 1} onClick={() => irPara(indice + 1)}>Próximo<ArrowRight /></Botao>
        <span className="flex-1" />
        <Botao variante="perigo" onClick={() => setEncerrar("aberto")}><PhoneOff />Encerrar ligação</Botao>
      </footer>

      {agendando ? (
        <DialogoTransicao aberto chave="reuniao_agendada" lead={leadDialogo} etapa={etapaReuniao} closers={closers} salvando={salvandoAgenda}
          aoConfirmar={(d) => void agendar(d)} aoCancelar={() => setAgendando(false)} aoIrParaBastao={() => setAgendando(false)} />
      ) : null}

      {encerrar ? (
        <DialogoEncerrar
          inicial={encerrar === "aberto" ? null : encerrar}
          temReuniao={Boolean(reuniao)}
          resumoInicial={gerarResumo(bant)}
          aoCancelar={() => setEncerrar(null)}
          aoSalvar={async (resultado, resumo, extra) => {
            if (!(await salvar(resumo))) return false;
            const db = supabaseBrowser();
            if (origem !== "fila") {
              const r = await db.rpc("cadencia_registrar_ligacao", { p_lead_id: leadId, p_atendeu: true, p_descricao: "Ligação pelo Modo ligação" });
              if (r.error) { toast.error("Não foi possível registrar a ligação.", { description: r.error.message }); return false; }
            }
            if (resultado === "retorno") {
              if (!extra.retorno || !(await salvarRetorno(leadId, extra.retorno))) return false;
              void navigate({ to: "/crm" });
              return true;
            }
            const r = resultado === "sem_interesse"
                ? await db.rpc("mover_lead_etapa", { p_lead_id: leadId, p_etapa_chave: "perdido", p_motivo: extra.motivo ?? "" })
                : resultado === "nao_qualificado"
                  ? await db.rpc("mover_lead_etapa", { p_lead_id: leadId, p_etapa_chave: "futuro_contato", ...(extra.data ? { p_proximo_contato: extra.data } : {}) })
                  : { error: null };
            if (r.error) { toast.error("Não foi possível concluir.", { description: r.error.message }); return false; }
            toast.success("Ligação encerrada e qualificação salva.");
            void navigate({ to: "/crm" });
            return true;
          }}
        />
      ) : null}

      <Dialog.Root open={gaveta} onOpenChange={setGaveta}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/50" />
          <Dialog.Content className="rolagem-fina fixed top-0 right-0 z-[70] h-full w-[min(560px,100vw)] overflow-y-auto border-l border-line bg-bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="font-display text-[16px] font-bold">{comparecimento?.titulo ?? "Como ter 85% de comparecimento"}</Dialog.Title>
              <Dialog.Close aria-label="Fechar" className="rounded p-1 text-muted hover:text-text"><X className="size-4" /></Dialog.Close>
            </div>
            {comparecimento ? <Markdown md={preencherLigacao(comparecimento.conteudo_md, ctx)} cor={empresa?.cor ?? "#F97316"} /> : <p className="text-[13px] text-muted">Documento não encontrado nesta empresa.</p>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Tela>
  );
}

function Tela({ children }: { children: React.ReactNode }) {
  // portal: a tela do painel tem animação (transform), que prenderia o "fixed" dentro dela
  return createPortal(<div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-bg">{children}</div>, document.body);
}

type Extra = { retorno?: ValorRetorno; motivo?: string; data?: string };

function DialogoEncerrar({ inicial, temReuniao, resumoInicial, aoCancelar, aoSalvar }: {
  inicial: Resultado | null;
  temReuniao: boolean;
  resumoInicial: string;
  aoCancelar: () => void;
  aoSalvar: (resultado: Resultado, resumo: string, extra: Extra) => Promise<boolean>;
}) {
  const [resultado, setResultado] = useState<Resultado | null>(inicial ?? (temReuniao ? "reuniao" : null));
  const [resumo, setResumo] = useState(resumoInicial);
  const [retorno, setRetorno] = useState<ValorRetorno>({ data: "", hora: "", nota: "" });
  const [motivo, setMotivo] = useState("");
  const [data, setData] = useState("");
  const [salvando, setSalvando] = useState(false);

  const opcoes: { valor: Resultado; rotulo: string }[] = [
    ...(temReuniao ? [{ valor: "reuniao" as const, rotulo: "Reunião agendada" }] : []),
    { valor: "retorno", rotulo: "Agendar retorno" },
    { valor: "sem_interesse", rotulo: "Sem interesse" },
    { valor: "nao_qualificado", rotulo: "Não qualificado agora" },
  ];
  const valido = resultado !== null && (resultado !== "sem_interesse" || motivo.trim() !== "") && (resultado !== "retorno" || (retorno.data !== "" && retorno.hora !== ""));

  async function salvar() {
    if (!resultado || !valido) return;
    setSalvando(true);
    const ok = await aoSalvar(resultado, resumo.trim(), { retorno, motivo: motivo.trim(), data });
    if (!ok) setSalvando(false);
  }

  return (
    <Dialogo aberto aoFechar={aoCancelar} titulo="Encerrar ligação" descricao="Escolha o resultado e revise o resumo para o closer." largura={540}
      rodape={<div className="flex justify-end gap-2"><Botao onClick={aoCancelar}>Voltar à ligação</Botao><Botao variante="primario" disabled={!valido || salvando} onClick={() => void salvar()}>{salvando ? <Loader2 className="animate-spin" /> : null}Salvar e encerrar</Botao></div>}>
      <div className="space-y-4">
        <Chips rotulo="Resultado" opcoes={opcoes} valor={resultado ?? undefined} aoMudar={setResultado} />
        {resultado === "retorno" ? (
          <div className="rounded-lg border border-line bg-bg-soft p-3">
            <p className="mb-3 text-[13px] font-semibold">Quando ligar de novo?</p>
            <CamposRetorno valor={retorno} aoMudar={setRetorno} />
          </div>
        ) : null}
        {resultado === "sem_interesse" ? (
          <div className="space-y-2 rounded-lg border border-line bg-bg-soft p-3">
            <div className="flex flex-wrap gap-1.5">{MOTIVOS_PERDA.map((m) => <button key={m} type="button" onClick={() => setMotivo(m)} className={cn("rounded-full border px-3 py-1 text-[12px]", motivo === m ? "border-red bg-red/15 text-text" : "border-line text-muted")}>{m}</button>)}</div>
            <Entrada aria-label="Motivo" placeholder="Motivo (obrigatório)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>
        ) : null}
        {resultado === "nao_qualificado" ? (
          <label className="block rounded-lg border border-line bg-bg-soft p-3 text-[12px] font-semibold">Retomar o contato em (opcional)<Entrada className="mt-1.5" type="date" value={data} onChange={(e) => setData(e.target.value)} /></label>
        ) : null}
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-semibold">Resumo para o closer</span>
          <AreaTexto rows={6} value={resumo} onChange={(e) => setResumo(e.target.value)} />
        </label>
      </div>
    </Dialogo>
  );
}
