import { describe, expect, it } from "vitest";
import {
  dividirEtapas, faixaInicial, gerarResumo, horarioRetorno, preencherLigacao, reuniaoBlindada, removerMarcadores, secaoDoDocumento,
} from "@/lib/modo-ligacao";

const ROTEIRO = `# Playbook

Intro

## 1️⃣ Abertura
<!-- etapa:abertura -->

> Fala, [NOME]! Aqui é o [SEU NOME].

## 3. Qualificação (BANT)

### 2️⃣ Need
<!-- etapa:need -->

> Qual a dificuldade?

## 8️⃣ Blindar a reunião (evitar no-show)
<!-- etapa:blindar -->

> Posso contar com você às [HORÁRIO] do dia [DIA] com [NOME DO ESPECIALISTA]?
`;

describe("dividirEtapas", () => {
  const etapas = dividirEtapas(ROTEIRO);
  it("uma etapa por marcador, com o nome sem número nem emoji", () => {
    expect(etapas.map((e) => e.chave)).toEqual(["abertura", "need", "blindar"]);
    expect(etapas.map((e) => e.nome)).toEqual(["Abertura", "Need", "Blindar a reunião (evitar no-show)"]);
  });
  it("título solto no fim vira cabeçalho da etapa seguinte e marcadores somem", () => {
    expect(etapas[0]?.md).not.toContain("Qualificação");
    expect(etapas[1]?.md.startsWith("## 3. Qualificação (BANT)")).toBe(true);
    expect(etapas.some((e) => e.md.includes("<!--"))).toBe(false);
  });
  it("mantém o título exatamente como no documento", () => {
    expect(etapas[0]?.md.startsWith("## 1️⃣ Abertura")).toBe(true);
  });
});

describe("preencherLigacao", () => {
  const lead = { nome: "Carla Souza", empresa: null, segmento: "Agência de viagens" };
  it("preenche nome, seu nome e, depois do agendamento, dia, horário e especialista", () => {
    expect(preencherLigacao("[NOME] [SEU NOME] [EMPRESA]", { lead, seuNome: "Bruno" })).toBe("Carla Bruno sua agência");
    expect(preencherLigacao("[DIA] [HORÁRIO] [NOME DO ESPECIALISTA]", { lead, dia: "12/12", horario: "10:00", especialista: "Ana" })).toBe("12/12 10:00 Ana");
  });
  it("sem agendamento, os colchetes continuam", () => {
    expect(preencherLigacao("[DIA] [HORÁRIO 1]", { lead })).toBe("[DIA] [HORÁRIO 1]");
  });
});

it("seção Versão 2 vai até o próximo título ##", () => {
  const md = "## Versão 1: x\n\na\n\n## Versão 2: SDR é o closer (vende a própria reunião)\n\n> b\n\n## Se o lead hesitar\n\nc";
  expect(secaoDoDocumento(md, "Versão 2")).toBe("## Versão 2: SDR é o closer (vende a própria reunião)\n\n> b");
  expect(secaoDoDocumento(md, "Se o lead hesitar")).toBe("## Se o lead hesitar\n\nc");
});

it("remove marcadores de etapa", () => {
  expect(removerMarcadores("## A\n<!-- etapa:need -->\n\ntexto")).toBe("## A\n\ntexto");
});

it("faturamento do formulário pré-seleciona o chip", () => {
  expect(faixaInicial("Até R$20.000")).toBe("Até R$ 20 mil");
  expect(faixaInicial("R$50.000 a R$70.000")).toBe("R$ 40–70 mil");
  expect(faixaInicial("+R$200.000")).toBe("+R$ 100 mil");
  expect(faixaInicial(null)).toBeUndefined();
});

it("reunião blindada só com as 3 respostas", () => {
  expect(reuniaoBlindada({ blindar_confirmou: true, blindar_nao_falta: true, blindar_repetiu: true })).toBe(true);
  expect(reuniaoBlindada({ blindar_confirmou: true, blindar_nao_falta: true })).toBe(false);
  expect(reuniaoBlindada(null)).toBe(false);
});

it("resumo para o closer igual ao exemplo", () => {
  expect(gerarResumo({
    dificuldade: "Dependência de indicação", vendas_mes: 12, ticket_medio: 4500, faturamento: "R$ 40–70 mil",
    invest_marketing: 1000, onde_investe: ["Meta Ads"], prioridade: "agora", decisor: "com_socio", socio_nome: "Carlos",
    socio_participa: true, invest_viavel: "sim", blindar_confirmou: true, blindar_nao_falta: true, blindar_repetiu: true,
  })).toBe("Dificuldade: dependência de indicação. Vendas/mês: 12. Ticket: R$ 4.500. Faturamento: R$ 40–70 mil. Investe R$ 1.000/mês em Meta Ads. Prioridade: agora. Decide com o sócio (Carlos), que vai participar. Investimento: viável. Reunião blindada: sim (3/3).");
});

it("retorno amanhã às 9h no horário de Fortaleza", () => {
  expect(horarioRetorno("amanha", new Date("2026-12-10T23:30:00-03:00")).toISOString()).toBe("2026-12-11T12:00:00.000Z");
});

describe("introducaoRoteiro", () => {
  it("devolve o texto antes da primeira etapa, sem o título principal", async () => {
    const { introducaoRoteiro } = await import("@/lib/modo-ligacao");
    const md = "# Script\n\n**Objetivo do SDR:** qualificar\n\n## 1️⃣ Abertura\n<!-- etapa:abertura -->\n\n> Oi [NOME]\n";
    expect(introducaoRoteiro(md)).toBe("**Objetivo do SDR:** qualificar");
  });
});
