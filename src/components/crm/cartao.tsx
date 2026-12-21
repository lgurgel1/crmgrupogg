import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { reuniaoBlindada } from "@/lib/modo-ligacao";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarPlus, MessageSquarePlus, Phone, ShieldCheck } from "lucide-react";
import { COR_NIVEL, corDaCategoria, envelhecimento, rotuloDisposicao, textoEnvelhecimento } from "@/lib/funil";
import type { Closer, Etapa, Faixa, LeadCompleto, Regra } from "@/lib/crm/tipos";
import { SeletorResponsavel } from "@/components/crm/seletor-responsavel";
import type { Empresa } from "@/lib/empresa";
import { SeloEmpresa } from "@/components/crm/selo-empresa";
import { InfoCadencia } from "@/components/crm/info-cadencia";
import { MenuMoverLead } from "@/components/crm/menu-mover-lead";
import { abrirSeletorRetorno } from "@/lib/fluxo-ligacao";
import { ETAPAS_COM_RETORNO, valorInicialRetorno } from "@/lib/retorno";
import { disposicaoSeAplica, pontosDoFaturamento } from "@/lib/crm/pontuacao";
import { QuadradoCategoria } from "@/components/ui/selo";
import { dataBr, hoje } from "@/lib/operacao";
import { arrobaInstagram, cn, formatarMoeda, lerNumero, linkWhatsApp } from "@/lib/utils";

