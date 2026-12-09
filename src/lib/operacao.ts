import type { Tables } from "@/types/database";

export const hoje = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(
    new Date(),
  );
export const dinheiro = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n,
  );
export const percentual = (n: number, d: number) =>
  d ? `${((100 * n) / d).toFixed(1)}%` : "Não disponível";
export const dataBr = (s: string | null) =>
  s
    ? new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Fortaleza",
      }).format(new Date(s.length === 10 ? `${s}T12:00:00-03:00` : s))
    : "Não informada";
export const horaBr = (s: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Fortaleza",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(s));
export const dataHoraBr = (s: string, segundos = false) =>
  `${dataBr(s)}, ${new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Fortaleza",
    hour: "2-digit",
    minute: "2-digit",
    ...(segundos ? { second: "2-digit" } : {}),
  }).format(new Date(s))}`;
export function noPeriodo(
  data: string | null,
  inicio: Date | null,
  fim: Date | null,
) {
  if (!data) return false;
  const ms = new Date(
    data.length === 10 ? `${data}T12:00:00-03:00` : data,
  ).getTime();
  return (!inicio || ms >= inicio.getTime()) && (!fim || ms <= fim.getTime());
}
export function exportar(nome: string, linhas: Record<string, unknown>[]) {
  if (!linhas.length) return;
  const chaves = [...new Set(linhas.flatMap(Object.keys))];
  const celula = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const csv = [
    chaves.map(celula).join(";"),
    ...linhas.map((l) => chaves.map((c) => celula(l[c])).join(";")),
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nome}-${hoje()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
export function resumir(
  leads: Tables<"leads_lustro">[],
  reunioes: Tables<"reunioes_lustro">[],
  etapas: Tables<"etapas_lustro">[],
) {
  const ganhos = new Set(
    etapas.filter((e) => e.tipo === "ganho").map((e) => e.id),
  );
  const perdidos = new Set(
    etapas.filter((e) => e.tipo === "perdido").map((e) => e.id),
  );
  const vendas = leads.filter((l) => ganhos.has(l.etapa_id));
  return {
    leads: leads.length,
    agendadas: reunioes.filter((r) => r.status !== "cancelada").length,
    realizadas: reunioes.filter((r) => r.status === "realizada").length,
    noShow: reunioes.filter((r) => r.status === "no_show").length,
    canceladas: reunioes.filter((r) => r.status === "cancelada").length,
    vendas: vendas.length,
    perdidos: leads.filter((l) => perdidos.has(l.etapa_id)).length,
    faturamento: vendas.reduce((s, l) => s + (l.valor_fechado ?? 0), 0),
  };
}
