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
export const FUSO_EXIBICAO = "America/Fortaleza";
const OFFSET_FORTALEZA = "-03:00";

export type Periodo = {
  chave: ChavePeriodo;
  inicio: Date | null;
  fim: Date | null;
  rotulo: string;
};

function partesLocais(data: Date) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO_EXIBICAO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(data);
  const numero = (tipo: string) =>
    Number(partes.find((parte) => parte.type === tipo)?.value);
  return { ano: numero("year"), mes: numero("month"), dia: numero("day") };
}

function isoDia({ ano, mes, dia }: { ano: number; mes: number; dia: number }) {
  return `${String(ano).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function deslocarDias(data: Date, dias: number) {
  const { ano, mes, dia } = partesLocais(data);
  // Meio-dia UTC mantém a mesma data civil em Fortaleza ao reaproveitar o Date.
  return new Date(Date.UTC(ano, mes - 1, dia + dias, 12));
}

function inicioDia(data: string) {
  return new Date(`${data}T00:00:00${OFFSET_FORTALEZA}`);
}

function fimDia(data: string) {
  return new Date(`${data}T23:59:59.999${OFFSET_FORTALEZA}`);
}

function intervaloDias(inicio: Date, fim: Date) {
  const i = isoDia(partesLocais(inicio));
  const f = isoDia(partesLocais(fim));
  return { inicio: inicioDia(i), fim: fimDia(f) };
}

function dataExtenso(data: Date, incluirAno: boolean) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO_EXIBICAO,
    day: "numeric",
    month: "short",
    ...(incluirAno ? { year: "numeric" } : {}),
  })
    .format(data)
    .replaceAll(".", "");
}

function porExtenso(inicio: Date, fim: Date) {
  const mesmoAno = partesLocais(inicio).ano === partesLocais(fim).ano;
  return `${dataExtenso(inicio, !mesmoAno)} a ${dataExtenso(fim, true)}`;
}

function intervaloMes(ano: number, mes: number) {
  const primeiro = isoDia({ ano, mes, dia: 1 });
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const ultimo = isoDia({ ano, mes, dia: ultimoDia });
  return { inicio: inicioDia(primeiro), fim: fimDia(ultimo) };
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
    case "hoje": {
      const intervalo = intervaloDias(agora, agora);
      return {
        chave,
        ...intervalo,
        rotulo: new Intl.DateTimeFormat("pt-BR", {
          timeZone: FUSO_EXIBICAO,
          day: "numeric",
          month: "long",
        }).format(agora),
      };
    }
    case "7d": {
      const inicio = deslocarDias(agora, -6);
      return { chave, ...intervaloDias(inicio, agora), rotulo: porExtenso(inicio, agora) };
    }
    case "30d": {
      const inicio = deslocarDias(agora, -29);
      return { chave, ...intervaloDias(inicio, agora), rotulo: porExtenso(inicio, agora) };
    }
    case "mes": {
      const { ano, mes } = partesLocais(agora);
      return {
        chave,
        ...intervaloMes(ano, mes),
        rotulo: new Intl.DateTimeFormat("pt-BR", {
          timeZone: FUSO_EXIBICAO,
          month: "long",
          year: "numeric",
        }).format(agora),
      };
    }
    case "mes_passado": {
      const { ano, mes } = partesLocais(agora);
      const anterior = new Date(Date.UTC(ano, mes - 2, 1));
      return {
        chave,
        ...intervaloMes(anterior.getUTCFullYear(), anterior.getUTCMonth() + 1),
        rotulo: new Intl.DateTimeFormat("pt-BR", {
          timeZone: "UTC",
          month: "long",
          year: "numeric",
        }).format(anterior),
      };
    }
    case "livre": {
      if (!de || !ate) {
        return { chave, inicio: null, fim: null, rotulo: "Período livre" };
      }
      const inicio = inicioDia(de);
      const fim = fimDia(ate);
      if (!Number.isFinite(inicio.getTime()) || !Number.isFinite(fim.getTime())) {
        return { chave, inicio: null, fim: null, rotulo: "Período livre" };
      }
      return { chave, inicio, fim, rotulo: porExtenso(inicio, fim) };
    }
  }
}

export function ehChavePeriodo(valor: string | null | undefined): valor is ChavePeriodo {
  return !!valor && PRESETS.some((p) => p.chave === valor);
}

export const CHAVE_STORAGE = "lustro:periodo";
