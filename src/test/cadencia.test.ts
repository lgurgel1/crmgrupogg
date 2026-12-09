import { describe, expect, it } from "vitest";
import {
  chaveAcaoFila,
  cronometroPrimeiraLigacao,
  divisoesFila,
  formatarHorarioAcao,
  formatarTempoRelativo,
  indicadorPrimeiraLigacao,
  lerPassoCadencia,
  minutosAteAmanha8,
  rotuloAcaoFila,
  textoDaAcao,
  textoProximaAcao,
  trechosEntreColchetes,
  type FilaCadencia,
} from "@/lib/cadencia";

const recebido = "2026-12-09T12:00:00.000Z";

describe("cadência de follow up", () => {
  it("usa verde até 4 min, amarelo de 5 a 30 e vermelho acima de 30", () => {
    expect(cronometroPrimeiraLigacao({ recebido_em: recebido, primeira_ligacao_em: null }, new Date("2026-12-09T12:04:59Z")).cor).toBe("ok");
    expect(cronometroPrimeiraLigacao({ recebido_em: recebido, primeira_ligacao_em: null }, new Date("2026-12-09T12:05:00Z")).cor).toBe("warn");
    expect(cronometroPrimeiraLigacao({ recebido_em: recebido, primeira_ligacao_em: null }, new Date("2026-12-09T12:30:59Z")).cor).toBe("warn");
    expect(cronometroPrimeiraLigacao({ recebido_em: recebido, primeira_ligacao_em: null }, new Date("2026-12-09T12:31:00Z")).cor).toBe("red");
  });

  it("fixa o tempo da primeira ligação depois que ela acontece", () => {
    expect(cronometroPrimeiraLigacao({ recebido_em: recebido, primeira_ligacao_em: "2026-12-09T12:18:00Z" }).texto).toBe("Ligou em 18 min");
  });

  it("mostra atraso e o horário de hoje em America/Fortaleza", () => {
    expect(textoProximaAcao("2026-12-09T12:00:00Z", new Date("2026-12-09T12:20:00Z"))).toEqual({ texto: "Atrasado 20 min", vencido: true });
    expect(textoProximaAcao("2026-12-09T17:00:00Z", new Date("2026-12-09T12:20:00Z"))?.texto).toBe("Hoje, 14:00");
  });

  it("separa atrasados, hoje e próximos, sempre sem testes", () => {
    const item = (lead_id: string, proxima_acao_em: string, vencido: boolean, eh_teste = false) => ({ lead_id, proxima_acao_em, vencido, eh_teste }) as FilaCadencia;
    const fila = [
      item("a", "2026-12-09T11:00:00Z", true),
      item("b", "2026-12-09T18:00:00Z", false),
      item("c", "2026-12-10T11:00:00Z", false),
      item("teste", "2026-12-09T10:00:00Z", true, true),
    ];
    const partes = divisoesFila(fila, new Date("2026-12-09T15:00:00Z"));
    expect(partes.atrasados.map((item) => item.lead_id)).toEqual(["a"]);
    expect(partes.hoje.map((item) => item.lead_id)).toEqual(["b"]);
    expect(partes.proximos.map((item) => item.lead_id)).toEqual(["c"]);
  });

  it("lê a resposta da RPC e destaca os trechos editáveis", () => {
    const passo = lerPassoCadencia({ passo: 1, total_passos: 9, titulo: "1ª ação", canal: "whatsapp", mensagem: "Olá, [NOME]", tem_passo: true });
    expect(passo.total_passos).toBe(9);
    expect(trechosEntreColchetes(passo.mensagem)).toEqual(["Olá, ", "[NOME]"]);
    expect(lerPassoCadencia(null).tem_passo).toBe(false);
  });

  it("calcula amanhã às 8h em Fortaleza", () => {
    expect(minutosAteAmanha8(new Date("2026-12-09T12:00:00Z"))).toBe(1380);
  });

  it("formata durações sem exibir 478 min ou 2217 min", () => {
    expect(formatarTempoRelativo(0)).toBe("agora");
    expect(formatarTempoRelativo(12.9)).toBe("12 min");
    expect(formatarTempoRelativo(478)).toBe("7 h");
    expect(formatarTempoRelativo(2217)).toBe("1 dia");
    expect(formatarTempoRelativo(4320)).toBe("3 dias");
  });

  it("formata hoje, amanhã e outros dias no fuso de Fortaleza", () => {
    const agora = new Date("2026-12-09T15:00:00Z");
    expect(formatarHorarioAcao("2026-12-09T17:00:00Z", agora)).toBe("Hoje, 14:00");
    expect(formatarHorarioAcao("2026-12-10T11:00:00Z", agora)).toBe("Amanhã, 08:00");
    expect(formatarHorarioAcao("2026-12-11T13:00:00Z", agora)).toBe("sex, 11/12 · 10:00");
  });

  it("usa os rótulos de ação definidos para cada canal", () => {
    expect(textoDaAcao("whatsapp", true)).toBe("Ligar + mensagem");
    expect(textoDaAcao("whatsapp_audio", true)).toBe("Ligar + áudio");
    expect(textoDaAcao("whatsapp_video", true)).toBe("Ligar + vídeo");
    expect(textoDaAcao("instagram", false)).toBe("Instagram (DM)");
    expect(textoDaAcao("whatsapp", false)).toBe("Mensagem");
  });

  it("só mostra Sem ligação em cadência ativa ou na etapa Novo", () => {
    const base = { recebido_em: recebido, primeira_ligacao_em: null, cadencia_status: "encerrada" };
    expect(indicadorPrimeiraLigacao(base, "contatado", new Date("2026-12-09T12:12:00Z"))).toBeNull();
    expect(indicadorPrimeiraLigacao(base, "novo", new Date("2026-12-09T12:12:00Z"))?.texto).toBe("Sem ligação · 12 min");
    expect(indicadorPrimeiraLigacao({ ...base, cadencia_status: "ativa" }, "tentando_contato", new Date("2026-12-09T12:12:00Z"))?.texto).toBe("Sem ligação · 12 min");
  });

  it("distingue duas ações do mesmo lead e rotula retorno e reunião", () => {
    const retorno = { tipo_acao: "retorno", lead_id: "a", reuniao_id: null, retorno_nota: "Definir próximo contato" } as FilaCadencia;
    const reuniao = { tipo_acao: "resultado_reuniao", lead_id: "a", reuniao_id: "r" } as FilaCadencia;
    expect(chaveAcaoFila(retorno)).not.toBe(chaveAcaoFila(reuniao));
    expect(rotuloAcaoFila(retorno)).toBe("Definir próximo contato");
    expect(rotuloAcaoFila(reuniao)).toBe("Registrar resultado da reunião");
  });
});
