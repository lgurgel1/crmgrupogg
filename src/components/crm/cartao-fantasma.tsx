

import { corDaCategoria, rotuloDisposicao } from "@/lib/funil";
import type { Faixa, LeadCompleto } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { QuadradoCategoria } from "@/components/ui/selo";
import { SeloEmpresa } from "@/components/crm/selo-empresa";
import { arrobaInstagram, formatarMoeda } from "@/lib/utils";

/** Card levantado: inclinacao leve e sombra, sem bounce. */
export function CartaoFantasma({
  lead,
  faixas,
  empresas,
}: {
  lead: LeadCompleto;
  faixas: Faixa[];
  empresas: Empresa[];
}) {
  const cor = corDaCategoria(lead.categoria, faixas);
  const disposicao = rotuloDisposicao(lead.disposicao);
  const arroba = arrobaInstagram(lead.instagram);

  return (
    <div
      className="w-[268px] rotate-[1.5deg] cursor-grabbing rounded-[8px] border border-l-[3px] border-line-forte bg-bg-card p-3 shadow-[0_22px_45px_rgba(0,0,0,0.6)]"
      style={{ borderLeftColor: cor }}
    >
      <div className="flex items-start gap-2">
        <QuadradoCategoria categoria={lead.categoria} cor={cor} />
        <p className="mt-px text-[13px] leading-tight font-bold break-words">
          {lead.nome}
        </p>
      </div>
      <div className="mt-2">
        <SeloEmpresa empresa={empresas.find((empresa) => empresa.id === lead.organizacao_id)} />
      </div>
      {arroba ? (
        <p className="mt-1.5 truncate text-[12px] text-muted">{arroba}</p>
      ) : null}
      <p className="mt-2 text-[11px] font-semibold" style={{ color: disposicao.cor }}>
        {disposicao.rotulo}
      </p>
      {lead.faturamento_valor !== null ? (
        <p className="num mt-2 text-[12px] font-semibold">
          {formatarMoeda(lead.faturamento_valor)}
        </p>
      ) : null}
    </div>
  );
}
