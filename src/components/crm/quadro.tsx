import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type CollisionDetection,
} from "@dnd-kit/core";
import type { Closer, Etapa, Faixa, LeadCompleto, Regra } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { Coluna } from "@/components/crm/coluna";
import { CartaoFantasma } from "@/components/crm/cartao-fantasma";

type Colunas = Record<string, string[]>;

/** Em um kanban, a coluna sob o ponteiro prevalece sobre o próprio card arrastado. */
const colisaoPorColuna: CollisionDetection = (args) => {
  const ponteiro = args.pointerCoordinates;
  if (ponteiro) {
    const coluna = args.droppableContainers.find((container) => {
      if (container.data.current?.tipo !== "coluna") return false;
      const area = container.rect.current;
      if (!area) return false;
      return ponteiro.x >= area.left && ponteiro.x <= area.right && ponteiro.y >= area.top && ponteiro.y <= area.bottom;
    });
    if (coluna) return [{ id: coluna.id }];
  }
  return pointerWithin(args).filter((colisao) => colisao.id !== args.active.id);
};

export function Quadro({
  etapas,
  etapasTodas,
  leads,
  colunaPorEtapa,
  empresas,
  faixas,
  regras,
  selecionados,
  aoAlternarSelecao,
  aoMover,
  aoMoverPorChave,
  aoCadencia,
  aoAbrir,
  aoSalvarValor,
  aoAgendar,
  aoAnotar,
  aoApagar,
  closers,
  aoDefinirCloser,
}: {
  etapas: Etapa[];
  etapasTodas: Etapa[];
  leads: LeadCompleto[];
  colunaPorEtapa: Record<string, string>;
  empresas: Empresa[];
  faixas: Faixa[];
  regras: Regra[];
  selecionados: Set<string>;
  aoAlternarSelecao: (id: string) => void;
  aoMover: (leadId: string, etapaDestino: string) => void;
  aoMoverPorChave: (leadId: string, etapaChave: string) => void;
  aoCadencia: (id: string, acao: "iniciar" | "retomar") => void;
  aoAbrir: (id: string) => void;
  aoSalvarValor: (id: string, valor: number | null) => void;
  aoAgendar: (id: string) => void;
  aoAnotar: (id: string) => void;
  aoApagar: (id: string) => void;
  closers?: Closer[];
  aoDefinirCloser?: (id: string, closerId: string | null) => void;
}) {
  const porId = useMemo(() => new Map(leads.map((lead) => [lead.id, lead])), [leads]);
  const agrupado = useMemo(() => {
    const mapa: Colunas = {};
    for (const etapa of etapas) mapa[etapa.id] = [];
    for (const lead of leads) {
      const coluna = colunaPorEtapa[lead.etapa_id] ?? lead.etapa_id;
      if (mapa[coluna]) mapa[coluna].push(lead.id);
    }
    return mapa;
  }, [etapas, leads, colunaPorEtapa]);
  const [rascunho, setRascunho] = useState<Colunas | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const colunas = rascunho ?? agrupado;
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  function containerDe(id: string, mapa: Colunas) {
    if (mapa[id]) return id;
    return Object.keys(mapa).find((chave) => mapa[chave].includes(id));
  }
  function aoIniciar(evento: DragStartEvent) {
    setArrastando(String(evento.active.id));
    setRascunho(agrupado);
  }
  function aoPassar(evento: DragOverEvent) {
    const { active, over } = evento;
    if (!over) return;
    setRascunho((atual) => {
      const mapa = atual ?? agrupado;
      const origem = containerDe(String(active.id), mapa);
      const destino = containerDe(String(over.id), mapa);
      if (!origem || !destino || origem === destino) return mapa;
      const listaOrigem = mapa[origem].filter((id) => id !== String(active.id));
      const listaDestino = [...mapa[destino]];
      const posicao = mapa[destino].indexOf(String(over.id));
      listaDestino.splice(posicao >= 0 ? posicao : listaDestino.length, 0, String(active.id));
      return { ...mapa, [origem]: listaOrigem, [destino]: listaDestino };
    });
  }
  function aoTerminar(evento: DragEndEvent) {
    const { active, over } = evento;
    const mapa = rascunho ?? agrupado;
    const leadId = String(active.id);
    setArrastando(null);
    if (!over) { setRascunho(null); return; }
    const destino = containerDe(String(over.id), mapa);
    const etapaOriginal = porId.get(leadId)?.etapa_id;
    const original = etapaOriginal ? (colunaPorEtapa[etapaOriginal] ?? etapaOriginal) : undefined;
    setRascunho(null);
    if (destino && original && destino !== original) aoMover(leadId, destino);
  }
  const leadArrastado = arrastando ? porId.get(arrastando) : null;

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={colisaoPorColuna}
      autoScroll={{ threshold: { x: 0.14, y: 0.2 }, acceleration: 10 }}
      onDragStart={aoIniciar}
      onDragOver={aoPassar}
      onDragEnd={aoTerminar}
      onDragCancel={() => { setArrastando(null); setRascunho(null); }}
    >
      <div className="rolagem-fina flex min-h-0 flex-1 gap-3 overflow-x-auto px-6 pb-5">
        {etapas.map((etapa) => (
          <Coluna
            key={etapa.id}
            etapa={etapa}
            etapasTodas={etapasTodas}
            empresas={empresas}
            faixas={faixas}
            regras={regras}
            leads={(colunas[etapa.id] ?? []).map((id) => porId.get(id)).filter((lead): lead is LeadCompleto => Boolean(lead))}
            selecionados={selecionados}
            aoAlternarSelecao={aoAlternarSelecao}
            aoMover={aoMoverPorChave}
            aoCadencia={aoCadencia}
            aoAbrir={aoAbrir}
            aoSalvarValor={aoSalvarValor}
            aoAgendar={aoAgendar}
            aoAnotar={aoAnotar}
            aoApagar={aoApagar}
            closers={closers}
            aoDefinirCloser={aoDefinirCloser}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "ease-out" }}>
        {leadArrastado ? <CartaoFantasma lead={leadArrastado} faixas={faixas} empresas={empresas} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
