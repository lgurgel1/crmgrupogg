// Regras financeiras do Grupo GG (MRR, TCV, recebíveis, despesas e rateio).
// Funções puras: a tela só soma o que estas funções devolvem.

export type ContratoBase = {
  tipo: string;
  valor_mensal: number | null;
  valor_total: number | null;
  parcelas: number;
  inicio: string;
  fim: string | null;
  fechado_em: string;
  dia_vencimento: number | null;
  status: string;
  cancelado_em: string | null;
};

export type RecebivelNovo = { numero: number; vencimento: string; valor: number };

const iso = (d: Date) => d.toISOString().slice(0, 10);
const fimDoMes = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return iso(new Date(Date.UTC(a, m, 0)));
};
const somarMeses = (data: string, n: number, dia: number) => {
  const [a, m] = data.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(a, m - 1 + n, Math.min(dia, ultimo))));
};
const centavos = (n: number) => Math.round(n * 100) / 100;

/** MRR: uma cobrança por mês de vigência (12 se não houver fim). TCV: o total dividido nas parcelas, sem repetir o valor cheio. */
export function gerarRecebiveis(c: ContratoBase): RecebivelNovo[] {
  const dia = c.dia_vencimento || Number(c.inicio.slice(8, 10)) || 1;
  if (c.tipo === "mrr") {
    const valor = Number(c.valor_mensal) || 0;
    if (valor <= 0) return [];
    let meses = 12;
    if (c.fim) {
      const [a1, m1] = c.inicio.split("-").map(Number);
      const [a2, m2] = c.fim.split("-").map(Number);
      meses = Math.max(1, (a2 - a1) * 12 + (m2 - m1) + 1);
    }
    return Array.from({ length: meses }, (_, i) => ({ numero: i + 1, vencimento: somarMeses(c.inicio, i, dia), valor }));
  }
  const total = Number(c.valor_total) || 0;
  const n = Math.max(1, c.parcelas || 1);
  if (total <= 0) return [];
  const parcela = Math.floor((total / n) * 100) / 100;
  return Array.from({ length: n }, (_, i) => ({
    numero: i + 1,
    vencimento: somarMeses(c.inicio, i, dia),
    valor: i === n - 1 ? centavos(total - parcela * (n - 1)) : parcela,
  }));
}

/** Contrato MRR ativo em algum dia do mês (yyyy-MM). */
export function mrrAtivoNoMes(c: ContratoBase, mes: string) {
  if (c.tipo !== "mrr") return false;
  const ini = `${mes}-01`, fim = fimDoMes(mes);
  if (c.inicio > fim) return false;
  if (c.fim && c.fim < ini) return false;
  if (c.cancelado_em && c.cancelado_em < ini) return false;
  return true;
}

export function mrrDoMes(contratos: ContratoBase[], mes: string) {
  return centavos(contratos.filter((c) => mrrAtivoNoMes(c, mes)).reduce((s, c) => s + (Number(c.valor_mensal) || 0), 0));
}

const mesAnterior = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return iso(new Date(Date.UTC(a, m - 2, 1))).slice(0, 7);
};

/** MRR final = inicial + novo - cancelado (contratos que terminam ou são cancelados no mês saem no mês seguinte). */
export function movimentoMrr(contratos: ContratoBase[], mes: string) {
  const ant = mesAnterior(mes);
  const mrr = contratos.filter((c) => c.tipo === "mrr");
  const v = (c: ContratoBase) => Number(c.valor_mensal) || 0;
  const inicial = mrr.filter((c) => mrrAtivoNoMes(c, ant) && !(c.cancelado_em && c.cancelado_em.slice(0, 7) === ant) && !(c.fim && c.fim.slice(0, 7) === ant)).reduce((s, c) => s + v(c), 0);
  const novo = mrr.filter((c) => c.inicio.slice(0, 7) === mes).reduce((s, c) => s + v(c), 0);
  const cancelado = mrr.filter((c) => (c.cancelado_em && c.cancelado_em.slice(0, 7) === mes) || (!c.cancelado_em && c.fim && c.fim.slice(0, 7) === mes)).reduce((s, c) => s + v(c), 0);
  return { inicial: centavos(inicial), novo: centavos(novo), cancelado: centavos(cancelado), final: centavos(inicial + novo - cancelado) };
}

