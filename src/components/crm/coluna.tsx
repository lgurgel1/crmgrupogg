

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Etapa, Faixa, LeadCompleto, Regra } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { Cartao } from "@/components/crm/cartao";
import { cn, formatarMoeda } from "@/lib/utils";

export function Coluna({
  etapa,
  leads,
  empresas,
  faixas,
  regras,
  aoAbrir,
  aoSalvarValor,
  aoAgendar,
  aoAnotar,
}: {
  etapa: Etapa;
  leads: LeadCompleto[];
  empresas: Empresa[];
  faixas: Faixa[];
  regras: Regra[];
  aoAbrir: (id: string) => void;
  aoSalvarValor: (id: string, valor: number | null) => void;
  aoAgendar: (id: string) => void;
  aoAnotar: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: etapa.id,
    data: { tipo: "coluna", etapaId: etapa.id },
  });

  const somaFechada =
    etapa.tipo === "ganho"
      ? leads.reduce((total, l) => total + (l.valor_fechado ?? 0), 0)
      : null;

  return (
    <div className="flex h-full w-[268px] shrink-0 flex-col">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="truncate text-[12px] font-bold">{etapa.nome}</h2>
          <span className="num shrink-0 rounded-[4px] bg-bg-soft px-1.5 text-[11px] text-muted">
            {leads.length}
          </span>
        </div>
        {somaFechada !== null && somaFechada > 0 ? (
          <span className="num shrink-0 text-[11px] font-semibold text-ok">
            {formatarMoeda(somaFechada)}
          </span>
        ) : null}
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          "rolagem-fina min-h-0 flex-1 space-y-2 overflow-y-auto rounded-[8px] border border-transparent p-1 transition-colors duration-150",
          isOver && "border-dashed border-[color-mix(in_oklab,var(--red)_calc(0.45*100%),transparent)] bg-[color-mix(in_oklab,var(--red)_calc(0.04*100%),transparent)]",
        )}
      >
        <SortableContext
          items={leads.map((l) => l.id)}
          strategy={verticalListSortingStrategy}
        >
          {leads.map((lead) => (
            <Cartao
              key={lead.id}
              lead={lead}
              etapa={etapa}
              empresas={empresas}
              faixas={faixas}
              regras={regras}
              aoAbrir={() => aoAbrir(lead.id)}
              aoSalvarValor={(v) => aoSalvarValor(lead.id, v)}
              aoAgendar={() => aoAgendar(lead.id)}
              aoAnotar={() => aoAnotar(lead.id)}
            />
          ))}
        </SortableContext>

        {leads.length === 0 ? (
          <p className="px-2 py-6 text-center text-[11px] leading-relaxed text-dim">
            Nenhum lead aqui. Arraste um card para esta etapa.
          </p>
        ) : null}
      </div>
    </div>
  );
}
