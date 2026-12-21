import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Closer, Etapa, Faixa, LeadCompleto, Regra } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { Cartao } from "@/components/crm/cartao";
import { cn, formatarMoeda } from "@/lib/utils";

export function Coluna({
  etapa,
  etapasTodas,
  leads,
  empresas,
  faixas,
  regras,
  selecionados,
  aoAlternarSelecao,
  aoMover,
  aoCadencia,
  aoAbrir,
  aoSalvarValor,
  aoAgendar,
  aoAnotar,
  aoApagar,
  closers,
  aoDefinirCloser,
}: {
  etapa: Etapa;
  etapasTodas: Etapa[];
  leads: LeadCompleto[];
  empresas: Empresa[];
  faixas: Faixa[];
  regras: Regra[];
  selecionados: Set<string>;
  aoAlternarSelecao: (id: string) => void;
  /** Recebe a CHAVE da etapa (ex.: "tentando_contato"), não o id. */
  aoMover: (id: string, chave: string) => void;
  aoCadencia: (id: string, acao: "iniciar" | "retomar") => void;
  aoAbrir: (id: string) => void;
  aoSalvarValor: (id: string, valor: number | null) => void;
  aoAgendar: (id: string) => void;
  aoAnotar: (id: string) => void;
  aoApagar: (id: string) => void;
  closers?: Closer[];
  aoDefinirCloser?: (id: string, closerId: string | null) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa.id, data: { tipo: "coluna", etapaId: etapa.id } });
  const somaFechada = etapa.tipo === "ganho" ? leads.reduce((total, lead) => total + (lead.valor_fechado ?? 0), 0) : null;

  return (
    <div className="flex h-full w-[268px] shrink-0 flex-col">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="truncate text-[12px] font-bold">{etapa.nome}</h2>
          <span className="num shrink-0 rounded-[4px] bg-bg-soft px-1.5 text-[11px] text-muted">{leads.length}</span>
        </div>
        {somaFechada !== null && somaFechada > 0 ? <span className="num shrink-0 text-[11px] font-semibold text-ok">{formatarMoeda(somaFechada)}</span> : null}
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "rolagem-fina min-h-0 flex-1 space-y-2 overflow-y-auto rounded-[8px] border border-transparent p-1 transition-colors duration-150",
          isOver && "border-dashed border-red/45 bg-red/5",
        )}
      >
        <SortableContext items={leads.map((lead) => lead.id)} strategy={verticalListSortingStrategy}>
          {leads.map((lead) => (
            <Cartao
              key={lead.id}
              lead={lead}
              etapa={etapa}
              etapasFunil={etapasTodas.filter((item) => item.funil_id === lead.funil_id).sort((a, b) => a.ordem - b.ordem)}
              empresas={empresas}
              faixas={faixas}
              regras={regras}
              selecionado={selecionados.has(lead.id)}
              aoSelecionar={() => aoAlternarSelecao(lead.id)}
              aoMover={(chave) => aoMover(lead.id, chave)}
              aoCadencia={(acao) => aoCadencia(lead.id, acao)}
              aoAbrir={() => aoAbrir(lead.id)}
              aoSalvarValor={(valor) => aoSalvarValor(lead.id, valor)}
              aoAgendar={() => aoAgendar(lead.id)}
              aoAnotar={() => aoAnotar(lead.id)}
              aoApagar={() => aoApagar(lead.id)}
              closers={closers}
              aoDefinirCloser={aoDefinirCloser ? (c) => aoDefinirCloser(lead.id, c) : undefined}
            />
          ))}
        </SortableContext>
        {leads.length === 0 ? <p className="px-2 py-6 text-center text-[11px] leading-relaxed text-dim">Nenhum lead aqui. Arraste um card para esta etapa.</p> : null}
      </div>
    </div>
  );
}