/** TCV fechado no período: o valor total entra uma única vez, na data de fechamento. */
export function tcvFechado(contratos: ContratoBase[], inicio: string, fim: string) {
  return centavos(contratos.filter((c) => c.tipo === "tcv" && c.status !== "cancelado" && c.fechado_em >= inicio && c.fechado_em <= fim).reduce((s, c) => s + (Number(c.valor_total) || 0), 0));
}

export type RecebivelBase = { vencimento: string; valor: number; valor_recebido: number; recebido_em: string | null; status: string };

/** Separa previsto (vencimentos no período) de recebido (dinheiro que entrou no período). */
export function resumoRecebiveis(rs: RecebivelBase[], inicio: string, fim: string, hojeIso: string) {
  const ativos = rs.filter((r) => r.status !== "cancelado");
  const previsto = ativos.filter((r) => r.vencimento >= inicio && r.vencimento <= fim).reduce((s, r) => s + Number(r.valor), 0);
  const recebido = ativos.filter((r) => r.recebido_em && r.recebido_em >= inicio && r.recebido_em <= fim).reduce((s, r) => s + Number(r.valor_recebido), 0);
  const atrasado = ativos.filter((r) => r.vencimento < hojeIso && Number(r.valor_recebido) < Number(r.valor)).reduce((s, r) => s + (Number(r.valor) - Number(r.valor_recebido)), 0);
  return { previsto: centavos(previsto), recebido: centavos(recebido), atrasado: centavos(atrasado) };
}

export function statusRecebivel(r: RecebivelBase, hojeIso: string) {
  if (r.status === "cancelado") return "cancelado";
  if (Number(r.valor_recebido) >= Number(r.valor)) return "pago";
  if (Number(r.valor_recebido) > 0) return "parcial";
  return r.vencimento < hojeIso ? "atrasado" : "pendente";
}

export type DespesaBase = { id: string; organizacao_id: string; natureza: string; valor: number; data: string; status: string };
export type RateioBase = { despesa_id: string; organizacao_id: string; valor: number };

/**
 * Consolidado (Grupo GG): cada despesa conta uma vez pelo valor original.
 * Empresa: despesas próprias + a parte dela nos rateios do grupo.
 */
export function totalDespesas(
  despesas: DespesaBase[],
  rateios: RateioBase[],
  inicio: string,
  fim: string,
  empresa: { id: string; consolidadora: boolean },
  datasDoRateio: Record<string, string> = {},
) {
  const noPeriodo = (d: string) => d >= inicio && d <= fim;
  const validas = despesas.filter((d) => d.status !== "cancelado" && noPeriodo(d.data));
  if (empresa.consolidadora) {
    const fixas = validas.filter((d) => d.natureza === "fixa").reduce((s, d) => s + Number(d.valor), 0);
    const variaveis = validas.filter((d) => d.natureza === "variavel").reduce((s, d) => s + Number(d.valor), 0);
    return { fixas: centavos(fixas), variaveis: centavos(variaveis), rateio: 0, total: centavos(fixas + variaveis) };
  }
  const proprias = validas.filter((d) => d.organizacao_id === empresa.id);
  const fixas = proprias.filter((d) => d.natureza === "fixa").reduce((s, d) => s + Number(d.valor), 0);
  const variaveis = proprias.filter((d) => d.natureza === "variavel").reduce((s, d) => s + Number(d.valor), 0);
  const rateio = rateios
    .filter((r) => r.organizacao_id === empresa.id && (!datasDoRateio[r.despesa_id] || noPeriodo(datasDoRateio[r.despesa_id])))
    .reduce((s, r) => s + Number(r.valor), 0);
  return { fixas: centavos(fixas), variaveis: centavos(variaveis), rateio: centavos(rateio), total: centavos(fixas + variaveis + rateio) };
}

/** O rateio precisa fechar exatamente no valor original. */
export function rateioFecha(valor: number, partes: number[]) {
  return Math.abs(centavos(partes.reduce((s, p) => s + p, 0)) - centavos(valor)) < 0.005;
}
