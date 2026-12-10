import { Link } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { bantVazio, lerBant, linhasQualificacao } from "@/lib/modo-ligacao";

/** Card do painel do lead com as respostas da ligação (BANT) e o resumo para o closer. */
export function QualificacaoLigacao({ leadId, bant, briefing }: { leadId: string; bant: unknown; briefing: string | null }) {
  const linhas = linhasQualificacao(lerBant(bant));
  return (
    <div className="rounded-[8px] border border-line bg-bg-soft p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="label-secao">Qualificação da ligação</p>
        <Link to="/ligacao/$leadId" params={{ leadId }} className="inline-flex items-center gap-1.5 rounded-md bg-red px-2.5 py-1.5 text-[12px] font-semibold text-white hover:opacity-90">
          <Phone className="size-3.5" />Iniciar ligação
        </Link>
      </div>
      {bantVazio(bant) || linhas.length === 0 ? (
        <p className="text-[12px] text-muted">Sem qualificação ainda</p>
      ) : (
        <dl className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[12px]">
          {linhas.map((l) => (
            <div key={l.rotulo} className="contents">
              <dt className="text-muted">{l.rotulo}</dt>
              <dd className="font-medium break-words">{l.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {briefing?.trim() ? (
        <div className="mt-3 border-t border-line-soft pt-3">
          <p className="mb-1 text-[11px] font-semibold text-muted">Resumo para o closer</p>
          <p className="text-[12px] leading-relaxed whitespace-pre-wrap">{briefing}</p>
        </div>
      ) : null}
    </div>
  );
}