export function Cartao({
  lead,
  etapa,
  etapasFunil,
  empresas,
  faixas,
  regras,
  selecionado,
  aoSelecionar,
  aoMover,
  aoCadencia,
  aoAbrir,
  aoSalvarValor,
  aoAgendar,
  aoAnotar,
  aoApagar,
  closers = [],
  aoDefinirCloser,
  arrastavel = true,
}: {
  lead: LeadCompleto;
  etapa: Etapa | undefined;
  etapasFunil: Etapa[];
  empresas: Empresa[];
  faixas: Faixa[];
  regras: Regra[];
  selecionado: boolean;
  aoSelecionar: () => void;
  aoMover: (chave: string) => void;
  aoCadencia: (acao: "iniciar" | "retomar") => void;
  aoAbrir: () => void;
  aoSalvarValor: (valor: number | null) => void;
  aoAgendar: () => void;
  aoAnotar: () => void;
  aoApagar?: () => void;
  closers?: Closer[];
  aoDefinirCloser?: (closerId: string | null) => void;
  arrastavel?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lead.id, disabled: !arrastavel });
  const navigate = useNavigate();
  const origem = useRef<{ x: number; y: number } | null>(null);
  const cor = corDaCategoria(lead.categoria, faixas);
  const disposicao = rotuloDisposicao(lead.disposicao);
  const aplicaDisposicao = disposicaoSeAplica(pontosDoFaturamento(regras, lead.faturamento_faixa));
  const idade = envelhecimento(lead.etapa_alterada_em, etapa);
  const whats = linkWhatsApp(lead.telefone);
  const arroba = arrobaInstagram(lead.instagram);
  const semAcao = lead.acoes_cadencia.length === 0;
  const podeIniciar = semAcao && (etapa?.chave === "novo" || etapa?.chave === "tentando_contato") && lead.cadencia_status !== "ativa" && lead.cadencia_status !== "pausada";

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, borderLeftColor: cor, opacity: isDragging ? 0.4 : 1 }}
      {...attributes}
      {...listeners}
      onPointerDownCapture={(event) => { origem.current = { x: event.clientX, y: event.clientY }; }}
      onClick={(event) => {
        const ponto = origem.current;
        origem.current = null;
        if (ponto && Math.hypot(event.clientX - ponto.x, event.clientY - ponto.y) > 5) return;
        aoAbrir();
      }}
      className={cn(
        "group relative cursor-grab touch-none rounded-[8px] border border-line border-l-[3px] bg-bg-card p-3 pb-3.5 transition-colors duration-150 select-none hover:border-line-forte active:cursor-grabbing",
        selecionado && "border-red/60 bg-red/5",
      )}
    >
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-100 transition-opacity duration-150 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
        <input
          type="checkbox"
          checked={selecionado}
          onChange={aoSelecionar}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          aria-label={`Selecionar ${lead.nome}`}
          className="mr-0.5 size-3.5 accent-[var(--red)]"
        />
        <MenuMoverLead
          etapas={etapasFunil}
          etapaAtual={etapa?.chave}
          aoMover={aoMover}
          aoIniciar={podeIniciar ? () => aoCadencia("iniciar") : undefined}
          aoRetomar={lead.cadencia_status === "pausada" ? () => aoCadencia("retomar") : undefined}
          aoLigar={() => void navigate({ to: "/ligacao/$leadId", params: { leadId: lead.id } })}
          aoApagar={aoApagar}
          aoRetorno={etapa && ETAPAS_COM_RETORNO.includes(etapa.chave) ? () => { const r = lead.acoes_cadencia.find((a) => a.tipo_acao === "retorno"); abrirSeletorRetorno(lead.id, r ? valorInicialRetorno(r.proxima_acao_em, r.retorno_nota) : undefined); } : undefined}
        />
        <AcaoRapida titulo={whats ? "Abrir WhatsApp" : "Lead sem telefone"} desabilitado={!whats} aoClicar={() => { if (whats) window.open(whats, "_blank", "noopener,noreferrer"); }}>
          <WhatsIcone />
        </AcaoRapida>
        <AcaoRapida titulo="Agendar reunião" aoClicar={aoAgendar}><CalendarPlus /></AcaoRapida>
        <AcaoRapida titulo="Adicionar nota" aoClicar={aoAnotar}><MessageSquarePlus /></AcaoRapida>
      </div>

      <div className="flex items-start gap-2 pr-[116px]">
        <QuadradoCategoria categoria={lead.categoria} cor={cor} />
        <p className="mt-px text-[13px] leading-tight font-bold break-words">{lead.nome}</p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <SeloEmpresa empresa={empresas.find((empresa) => empresa.id === lead.organizacao_id)} />
        {aoDefinirCloser ? (
          <SeletorResponsavel
            closerId={lead.closer_id}
            opcoes={closers.filter((c) => c.organizacao_id === lead.organizacao_id && (c.ativo || c.id === lead.closer_id))}
            aoEscolher={aoDefinirCloser}
          />
        ) : null}
        {etapa?.chave === "reuniao_agendada" && reuniaoBlindada(lead.bant) ? (
          <span className="inline-flex items-center gap-1 rounded-[4px] border border-ok/40 bg-ok/10 px-1.5 py-0.5 text-[10px] font-semibold text-ok" title="O lead confirmou as 3 respostas do blindar"><ShieldCheck className="size-3" />Blindada</span>
        ) : null}
      </div>
      <div className="mt-2 border-y border-line-soft py-2"><InfoCadencia lead={lead} etapa={etapa} /></div>

      {arroba ? <p className="mt-1.5 truncate text-[12px] text-muted">{arroba}</p> : null}
      <p className="mt-2 text-[11px] font-semibold" style={{ color: disposicao.cor }}>
        {!aplicaDisposicao && lead.disposicao === "nao_informado" ? "Disposição não se aplica" : disposicao.rotulo}
      </p>
      {lead.faturamento_faixa ? <p className="mt-1 text-[11px] text-dim">{lead.faturamento_faixa}</p> : null}

      <div className="mt-2.5 flex items-center justify-between border-t border-line-soft pt-2.5">
        <span className="num text-[12px] font-semibold">
          {lead.faturamento_valor !== null ? formatarMoeda(lead.faturamento_valor) : <span className="font-normal text-dim">Faturamento não informado</span>}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-muted" title={`${lead.ligacoes_atendidas} atendidas de ${lead.ligacoes_total} tentativas`}>
          <Phone className="size-3" /><span className="num">{lead.ligacoes_total}</span>
        </span>
      </div>

      <ValorNegociacao valor={lead.valor_negociacao} aoSalvar={aoSalvarValor} />
      {lead.proximo_contato_em && etapa?.chave === "futuro_contato" ? (
        <p className={`mt-2 text-[11px] ${lead.proximo_contato_em.slice(0, 10) <= hoje() ? "text-warn" : "text-muted"}`}>Próximo contato: {dataBr(lead.proximo_contato_em)}</p>
      ) : null}

      {idade ? (
        <div className="absolute right-0 bottom-0 left-0 h-[2px] overflow-hidden rounded-b-[7px] bg-line-soft" title={textoEnvelhecimento(idade.horas)}>
          <div className="h-full transition-[width] duration-300" style={{ width: `${Math.max(3, idade.fracao * 100)}%`, background: COR_NIVEL[idade.nivel] }} />
        </div>
      ) : null}
    </div>
  );
}

