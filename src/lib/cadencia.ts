import type { Database } from "@/types/database";
import { horaBr } from "@/lib/operacao";

export type FilaCadencia = Database["public"]["Views"]["vw_cadencia_fila"]["Row"];
export type TipoAcaoFila = "cadencia" | "retorno" | "confirmar_reuniao" | "resultado_reuniao";
export type CanalCadencia = "whatsapp" | "whatsapp_audio" | "whatsapp_video" | "instagram";

export type PassoCadencia = {
  tipo_acao: TipoAcaoFila;
  passo: number;
  total_passos: number;
  dia: number;
  titulo: string;
  objetivo: string | null;
  acao: string | null;
  canal: CanalCadencia;
  exige_ligacao: boolean;
  instrucoes: string | null;
  mensagem: string;
  whatsapp: string | null;
  instagram: string | null;
  proxima_acao_em: string | null;
  retorno_nota: string | null;
  cadencia_status: string | null;
  tem_passo: boolean;
  concluida: boolean;
};

export function diaFortaleza(data: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(
    typeof data === "string" ? new Date(data) : data,
  );
}

function registro(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};
}
function texto(valor: unknown) {
  return typeof valor === "string" && valor.trim() ? valor : null;
}
function numero(valor: unknown) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}
function tipoAcao(valor: unknown): TipoAcaoFila {
  return valor === "retorno" || valor === "confirmar_reuniao" || valor === "resultado_reuniao"
    ? valor
    : "cadencia";
}

export function lerPassoCadencia(valor: unknown): PassoCadencia {
  const o = registro(valor);
  const canal = texto(o.canal);
  return {
    tipo_acao: tipoAcao(o.tipo_acao),
    passo: numero(o.passo),
    total_passos: numero(o.total_passos),
    dia: numero(o.dia),
    titulo: texto(o.titulo) ?? "Follow up",
    objetivo: texto(o.objetivo),
    acao: texto(o.acao),
    canal: canal === "whatsapp_audio" || canal === "whatsapp_video" || canal === "instagram" ? canal : "whatsapp",
    exige_ligacao: o.exige_ligacao === true,
    instrucoes: texto(o.instrucoes),
    mensagem: typeof o.mensagem === "string" ? o.mensagem : "",
    whatsapp: texto(o.whatsapp),
    instagram: texto(o.instagram),
    proxima_acao_em: texto(o.proxima_acao_em),
    retorno_nota: texto(o.retorno_nota),
    cadencia_status: texto(o.cadencia_status),
    tem_passo: o.tem_passo === true || (o.tem_passo === undefined && "titulo" in o && o.concluida !== true),
    concluida: o.concluida === true,
  };
}

export function minutosEntre(inicio: string, fim: Date | string) {
  const final = typeof fim === "string" ? new Date(fim) : fim;
  return Math.max(0, Math.floor((final.getTime() - new Date(inicio).getTime()) / 60_000));
}

/** Recebe uma duração em minutos e nunca expõe durações longas em minutos. */
export function formatarTempoRelativo(duracao: number) {
  const minutos = Math.max(0, Math.floor(duracao));
  if (minutos < 1) return "agora";
  if (minutos < 60) return `${minutos} min`;
  if (minutos < 24 * 60) return `${Math.floor(minutos / 60)} h`;
  const dias = Math.floor(minutos / (24 * 60));
  return `${dias} ${dias === 1 ? "dia" : "dias"}`;
}

export function cronometroPrimeiraLigacao(
  lead: { recebido_em: string; primeira_ligacao_em: string | null },
  agora = new Date(),
) {
  if (lead.primeira_ligacao_em) {
    return {
      texto: `Ligou em ${formatarTempoRelativo(minutosEntre(lead.recebido_em, lead.primeira_ligacao_em))}`,
      cor: "muted" as const,
    };
  }
  const minutos = minutosEntre(lead.recebido_em, agora);
  return {
    texto: `Sem ligação · ${formatarTempoRelativo(minutos)}`,
    cor: minutos > 30 ? ("red" as const) : minutos >= 5 ? ("warn" as const) : ("ok" as const),
  };
}

export function indicadorPrimeiraLigacao(
  lead: { recebido_em: string; primeira_ligacao_em: string | null; cadencia_status: string | null },
  etapaChave: string | undefined,
  agora = new Date(),
) {
  if (!lead.primeira_ligacao_em && lead.cadencia_status !== "ativa" && etapaChave !== "novo") return null;
  return cronometroPrimeiraLigacao(lead, agora);
}

