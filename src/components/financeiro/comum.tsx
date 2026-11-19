import { format } from "date-fns";
import type { ReactNode } from "react";
import { usePeriodo } from "@/lib/usar-periodo";

export function useIntervalo() {
  const { periodo } = usePeriodo();
  return {
    rotulo: periodo.rotulo,
    inicio: periodo.inicio ? format(periodo.inicio, "yyyy-MM-dd") : "0000-01-01",
    fim: periodo.fim ? format(periodo.fim, "yyyy-MM-dd") : "9999-12-31",
  };
}

const TONS: Record<string, string> = {
  pago: "text-ok border-ok/40 bg-ok/10",
  ativo: "text-ok border-ok/40 bg-ok/10",
  renovado: "text-ok border-ok/40 bg-ok/10",
  parcial: "text-warn border-warn/40 bg-warn/10",
  renovacao: "text-warn border-warn/40 bg-warn/10",
  pendente: "text-muted border-line bg-bg-soft",
  atrasado: "text-perigo border-perigo/40 bg-perigo/10",
  cancelado: "text-dim border-line bg-bg-soft line-through",
  finalizado: "text-dim border-line bg-bg-soft",
};
const NOMES: Record<string, string> = {
  pago: "Pago", ativo: "Ativo", renovado: "Renovado", parcial: "Parcial", renovacao: "Próximo da renovação",
  pendente: "Pendente", atrasado: "Atrasado", cancelado: "Cancelado", finalizado: "Finalizado",
  mrr: "MRR", tcv: "TCV", fixa: "Fixa", variavel: "Variável",
};
export const nomeStatus = (s: string) => NOMES[s] ?? s;

export function Selo({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[11px] font-semibold ${TONS[status] ?? "text-muted border-line"}`}>
      {nomeStatus(status)}
    </span>
  );
}

export function PontoEmpresa({ cor, nome }: { cor?: string; nome?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-muted">
      <span className="size-2 rounded-full" style={{ background: cor ?? "var(--dim)" }} />
      {nome ?? "Sem empresa"}
    </span>
  );
}

export function Bloco({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <section className="mb-6 rounded-lg border border-line bg-bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h2 className="label-secao">{titulo}</h2>
        {acao}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
