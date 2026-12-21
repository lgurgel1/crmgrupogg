import { supabaseBrowser } from "@/lib/supabase/client";

/**
 * Funil comercial das metas. Cada linha vem da RPC `gg_funil_comercial` e diz
 * em que dia um lead alcançou um nível do funil pela primeira vez:
 * 1 = lead entrou, 3 = contatado, 4 = reunião agendada, 5 = reunião realizada
 * (Fechamento), 6 = venda. Quem pula etapas conta nas anteriores também.
 * Leads na etapa Troll ou com etiqueta "Teste" ficam de fora.
 */
export type LinhaFunil = {
  lead_id: string | null;
  cliente_id: string | null;
  categoria: string | null;
  nivel: number;
  dia: string;
  valor: number | null;
};

export const INDICADORES = [
  { id: "leads", nome: "Leads", nivel: 1, ajuda: "Leads que entraram no CRM (sem Troll e sem Teste)." },
  { id: "contatos", nome: "Leads contatados", nivel: 3, ajuda: "Leads que chegaram em Contatado ou em uma etapa depois dela." },
  { id: "reunioes_agendadas", nome: "Reuniões agendadas", nivel: 4, ajuda: "Leads que chegaram em Reunião agendada (ou que tiveram reunião marcada)." },
  { id: "reunioes_realizadas", nome: "Reuniões realizadas", nivel: 5, ajuda: "Leads que chegaram em Fechamento, ou seja, a reunião aconteceu." },
  { id: "vendas", nome: "Vendas", nivel: 6, ajuda: "Leads que foram para Ganho e clientes cadastrados direto." },
  { id: "faturamento", nome: "Valor vendido", nivel: 6, moeda: true, ajuda: "Soma do valor fechado das vendas do período." },
  { id: "investimento", nome: "Investimento em anúncios", moeda: true, ajuda: "Soma do que foi lançado em Marketing no período." },
] as const;
export type IdIndicador = (typeof INDICADORES)[number]["id"];
export type Totais = Record<IdIndicador, number>;

export async function carregarFunil(inicio: string, fim: string): Promise<LinhaFunil[]> {
  // RPC nova: o cast evita depender dos tipos gerados antes da próxima sincronização.
  const rpc = supabaseBrowser().rpc as unknown as (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  const { data, error } = await rpc("gg_funil_comercial", { p_inicio: inicio, p_fim: fim });
  if (error) throw new Error(error.message);
  return ((data as LinhaFunil[] | null) ?? []).map((l) => ({ ...l, valor: l.valor == null ? null : Number(l.valor) }));
}

export function totalizar(linhas: LinhaFunil[], investimento = 0): Totais {
  const conta = (nivel: number) => linhas.filter((l) => l.nivel === nivel).length;
  return {
    leads: conta(1),
    contatos: conta(3),
    reunioes_agendadas: conta(4),
    reunioes_realizadas: conta(5),
    vendas: conta(6),
    faturamento: linhas.filter((l) => l.nivel === 6).reduce((s, l) => s + (l.valor ?? 0), 0),
    investimento,
  };
}

/** Dias do mês (AAAA-MM) e último dia. */
export function limitesDoMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return { inicio: `${mes}-01`, fim: `${mes}-${String(dias).padStart(2, "0")}`, dias };
}

/** Semanas fixas do mês: 1–7, 8–14, 15–21, 22–28 e 29 até o fim. */
export function semanasDoMes(mes: string) {
  const { dias } = limitesDoMes(mes);
  const semanas: { numero: number; inicio: string; fim: string; dias: number; rotulo: string }[] = [];
  for (let d = 1, n = 1; d <= dias; d += 7, n++) {
    const f = Math.min(d + 6, dias);
    const dd = (x: number) => String(x).padStart(2, "0");
    semanas.push({
      numero: n,
      inicio: `${mes}-${dd(d)}`,
      fim: `${mes}-${dd(f)}`,
      dias: f - d + 1,
      rotulo: `${dd(d)}/${mes.slice(5)} a ${dd(f)}/${mes.slice(5)}`,
    });
  }
  return semanas;
}

export function noIntervalo(dia: string, inicio: string, fim: string) {
  return dia >= inicio && dia <= fim;
}

/** % do mês que já passou (100 para meses fechados, 0 para futuros). */
export function ritmoDoMes(mes: string, hoje: string) {
  const { inicio, fim, dias } = limitesDoMes(mes);
  if (hoje < inicio) return 0;
  if (hoje > fim) return 100;
  return (Number(hoje.slice(8, 10)) / dias) * 100;
}

export function taxa(n: number, d: number) {
  return d > 0 ? (n / d) * 100 : null;
}

export const CATEGORIAS_PADRAO = ["A", "B", "C", "D", "E"];

export function porCategoria(linhas: LinhaFunil[], categorias: string[]) {
  const lista = [...categorias, "sem"];
  return lista
    .map((c) => {
      const da = linhas.filter((l) => (c === "sem" ? !l.categoria : l.categoria === c) && l.lead_id);
      const t = totalizar(da);
      return { categoria: c, ...t };
    })
    .filter((c) => c.categoria !== "sem" || c.leads > 0);
}