function AcaoRapida({ titulo, children, aoClicar, desabilitado }: { titulo: string; children: React.ReactNode; aoClicar: () => void; desabilitado?: boolean }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      disabled={desabilitado}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => { event.stopPropagation(); aoClicar(); }}
      className="inline-flex size-6 items-center justify-center rounded-[5px] border border-line bg-bg-soft text-muted transition-colors duration-150 hover:border-line-forte hover:text-text disabled:opacity-30 [&_svg]:size-3.5"
    >{children}</button>
  );
}

function ValorNegociacao({ valor, aoSalvar }: { valor: number | null; aoSalvar: (valor: number | null) => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(valor !== null ? String(valor) : "");
  const [visto, setVisto] = useState(valor);
  if (valor !== visto) {
    setVisto(valor);
    setTexto(valor !== null ? String(valor) : "");
  }
  function confirmar() {
    setEditando(false);
    const novo = texto.trim() === "" ? null : lerNumero(texto);
    if (novo !== valor) aoSalvar(novo);
  }
  if (editando) {
    return (
      <div className="mt-2" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
        <input
          autoFocus
          value={texto}
          inputMode="decimal"
          placeholder="0,00"
          onChange={(event) => setTexto(event.target.value)}
          onBlur={confirmar}
          onKeyDown={(event) => {
            if (event.key === "Enter") confirmar();
            if (event.key === "Escape") { setTexto(valor !== null ? String(valor) : ""); setEditando(false); }
          }}
          className="num h-7 w-full rounded-[5px] border border-red/50 bg-bg-soft px-2 text-[12px] font-semibold outline-none"
        />
      </div>
    );
  }
  return (
    <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setEditando(true); }} className="mt-2 flex h-7 w-full items-center justify-between rounded-[5px] border border-dashed border-line px-2 text-left transition-colors duration-150 hover:border-line-forte">
      <span className="text-[11px] text-dim">Valor da negociação</span>
      <span className="num text-[12px] font-semibold">{valor !== null ? formatarMoeda(valor, true) : "definir"}</span>
    </button>
  );
}

function WhatsIcone() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.27.86 5.83 2.42a8.2 8.2 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.25 8.24a8.24 8.24 0 0 1-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.26-8.24Zm-2.4 4.2c-.17 0-.45.07-.69.32-.24.25-.9.88-.9 2.15 0 1.27.92 2.5 1.05 2.67.13.17 1.8 2.86 4.44 3.9 2.2.87 2.65.7 3.13.65.48-.04 1.54-.63 1.76-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.18-.5-.31-.26-.13-1.54-.76-1.78-.85-.24-.09-.41-.13-.59.13-.17.26-.67.85-.82 1.02-.15.17-.3.2-.56.07-.26-.13-1.1-.4-2.1-1.29-.78-.69-1.3-1.55-1.45-1.81-.15-.26-.02-.4.11-.53.12-.12.26-.3.39-.46.13-.15.17-.26.26-.44.09-.17.04-.33-.02-.46-.07-.13-.58-1.41-.8-1.93-.2-.5-.4-.43-.55-.44l-.47-.01Z" /></svg>;
}
