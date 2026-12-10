/**
 * Regras do retorno com data e hora escolhidas. Tudo em horário de Recife
 * (America/Fortaleza, UTC-3 o ano todo); o banco recebe data e hora como
 * texto, sem conversão para UTC.
 */
const FUSO = "America/Fortaleza";
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS_CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export type ValorRetorno = { data: string; hora: string; nota: string };
export type AtalhoRetorno = { id: string; rotulo: string; data: string; hora: string; desabilitado: boolean };

/** Data (AAAA-MM-DD) e hora (HH:MM) de um instante, no fuso de Recife. */
export function partesFortaleza(instante: Date | string) {
  const d = typeof instante === "string" ? new Date(instante) : instante;
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { data: `${v("year")}-${v("month")}-${v("day")}`, hora: `${v("hour")}:${v("minute")}` };
}

export function horaValida(hora: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
}

export function dataValida(data: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(data) && Number.isFinite(new Date(`${data}T12:00:00Z`).getTime());
}

/** Instante correspondente a uma data e hora de Recife. */
export function instanteLocal(data: string, hora: string) {
  return new Date(`${data}T${hora}:00-03:00`);
}

export function jaPassou(data: string, hora: string, agora = new Date()) {
  if (!dataValida(data) || !horaValida(hora)) return true;
  return instanteLocal(data, hora).getTime() <= agora.getTime();
}

function somarDias(data: string, dias: number) {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function diaDaSemana(data: string) {
  return new Date(`${data}T12:00:00Z`).getUTCDay();
}

/** Horários de 15 em 15 minutos, das 07:00 às 21:45. */
export function horariosRetorno() {
  const lista: string[] = [];
  for (let h = 7; h <= 21; h++) for (const m of [0, 15, 30, 45]) lista.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  return lista;
}

export function atalhosRetorno(agora = new Date()): AtalhoRetorno[] {
  const hoje = partesFortaleza(agora).data;
  const amanha = somarDias(hoje, 1);
  const ateSegunda = ((8 - diaDaSemana(hoje)) % 7) || 7;
  const emHoras = (horas: number) => partesFortaleza(new Date(agora.getTime() + horas * 3_600_000));
  const base = [
    { id: "1h", rotulo: "Em 1 h", ...emHoras(1) },
    { id: "2h", rotulo: "Em 2 h", ...emHoras(2) },
    { id: "hoje18", rotulo: "Hoje 18:00", data: hoje, hora: "18:00" },
    { id: "amanha9", rotulo: "Amanhã 09:00", data: amanha, hora: "09:00" },
    { id: "amanha14", rotulo: "Amanhã 14:00", data: amanha, hora: "14:00" },
    { id: "segunda9", rotulo: "Próxima segunda 09:00", data: somarDias(hoje, ateSegunda), hora: "09:00" },
  ];
  return base.map((a) => ({ ...a, desabilitado: jaPassou(a.data, a.hora, agora) }));
}

function diaMes(data: string) {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}

/** "quinta, 11/12 às 15:30" */
export function textoRetorno(data: string, hora: string) {
  return `${DIAS[diaDaSemana(data)]}, ${diaMes(data)} às ${hora}`;
}

/** "qui, 11/12 às 15:30" */
export function textoRetornoCurto(data: string, hora: string) {
  return `${DIAS_CURTOS[diaDaSemana(data)]}, ${diaMes(data)} às ${hora}`;
}

export function hojeFortaleza(agora = new Date()) {
  return partesFortaleza(agora).data;
}

/** Valor inicial do seletor a partir do retorno salvo (proxima_acao_em e retorno_nota). */
export function valorInicialRetorno(proximaAcaoEm: string | null | undefined, nota: string | null | undefined): ValorRetorno {
  if (proximaAcaoEm && Number.isFinite(new Date(proximaAcaoEm).getTime())) {
    return { ...partesFortaleza(proximaAcaoEm), nota: nota ?? "" };
  }
  return { data: "", hora: "", nota: nota ?? "" };
}

/** Etapas em que o retorno pode ser agendado manualmente. */
export const ETAPAS_COM_RETORNO = ["novo", "tentando_contato", "contatado", "reuniao_realizada"];
