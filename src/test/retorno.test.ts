import { describe, expect, it } from "vitest";
import { atalhosRetorno, horariosRetorno, jaPassou, partesFortaleza, textoRetorno, textoRetornoCurto, valorInicialRetorno } from "@/lib/retorno";

// quinta, 10/12/2026 às 17:22 em Recife
const agora = new Date("2026-12-10T20:22:00Z");

describe("retorno com data e hora de Recife", () => {
  it("lê proxima_acao_em no fuso de Recife, não no do navegador", () => {
    expect(partesFortaleza("2026-12-11T18:30:00Z")).toEqual({ data: "2026-12-11", hora: "15:30" });
    expect(valorInicialRetorno("2026-12-11T18:30:00Z", "depois do almoço")).toEqual({ data: "2026-12-11", hora: "15:30", nota: "depois do almoço" });
  });

  it("monta os atalhos e desabilita os que já passaram", () => {
    const a = Object.fromEntries(atalhosRetorno(agora).map((x) => [x.id, x]));
    expect(a["1h"]).toMatchObject({ data: "2026-12-10", hora: "18:22", desabilitado: false });
    expect(a["hoje18"]).toMatchObject({ data: "2026-12-10", hora: "18:00", desabilitado: false });
    expect(a["amanha9"]).toMatchObject({ data: "2026-12-11", hora: "09:00" });
    expect(a["segunda9"]).toMatchObject({ data: "2026-12-14", hora: "09:00" });
    const noite = Object.fromEntries(atalhosRetorno(new Date("2026-12-10T22:00:00Z")).map((x) => [x.id, x]));
    expect(noite["hoje18"]?.desabilitado).toBe(true);
  });

  it("recusa horário passado", () => {
    expect(jaPassou("2026-12-10", "17:00", agora)).toBe(true);
    expect(jaPassou("2026-12-11", "15:30", agora)).toBe(false);
  });

  it("oferece horários de 15 em 15 minutos das 07:00 às 21:45", () => {
    const h = horariosRetorno();
    expect(h[0]).toBe("07:00");
    expect(h.at(-1)).toBe("21:45");
    expect(h).toHaveLength(60);
  });

  it("escreve a prévia e o aviso", () => {
    expect(textoRetorno("2026-12-11", "15:30")).toBe("sexta, 11/12 às 15:30");
    expect(textoRetornoCurto("2026-12-11", "15:30")).toBe("sex, 11/12 às 15:30");
  });
});
