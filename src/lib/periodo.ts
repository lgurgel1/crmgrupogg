import {
  endOfDay,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { ptBR } from "date-fns/locale";

export type ChavePeriodo =
  | "tudo"
  | "hoje"
  | "7d"
  | "30d"
  | "mes"
  | "mes_passado"
  | "livre";

export const PRESETS: { chave: ChavePeriodo; rotulo: string }[] = [
  { chave: "tudo", rotulo: "Todo o período" },
  { chave: "hoje", rotulo: "Hoje" },
  { chave: "7d", rotulo: "7 dias" },
  { chave: "30d", rotulo: "30 dias" },
  { chave: "mes", rotulo: "Este mês" },
  { chave: "mes_passado", rotulo: "Mês passado" },
  { chave: "livre", rotulo: "Período livre" },
];

export const PERIODO_PADRAO: ChavePeriodo = "30d";

export type Periodo = {
  chave: ChavePeriodo;
  inicio: Date | null;
  fim: Date | null;
  rotulo: string;
};

function porExtenso(inicio: Date, fim: Date) {
  const mesmoAno = inicio.getFullYear() === fim.getFullYear();
  const a = format(inicio, mesmoAno ? "d 'de' MMM" : "d MMM yyyy", { locale: ptBR });
  const b = format(fim, "d MMM yyyy", { locale: ptBR });
  return `${a} a ${b}`;
}

export function resolverPeriodo(
  chave: ChavePeriodo,
  de?: string | null,
  ate?: string | null,
  agora = new Date(),
): Periodo {
  const achar = (c: ChavePeriodo) =>
    PRESETS.find((p) => p.chave === c)?.rotulo ?? "Período";

  switch (chave) {
    case "tudo":
      return { chave, inicio: null, fim: null, rotulo: achar("tudo") };
    case "hoje":
      return {
        chave,
        inicio: startOfDay(agora),
        fim: endOfDay(agora),
        rotulo: format(agora, "d 'de' MMMM", { locale: ptBR }),
      };
    case "7d": {
      const i = startOfDay(subDays(agora, 6));
      const f = endOfDay(agora);
      return { chave, inicio: i, fim: f, rotulo: porExtenso(i, f) };
    }
    case "30d": {
      const i = startOfDay(subDays(agora, 29));
      const f = endOfDay(agora);
      return { chave, inicio: i, fim: f, rotulo: porExtenso(i, f) };
    }
    case "mes": {
      const i = startOfMonth(agora);
      const f = endOfMonth(agora);
      return {
        chave,
        inicio: i,
        fim: f,
        rotulo: format(agora, "MMMM 'de' yyyy", { locale: ptBR }),
      };
    }
    case "mes_passado": {
      const anterior = subMonths(agora, 1);
      const i = startOfMonth(anterior);
      const f = endOfMonth(anterior);
      return {
        chave,
        inicio: i,
        fim: f,
        rotulo: format(anterior, "MMMM 'de' yyyy", { locale: ptBR }),
      };
    }
    case "livre": {
      const i = de ? startOfDay(new Date(de + "T00:00:00")) : null;
      const f = ate ? endOfDay(new Date(ate + "T00:00:00")) : null;
      if (!i || !f) {
        return { chave, inicio: null, fim: null, rotulo: "Período livre" };
      }
      return { chave, inicio: i, fim: f, rotulo: porExtenso(i, f) };
    }
  }
}

export function ehChavePeriodo(valor: string | null | undefined): valor is ChavePeriodo {
  return !!valor && PRESETS.some((p) => p.chave === valor);
}

export const CHAVE_STORAGE = "lustro:periodo";
