

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { corDaCategoria } from "@/lib/funil";
import type { Closer, Etapa, Faixa, LeadCompleto } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";
import { QuadradoCategoria } from "@/components/ui/selo";
import { SeloEmpresa } from "@/components/crm/selo-empresa";
import { InfoCadencia } from "@/components/crm/info-cadencia";
import { dataBr, horaBr } from "@/lib/operacao";
import { cn, formatarMoeda } from "@/lib/utils";

type Chave =
  | "nome"
  | "categoria"
  | "faturamento"
  | "etapa"
  | "cadencia"
  | "closer"
  | "negociacao"
  | "recebido"
  | "interacao";

const COLUNAS: { chave: Chave; rotulo: string; direita?: boolean }[] = [
  { chave: "nome", rotulo: "Lead" },
  { chave: "categoria", rotulo: "Categoria" },
  { chave: "faturamento", rotulo: "Faturamento", direita: true },
  { chave: "etapa", rotulo: "Etapa" },
  { chave: "cadencia", rotulo: "Cadência" },
  { chave: "closer", rotulo: "Responsável" },
  { chave: "negociacao", rotulo: "Negociação", direita: true },
  { chave: "recebido", rotulo: "Recebido" },
  { chave: "interacao", rotulo: "Última interação" },
];

export function Lista({
  leads,
  etapas,
  empresas,
  closers,
  faixas,
  aoAbrir,
}: {
  leads: LeadCompleto[];
  etapas: Etapa[];
  empresas: Empresa[];
  closers: Closer[];
  faixas: Faixa[];
  aoAbrir: (id: string) => void;
}) {
  const [ordem, setOrdem] = useState<{ chave: Chave; asc: boolean }>({
    chave: "recebido",
    asc: false,
  });

  const nomeEtapa = useMemo(
    () => new Map(etapas.map((e) => [e.id, e.nome])),
    [etapas],
  );
  const ordemEtapa = useMemo(
    () => new Map(etapas.map((e) => [e.id, e.ordem])),
    [etapas],
  );
  const nomeCloser = useMemo(
    () => new Map(closers.map((c) => [c.id, c.nome])),
    [closers],
  );

  const ordenados = useMemo(() => {
    const valor = (l: LeadCompleto): string | number => {
      switch (ordem.chave) {
        case "nome":
          return l.nome.toLowerCase();
        case "categoria":
          return l.categoria ?? "Z";
        case "faturamento":
          return l.faturamento_valor ?? -1;
        case "etapa":
          return ordemEtapa.get(l.etapa_id) ?? 999;
        case "cadencia":
          return l.proxima_acao_em ? new Date(l.proxima_acao_em).getTime() : 0;
        case "closer":
          return (l.closer_id ? nomeCloser.get(l.closer_id) : "") ?? "";
        case "negociacao":
          return l.valor_negociacao ?? -1;
        case "recebido":
          return new Date(l.recebido_em).getTime();
        case "interacao":
          return l.ultima_interacao ? new Date(l.ultima_interacao).getTime() : 0;
      }
    };

    return [...leads].sort((a, b) => {
      const va = valor(a);
      const vb = valor(b);
      const cmp =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb), "pt-BR");
      return ordem.asc ? cmp : -cmp;
    });
  }, [leads, ordem, ordemEtapa, nomeCloser]);

  function alternar(chave: Chave) {
    setOrdem((o) => (o.chave === chave ? { chave, asc: !o.asc } : { chave, asc: true }));
  }

  return (
    <div className="rolagem-fina min-h-0 flex-1 overflow-auto px-6 pb-6">
      <div className="overflow-hidden rounded-[8px] border border-line">
        <table className="w-full min-w-[1120px] text-left text-[12px]">
          <thead>
            <tr className="border-b border-line bg-bg-soft">
              {COLUNAS.map((c) => (
                <th
                  key={c.chave}
                  className={cn(
                    "px-3 py-2.5 font-semibold",
                    c.direita && "text-right",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => alternar(c.chave)}
                    className={cn(
                      "inline-flex items-center gap-1 transition-colors duration-150",
                      ordem.chave === c.chave ? "text-text" : "text-muted hover:text-text",
                    )}
                  >
                    {c.rotulo}
                    {ordem.chave === c.chave ? (
                      ordem.asc ? (
                        <ChevronUp className="size-3 text-red" />
                      ) : (
                        <ChevronDown className="size-3 text-red" />
                      )
                    ) : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordenados.map((l) => {
              const cor = corDaCategoria(l.categoria, faixas);
              return (
                <tr
                  key={l.id}
                  onClick={() => aoAbrir(l.id)}
                  className="cursor-pointer border-b border-line-soft transition-colors duration-150 last:border-0 hover:bg-bg-soft"
                >
                  <td className="px-3 py-2.5">
                    <span className="font-semibold">{l.nome}</span>
                    <SeloEmpresa empresa={empresas.find((empresa) => empresa.id === l.organizacao_id)} />
                    {l.empresa ? (
                      <span className="block text-[11px] text-dim">{l.empresa}</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <QuadradoCategoria
                      categoria={l.categoria}
                      cor={cor}
                      tamanho={18}
                    />
                  </td>
                  <td className="num px-3 py-2.5 text-right">
                    {l.faturamento_valor !== null
                      ? formatarMoeda(l.faturamento_valor)
                      : <span className="text-dim">{l.faturamento_faixa ?? "sem dado"}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-muted">
                    {nomeEtapa.get(l.etapa_id) ?? "sem etapa"}
                  </td>
                  <td className="px-3 py-2.5">
                    <InfoCadencia lead={l} etapa={etapas.find((etapa) => etapa.id === l.etapa_id)} compacto />
                  </td>
                  <td className="px-3 py-2.5 text-muted">
                    {l.closer_id ? (nomeCloser.get(l.closer_id) ?? "") : (
                      <span className="text-dim">sem closer</span>
                    )}
                  </td>
                  <td className="num px-3 py-2.5 text-right">
                    {l.valor_negociacao !== null ? (
                      formatarMoeda(l.valor_negociacao, true)
                    ) : (
                      <span className="text-dim">definir</span>
                    )}
                  </td>
                  <td className="num px-3 py-2.5 text-muted">
                    {dataBr(l.recebido_em)}
                  </td>
                  <td className="num px-3 py-2.5 text-muted">
                    {l.ultima_interacao
                      ? `${dataBr(l.ultima_interacao)}, ${horaBr(l.ultima_interacao)}`
                      : "sem interação"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
