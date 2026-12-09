

import { useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarPlus, MessageSquarePlus, Phone } from "lucide-react";
import {
  COR_NIVEL,
  corDaCategoria,
  envelhecimento,
  rotuloDisposicao,
  textoEnvelhecimento,
} from "@/lib/funil";
import type { Etapa, Faixa, LeadCompleto, Regra } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { SeloEmpresa } from "@/components/crm/selo-empresa";
import { InfoCadencia } from "@/components/crm/info-cadencia";
import {
  disposicaoSeAplica,
  pontosDoFaturamento,
} from "@/lib/crm/pontuacao";
import { QuadradoCategoria } from "@/components/ui/selo";
import { dataBr, hoje, horaBr } from "@/lib/operacao";
import {
  arrobaInstagram,
  cn,
  formatarMoeda,
  lerNumero,
  linkWhatsApp,
} from "@/lib/utils";

export function Cartao({
  lead,
  etapa,
  empresas,
  faixas,
  regras,
  aoAbrir,
  aoSalvarValor,
  aoAgendar,
  aoAnotar,
  arrastavel = true,
}: {
  lead: LeadCompleto;
  etapa: Etapa | undefined;
  empresas: Empresa[];
  faixas: Faixa[];
  regras: Regra[];
  aoAbrir: () => void;
  aoSalvarValor: (valor: number | null) => void;
  aoAgendar: () => void;
  aoAnotar: () => void;
  arrastavel?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: lead.id, disabled: !arrastavel });

  // guarda o ponto do pointerdown para distinguir clique de arrasto
  const origem = useRef<{ x: number; y: number } | null>(null);

  const cor = corDaCategoria(lead.categoria, faixas);
  const disposicao = rotuloDisposicao(lead.disposicao);
  const aplicaDisposicao = disposicaoSeAplica(
    pontosDoFaturamento(regras, lead.faturamento_faixa),
  );
  const idade = envelhecimento(lead.etapa_alterada_em, etapa);
  const whats = linkWhatsApp(lead.telefone);
  const arroba = arrobaInstagram(lead.instagram);

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        borderLeftColor: cor,
        opacity: isDragging ? 0.35 : 1,
      }}
      {...attributes}
      {...listeners}
      onPointerDownCapture={(e) => {
        origem.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        const p = origem.current;
        origem.current = null;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) return;
        aoAbrir();
      }}
      className={cn(
        "group relative cursor-grab touch-none rounded-[8px] border border-line border-l-[3px] bg-bg-card p-3 pb-3.5 transition-colors duration-150 select-none hover:border-line-forte active:cursor-grabbing",
      )}
    >
      {/* acoes rapidas */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
        <AcaoRapida
          titulo={whats ? "Abrir WhatsApp" : "Lead sem telefone"}
          desabilitado={!whats}
          aoClicar={() => {
            if (whats) window.open(whats, "_blank", "noopener,noreferrer");
          }}
        >
          <WhatsIcone />
        </AcaoRapida>
        <AcaoRapida titulo="Agendar reunião" aoClicar={aoAgendar}>
          <CalendarPlus />
        </AcaoRapida>
        <AcaoRapida titulo="Adicionar nota" aoClicar={aoAnotar}>
          <MessageSquarePlus />
        </AcaoRapida>
      </div>

      {/* 1. categoria e nome */}
      <div className="flex items-start gap-2 pr-[76px]">
        <QuadradoCategoria categoria={lead.categoria} cor={cor} />
        <p className="mt-px text-[13px] leading-tight font-bold break-words">
          {lead.nome}
        </p>
      </div>

      <div className="mt-2">
        <SeloEmpresa empresa={empresas.find((empresa) => empresa.id === lead.organizacao_id)} />
      </div>

      <div className="mt-2 border-y border-line-soft py-2">
        <InfoCadencia lead={lead} />
      </div>

      {/* 2. instagram */}
      {arroba ? (
        <p className="mt-1.5 truncate text-[12px] text-muted">{arroba}</p>
      ) : null}

      {/* 3. disposicao. o formulario nao faz a pergunta nas faixas de
          faturamento de cima, entao ali o selo diz isso em vez de
          "nao informada", que soaria como dado faltando */}
      <p
        className="mt-2 text-[11px] font-semibold"
        style={{ color: disposicao.cor }}
      >
        {!aplicaDisposicao && lead.disposicao === "nao_informado"
          ? "Disposição não se aplica"
          : disposicao.rotulo}
      </p>

      {/* 4. faixa declarada */}
      {lead.faturamento_faixa ? (
        <p className="mt-1 text-[11px] text-dim">{lead.faturamento_faixa}</p>
      ) : null}

      {/* 5. faturamento e ligacoes */}
      <div className="mt-2.5 flex items-center justify-between border-t border-line-soft pt-2.5">
        <span className="num text-[12px] font-semibold">
          {lead.faturamento_valor !== null
            ? formatarMoeda(lead.faturamento_valor)
            : <span className="font-normal text-dim">Faturamento não informado</span>}
        </span>
        <span
          className="inline-flex items-center gap-1 text-[11px] text-muted"
          title={`${lead.ligacoes_atendidas} atendidas de ${lead.ligacoes_total} tentativas`}
        >
          <Phone className="size-3" />
          <span className="num">{lead.ligacoes_total}</span>
        </span>
      </div>

      {/* 6. valor da negociacao, inline */}
      <ValorNegociacao valor={lead.valor_negociacao} aoSalvar={aoSalvarValor} />

      {lead.reuniao_em && <p className="mt-2 text-[11px] text-muted">Reunião: {dataBr(lead.reuniao_em)} às {horaBr(lead.reuniao_em)}</p>}
      {lead.proximo_contato_em && <p className={`mt-2 text-[11px] ${lead.proximo_contato_em.slice(0,10) <= hoje() ? "text-warn" : "text-muted"}`}>Próximo contato: {dataBr(lead.proximo_contato_em)}</p>}

      {/* 7. barra de envelhecimento */}
      {idade ? (
        <div
          className="absolute right-0 bottom-0 left-0 h-[2px] overflow-hidden rounded-b-[7px] bg-line-soft"
          title={textoEnvelhecimento(idade.horas)}
        >
          <div
            className="h-full transition-[width] duration-300"
            style={{
              width: `${Math.max(3, idade.fracao * 100)}%`,
              background: COR_NIVEL[idade.nivel],
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function AcaoRapida({
  titulo,
  children,
  aoClicar,
  desabilitado,
}: {
  titulo: string;
  children: React.ReactNode;
  aoClicar: () => void;
  desabilitado?: boolean;
}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      disabled={desabilitado}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        aoClicar();
      }}
      className="inline-flex size-6 items-center justify-center rounded-[5px] border border-line bg-bg-soft text-muted transition-colors duration-150 hover:border-line-forte hover:text-text disabled:opacity-30 [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}

function ValorNegociacao({
  valor,
  aoSalvar,
}: {
  valor: number | null;
  aoSalvar: (valor: number | null) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(valor !== null ? String(valor) : "");
  const [visto, setVisto] = useState(valor);

  // sincroniza com o valor vindo de fora sem passar por efeito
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
      <div
        className="mt-2"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          value={texto}
          inputMode="decimal"
          placeholder="0,00"
          onChange={(e) => setTexto(e.target.value)}
          onBlur={confirmar}
          onKeyDown={(e) => {
            if (e.key === "Enter") confirmar();
            if (e.key === "Escape") {
              setTexto(valor !== null ? String(valor) : "");
              setEditando(false);
            }
          }}
          className="num h-7 w-full rounded-[5px] border border-[color-mix(in_oklab,var(--red)_calc(0.5*100%),transparent)] bg-bg-soft px-2 text-[12px] font-semibold outline-none"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        setEditando(true);
      }}
      className="mt-2 flex h-7 w-full items-center justify-between rounded-[5px] border border-dashed border-line px-2 text-left transition-colors duration-150 hover:border-line-forte"
    >
      <span className="text-[11px] text-dim">Valor da negociação</span>
      <span className="num text-[12px] font-semibold">
        {valor !== null ? formatarMoeda(valor, true) : "definir"}
      </span>
    </button>
  );
}

function WhatsIcone() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.27.86 5.83 2.42a8.2 8.2 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.25 8.24a8.24 8.24 0 0 1-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.26-8.24Zm-2.4 4.2c-.17 0-.45.07-.69.32-.24.25-.9.88-.9 2.15 0 1.27.92 2.5 1.05 2.67.13.17 1.8 2.86 4.44 3.9 2.2.87 2.65.7 3.13.65.48-.04 1.54-.63 1.76-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.18-.5-.31-.26-.13-1.54-.76-1.78-.85-.24-.09-.41-.13-.59.13-.17.26-.67.85-.82 1.02-.15.17-.3.2-.56.07-.26-.13-1.1-.4-2.1-1.29-.78-.69-1.3-1.55-1.45-1.81-.15-.26-.02-.4.11-.53.12-.12.26-.3.39-.46.13-.15.17-.26.26-.44.09-.17.04-.33-.02-.46-.07-.13-.58-1.41-.8-1.93-.2-.5-.4-.43-.55-.44l-.47-.01Z" />
    </svg>
  );
}
