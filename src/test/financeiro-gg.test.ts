import { describe, expect, it } from "vitest";
import { gerarRecebiveis, movimentoMrr, mrrDoMes, rateioFecha, resumoRecebiveis, tcvFechado, totalDespesas, type ContratoBase } from "@/lib/financeiro-gg";

const base: ContratoBase = { tipo: "mrr", valor_mensal: 3000, valor_total: null, parcelas: 1, inicio: "2026-01-15", fim: "2026-06-30", fechado_em: "2026-01-10", dia_vencimento: 10, status: "ativo", cancelado_em: null };

describe("financeiro Grupo GG", () => {
  it("TCV de 12.000 em 3 parcelas gera 3 cobranças de 4.000, não 12.000 por mês", () => {
    const r = gerarRecebiveis({ ...base, tipo: "tcv", valor_mensal: null, valor_total: 12000, parcelas: 3 });
    expect(r.map((x) => x.valor)).toEqual([4000, 4000, 4000]);
    expect(r.map((x) => x.vencimento)).toEqual(["2026-01-10", "2026-02-10", "2026-03-10"]);
  });
  it("MRR gera uma cobrança por mês de vigência", () => {
    expect(gerarRecebiveis(base)).toHaveLength(6);
  });
  it("TCV fechado conta o total uma única vez no mês de fechamento", () => {
    const c = { ...base, tipo: "tcv", valor_total: 12000, parcelas: 3 };
    expect(tcvFechado([c], "2026-01-01", "2026-01-31")).toBe(12000);
    expect(tcvFechado([c], "2026-02-01", "2026-02-28")).toBe(0);
  });
  it("MRR ativo não conta como recebido", () => {
    const r = resumoRecebiveis([{ vencimento: "2026-02-10", valor: 3000, valor_recebido: 0, recebido_em: null, status: "pendente" }], "2026-02-01", "2026-02-28", "2026-02-05");
    expect(r).toEqual({ previsto: 3000, recebido: 0, atrasado: 0 });
  });
  it("MRR final = inicial + novo - cancelado", () => {
    const novo = { ...base, inicio: "2026-03-01", valor_mensal: 1000 };
    const canc = { ...base, cancelado_em: "2026-03-20" };
    expect(movimentoMrr([base, novo, canc], "2026-03")).toEqual({ inicial: 6000, novo: 1000, cancelado: 3000, final: 4000 });
    expect(mrrDoMes([base], "2026-07")).toBe(0);
  });
  it("despesa de 400 rateada 250/150 conta 400 no consolidado e 250 na Lustro", () => {
    const d = [{ id: "d1", organizacao_id: "gg", natureza: "fixa", valor: 400, data: "2026-02-05", status: "pendente" }];
    const r = [{ despesa_id: "d1", organizacao_id: "lustro", valor: 250 }, { despesa_id: "d1", organizacao_id: "voa", valor: 150 }];
    expect(totalDespesas(d, r, "2026-02-01", "2026-02-28", { id: "gg", consolidadora: true }).total).toBe(400);
    expect(totalDespesas([], r, "2026-02-01", "2026-02-28", { id: "lustro", consolidadora: false }).total).toBe(250);
    expect(rateioFecha(400, [250, 150])).toBe(true);
    expect(rateioFecha(400, [200, 150])).toBe(false);
  });
});