function dataCurtaFortaleza(data: Date) {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Fortaleza",
    day: "2-digit",
    month: "2-digit",
  }).formatToParts(data);
  return `${partes.find((p) => p.type === "day")?.value}/${partes.find((p) => p.type === "month")?.value}`;
}

export function formatarHorarioAcao(data: string | Date, agora = new Date()) {
  const alvo = typeof data === "string" ? new Date(data) : data;
  if (!Number.isFinite(alvo.getTime())) return "Sem horário";
  const dia = diaFortaleza(alvo);
  const hora = horaBr(alvo.toISOString());
  if (dia === diaFortaleza(agora)) return `Hoje, ${hora}`;
  const amanha = new Date(`${diaFortaleza(agora)}T12:00:00.000Z`);
  amanha.setUTCDate(amanha.getUTCDate() + 1);
  if (dia === amanha.toISOString().slice(0, 10)) return `Amanhã, ${hora}`;
  const semana = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Fortaleza",
    weekday: "short",
  }).format(alvo).replace(".", "");
  return `${semana}, ${dataCurtaFortaleza(alvo)} · ${hora}`;
}

export function textoProximaAcao(proxima: string | null, agora = new Date()) {
  if (!proxima) return null;
  const ms = new Date(proxima).getTime();
  if (!Number.isFinite(ms)) return null;
  if (ms < agora.getTime()) {
    return { texto: `Atrasado ${formatarTempoRelativo(minutosEntre(proxima, agora))}`, vencido: true };
  }
  return { texto: formatarHorarioAcao(proxima, agora), vencido: false };
}

export function textoDaAcao(canal: string | null, exigeLigacao: boolean | null) {
  if (canal === "whatsapp_audio") return "Ligar + áudio";
  if (canal === "whatsapp_video") return "Ligar + vídeo";
  if (canal === "instagram") return "Instagram (DM)";
  if (canal === "whatsapp" && exigeLigacao) return "Ligar + mensagem";
  return "Mensagem";
}

export function chaveAcaoFila(item: Pick<FilaCadencia, "tipo_acao" | "lead_id" | "reuniao_id">) {
  return `${item.tipo_acao ?? "cadencia"}:${item.lead_id ?? ""}:${item.reuniao_id ?? ""}`;
}

export function rotuloAcaoFila(item: FilaCadencia) {
  if (item.tipo_acao === "retorno") return item.retorno_nota || "Retorno";
  if (item.tipo_acao === "confirmar_reuniao") {
    return `Confirmar reunião${item.reuniao_inicio ? ` · ${dataCurtaFortaleza(new Date(item.reuniao_inicio))} ${horaBr(item.reuniao_inicio)}` : ""}`;
  }
  if (item.tipo_acao === "resultado_reuniao") return "Registrar resultado da reunião";
  return `${item.passo_titulo ?? `${item.cadencia_passo ?? 1}ª ação`} · Passo ${item.cadencia_passo ?? 1} de ${item.total_passos ?? "–"}`;
}

export function divisoesFila(fila: FilaCadencia[], agora = new Date()) {
  const semTestes = fila.filter((item) => item.eh_teste !== true);
  const hojeIso = diaFortaleza(agora);
  const dataDoItem = (item: FilaCadencia) => item.proxima_acao_em ? diaFortaleza(item.proxima_acao_em) : "";
  return {
    atrasados: semTestes
      .filter((item) => item.vencido === true)
      .sort((a, b) => (a.proxima_acao_em ?? "").localeCompare(b.proxima_acao_em ?? "")),
    hoje: semTestes.filter((item) => item.vencido !== true && dataDoItem(item) === hojeIso),
    proximos: semTestes.filter(
      (item) => item.vencido !== true && item.proxima_acao_em !== null && dataDoItem(item) > hojeIso,
    ),
  };
}

export function minutosAteAmanha8(agora = new Date()) {
  const base = new Date(`${diaFortaleza(agora)}T12:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + 1);
  const alvo = new Date(`${base.toISOString().slice(0, 10)}T08:00:00.000-03:00`);
  return Math.max(1, Math.ceil((alvo.getTime() - agora.getTime()) / 60_000));
}

export function trechosEntreColchetes(texto: string) {
  return texto.split(/(\[[^\]]+\])/g).filter(Boolean);
}

export function temColchetes(texto: string) {
  return /\[[^\]]+\]/.test(texto);
}
