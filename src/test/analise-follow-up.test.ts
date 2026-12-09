import { describe, expect, it } from "vitest";
import {
  agruparDesempenho,
  emHorarioComercial,
  filtrarLeadsAnalise,
  formatarDuracao,
  funilFollowUp,
  ligacoesPorFaixa,
  periodoAnterior,
  respostasPorPasso,
  resumirFollowUp,
  serieDiaria,
  type MetricaLead,
} from "@/lib/analise-follow-up";

function lead(valores: Partial<MetricaLead> = {}): MetricaLead {
  return {
    ad_name: null,
    adset_name: null,
    cadencia_passo: null,
    cadencia_status: null,
    campaign_name: null,
    categoria: null,
    closer_id: null,
    eh_teste: false,
    etapa_chave: null,
    funil_id: null,
    ganho: false,
    lead_id: crypto.randomUUID(),
    ligacoes_atendidas: 0,
    nome: "Lead",
    organizacao_id: "lustro",
    origem: null,
    passo_resposta: null,
    perdido: false,
    primeira_ligacao_em: null,
    primeiro_contato_em: null,
    recebido_em: "2026-12-01T12:00:00Z",
    reuniao_realizada: false,
    segmento: null,
    segundos_ate_primeira_ligacao: null,
    teve_reuniao: false,
    total_ligacoes: 0,
    utm_source: null,
    valor_fechado: null,
    ...valores,
  };
}

