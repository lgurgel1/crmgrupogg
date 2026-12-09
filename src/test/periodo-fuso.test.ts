import { describe, expect, it } from "vitest";
import { resolverPeriodo } from "@/lib/periodo";

describe("período no fuso de exibição", () => {
  it("usa o dia de America/Fortaleza mesmo quando o UTC já virou", () => {
    const agora = new Date("2026-12-09T02:00:00.000Z");
    const periodo = resolverPeriodo("hoje", null, null, agora);
    expect(periodo.inicio?.toISOString()).toBe("2026-12-08T03:00:00.000Z");
    expect(periodo.fim?.toISOString()).toBe("2026-12-09T02:59:59.999Z");
  });

  it("calcula 30 dias sem deslocar a data inicial", () => {
    const periodo = resolverPeriodo("30d", null, null, new Date("2026-12-09T12:00:00Z"));
    expect(periodo.inicio?.toISOString()).toBe("2026-11-10T03:00:00.000Z");
    expect(periodo.fim?.toISOString()).toBe("2026-12-10T02:59:59.999Z");
  });

  it("limita o mês pelo calendário de Fortaleza", () => {
    const periodo = resolverPeriodo("mes", null, null, new Date("2026-12-09T12:00:00Z"));
    expect(periodo.inicio?.toISOString()).toBe("2026-12-01T03:00:00.000Z");
    expect(periodo.fim?.toISOString()).toBe("2027-01-01T02:59:59.999Z");
  });
});
