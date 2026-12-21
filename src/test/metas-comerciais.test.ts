import { describe, expect, it } from "vitest";
import { limitesDoMes, porCategoria, ritmoDoMes, semanasDoMes, taxa, totalizar, type LinhaFunil } from "@/lib/crm/funil-comercial";
import { fimDoContrato, clienteSchema } from "@/lib/cliente-schema";
import { leadsParaBastao } from "@/components/operacao/bastao";
import { montarAtualizacao, formDoCliente } from "@/components/operacao/cliente-detalhe";

const l = (nivel: number, dia: string, categoria: string | null = "A", valor: number | null = null, id = `${nivel}-${dia}`): LinhaFunil =>
  ({ lead_id: id, cliente_id: null, categoria, nivel, dia, valor });

describe("funil comercial", () => {
  it("conta cada nível e soma o valor das vendas", () => {
    const t = totalizar([l(1, "2026-12-01"), l(1, "2026-12-02"), l(3, "2026-12-02"), l(4, "2026-12-03"), l(5, "2026-12-04"), l(6, "2026-12-05", "A", 7500), { ...l(6, "2026-12-06", null, 3000), lead_id: null, cliente_id: "c" }], 480);
    expect(t).toEqual({ leads: 2, contatos: 1, reunioes_agendadas: 1, reunioes_realizadas: 1, vendas: 2, faturamento: 10500, investimento: 480 });
  });
  it("divide o mês em semanas fixas", () => {
    expect(limitesDoMes("2026-02")).toEqual({ inicio: "2026-02-01", fim: "2026-02-28", dias: 28 });
    const s = semanasDoMes("2026-12");
    expect(s.map((x) => [x.inicio, x.fim, x.dias])).toEqual([
      ["2026-12-01", "2026-12-07", 7], ["2026-12-08", "2026-12-14", 7], ["2026-12-15", "2026-12-21", 7], ["2026-12-22", "2026-12-28", 7], ["2026-12-29", "2026-12-31", 3],
    ]);
  });
  it("calcula o ritmo do mês", () => {
    expect(ritmoDoMes("2026-12", "2026-12-31")).toBe(100);
    expect(ritmoDoMes("2026-12", "2027-01-05")).toBe(100);
    expect(ritmoDoMes("2027-01", "2026-12-21")).toBe(0);
    expect(ritmoDoMes("2026-12", "2026-12-21")).toBeCloseTo(67.74, 1);
    expect(taxa(1, 0)).toBeNull();
  });
  it("agrupa por categoria e só mostra 'sem categoria' quando existe", () => {
    const r = porCategoria([l(1, "2026-12-01", "A", null, "x"), l(6, "2026-12-02", "A", 100, "x"), l(1, "2026-12-01", "B", null, "y")], ["A", "B", "C"]);
    expect(r.map((c) => [c.categoria, c.leads, c.vendas])).toEqual([["A", 1, 1], ["B", 1, 0], ["C", 0, 0]]);
    expect(porCategoria([l(1, "2026-12-01", null)], ["A"]).map((c) => c.categoria)).toEqual(["A", "sem"]);
  });
});

describe("contrato do cliente", () => {
  it("calcula o fim igual ao banco", () => {
    expect(fimDoContrato("2026-12-21", 1)).toBe("2027-01-20");
    expect(fimDoContrato("2026-12-21", 3)).toBe("2027-03-20");
    expect(fimDoContrato("2027-01-31", 1)).toBe("2027-02-27");
    expect(fimDoContrato("2026-01-01", 12)).toBe("2026-12-31");
    expect(fimDoContrato("", 3)).toBeNull();
  });
  it("cadastro aceita só o essencial", () => {
    const r = clienteSchema.safeParse({ organizacao_id: "8e074170-746b-4c30-8016-ec12483c1c93", lead_id: "", nome: "Diego", empresa: "", telefone: "", email: "", cnpj: "", instagram: "", cidade: "", plano: "", responsavel: "", briefing: "", faturamento_mensal: null, valor_mensal: null, valor_pago: 0, data_pagamento: "", inicio_contrato: "2026-12-21", duracao_contrato_meses: 3 });
    expect(r.success).toBe(true);
  });
});

describe("passagem de bastão", () => {
  const etapas = [{ id: "f", chave: "reuniao_realizada" }, { id: "g", chave: "ganho" }, { id: "n", chave: "novo" }];
  it("lista só leads em Fechamento que ainda não são clientes", () => {
    const v = "voatech", lu = "lustro";
    const leads = [{ id: "1", etapa_id: "f", organizacao_id: v }, { id: "2", etapa_id: "n", organizacao_id: v }, { id: "3", etapa_id: "f", organizacao_id: v }, { id: "4", etapa_id: "g", organizacao_id: v }, { id: "5", etapa_id: "f", organizacao_id: lu }];
    expect(leadsParaBastao(leads, etapas, [{ lead_id: "3" }], null, v).map((x) => x.id)).toEqual(["1"]);
    expect(leadsParaBastao(leads, etapas, [], "2", v).map((x) => x.id)).toEqual(["1", "2", "3"]);
    expect(leadsParaBastao(leads, etapas, [], null, lu).map((x) => x.id)).toEqual(["5"]);
  });
});

describe("edição do cliente", () => {
  const base = { id: "c", status: "ativo", responsavel: null, nome: "Diego", empresa: null, telefone: "5548984055852", email: null, cnpj: null, cidade: null, instagram: "Ultravelbrasil", faturamento_mensal: null, plano: "Tráfego", valor_mensal: 3000, valor_pago: null, data_pagamento: null, inicio_contrato: "2026-12-21", duracao_contrato_meses: 1, nps: null, briefing: null } as never;
  it("salva valor pago com a data e recalcula o fim", () => {
    const f = { ...formDoCliente(base), valor_pago: "3000", data_pagamento: "2026-12-21", duracao_contrato_meses: "3" };
    const r = montarAtualizacao(f);
    expect("dados" in r && r.dados).toMatchObject({ valor_pago: 3000, data_pagamento: "2026-12-21", duracao_contrato_meses: 3, fim_contrato: "2027-03-20", empresa: null });
  });
  it("pede a data quando há valor pago", () => {
    expect(montarAtualizacao({ ...formDoCliente(base), valor_pago: "100" })).toEqual({ erro: "Informe a data do pagamento." });
  });
});