describe("análise de follow up", () => {
  it("sempre exclui testes e filtra recebimento, empresa e período", () => {
    const linhas = [
      lead({ lead_id: "valido", recebido_em: "2026-12-02T12:00:00Z" }),
      lead({ lead_id: "teste", eh_teste: true }),
      lead({ lead_id: "outra", organizacao_id: "voatech" }),
      lead({ lead_id: "fora", recebido_em: "2026-11-30T12:00:00Z" }),
    ];
    const filtrados = filtrarLeadsAnalise(linhas, {
      inicio: new Date("2026-12-01T03:00:00Z"),
      fim: new Date("2026-12-31T02:59:59Z"),
      empresaId: "lustro",
    });
    expect(filtrados.map((item) => item.lead_id)).toEqual(["valido"]);
  });

  it("horário comercial inclui 8h e 19h59, mas exclui 7h59 e 20h em Fortaleza", () => {
    expect(emHorarioComercial("2026-12-01T10:59:00Z")).toBe(false);
    expect(emHorarioComercial("2026-12-01T11:00:00Z")).toBe(true);
    expect(emHorarioComercial("2026-12-01T22:59:00Z")).toBe(true);
    expect(emHorarioComercial("2026-12-01T23:00:00Z")).toBe(false);
  });

  it("calcula média, mediana e até 5 minutos sobre todos os leads recebidos", () => {
    const resumo = resumirFollowUp([
      lead({ primeira_ligacao_em: "2026-12-01T12:05:00Z", segundos_ate_primeira_ligacao: 300 }),
      lead({ primeira_ligacao_em: "2026-12-01T12:15:00Z", segundos_ate_primeira_ligacao: 900 }),
      lead({ primeira_ligacao_em: "2026-12-01T13:00:00Z", segundos_ate_primeira_ligacao: 3600 }),
      lead(),
    ]);
    expect(resumo.tempoMedio).toBe(1600);
    expect(resumo.tempoMediano).toBe(900);
    expect(resumo.percentualAte5).toBe(25);
    expect(formatarDuracao(resumo.tempoMedio)).toBe("27 min");
    expect(formatarDuracao(7530)).toBe("2 h 06 min");
  });

  it("atendimento divide a soma de ligações atendidas pela soma de todas as ligações", () => {
    const resumo = resumirFollowUp([
      lead({ primeira_ligacao_em: "2026-12-01T12:00:00Z", total_ligacoes: 3, ligacoes_atendidas: 1 }),
      lead({ total_ligacoes: 1, ligacoes_atendidas: 0 }),
    ]);
    expect(resumo.taxaAtendimento).toBe(25);
    expect(resumo.nuncaLigados).toBe(1);
    expect(resumo.percentualNuncaLigados).toBe(50);
  });

  it("monta o funil com conversão de cada etapa em relação à anterior", () => {
    const resumo = resumirFollowUp([
      lead({ primeira_ligacao_em: "2026-12-01T12:00:00Z", primeiro_contato_em: "2026-12-01T12:01:00Z", teve_reuniao: true, reuniao_realizada: true, ganho: true }),
      lead({ primeira_ligacao_em: "2026-12-01T12:00:00Z", primeiro_contato_em: "2026-12-01T12:01:00Z", teve_reuniao: true }),
      lead({ primeira_ligacao_em: "2026-12-01T12:00:00Z" }),
      lead(),
    ]);
    expect(funilFollowUp(resumo).map((etapa) => etapa.quantidade)).toEqual([4, 3, 2, 2, 1, 1]);
    const conversoes = funilFollowUp(resumo).map((etapa) => etapa.conversao);
    expect(conversoes[2]).toBeCloseTo(66.6667, 4);
    expect([conversoes[0], conversoes[1], conversoes[3], conversoes[4], conversoes[5]]).toEqual([100, 75, 100, 50, 100]);
  });

  it("compara com os sete dias imediatamente anteriores", () => {
    const anterior = periodoAnterior({
      inicio: new Date("2026-12-08T03:00:00Z"),
      fim: new Date("2026-12-15T02:59:59.999Z"),
    });
    expect(anterior.inicio?.toISOString()).toBe("2026-12-01T03:00:00.000Z");
    expect(anterior.fim?.toISOString()).toBe("2026-12-08T02:59:59.999Z");
  });

  it("conta respostas somente nos passos 1 a 9", () => {
    const resultado = respostasPorPasso([
      lead({ passo_resposta: 1 }),
      lead({ passo_resposta: 1 }),
      lead({ passo_resposta: 9 }),
      lead({ passo_resposta: 10 }),
    ]);
    expect(resultado[0]?.quantidade).toBe(2);
    expect(resultado[8]?.quantidade).toBe(1);
    expect(resultado.reduce((total, item) => total + item.quantidade, 0)).toBe(3);
  });

  it("usa os seis limites de tempo até a primeira ligação", () => {
    const segundos = [300, 301, 1800, 1801, 7200, 7201, 86400, 86401];
    const linhas = segundos.map((tempo) => lead({ primeira_ligacao_em: "2026-12-01T12:00:00Z", segundos_ate_primeira_ligacao: tempo }));
    linhas.push(lead());
    expect(ligacoesPorFaixa(linhas).map((item) => item.quantidade)).toEqual([1, 2, 2, 2, 1, 1]);
  });

  it("agrupa anúncios sem identificação e ordena por quantidade de leads", () => {
    const grupos = agruparDesempenho([
      lead({ ad_name: "Criativo A", campaign_name: "Campanha 1", primeiro_contato_em: "2026-12-01T12:00:00Z" }),
      lead({ ad_name: "Criativo A", campaign_name: "Campanha 1" }),
      lead(),
    ], "ad_name");
    expect(grupos.map((grupo) => grupo.nome)).toEqual(["Criativo A", "Sem anúncio identificado"]);
    expect(grupos[0]?.campanha).toBe("Campanha 1");
    expect(grupos[0]?.percentualContatados).toBe(50);
  });

  it("mantém dias sem leads na linha diária e calcula o tempo médio por dia", () => {
    const serie = serieDiaria([
      lead({ recebido_em: "2026-12-01T12:00:00Z", primeira_ligacao_em: "2026-12-01T12:05:00Z", segundos_ate_primeira_ligacao: 300 }),
      lead({ recebido_em: "2026-12-03T12:00:00Z" }),
    ], { inicio: new Date("2026-12-01T03:00:00Z"), fim: new Date("2026-12-04T02:59:59Z") });
    expect(serie.map((dia) => dia.leads)).toEqual([1, 0, 1]);
    expect(serie.map((dia) => dia.tempoMedio)).toEqual([300, null, null]);
  });
});
