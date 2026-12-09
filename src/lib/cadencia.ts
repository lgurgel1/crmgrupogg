import type { Database } from "@/types/database";
import { dataBr, horaBr } from "@/lib/operacao";

function diaFortaleza(data: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(
    typeof data === "string" ? new Date(data) : data,
  );
}

export type FilaCadencia = Database["public"]["Views"]["vw_cadencia_fila"]["Row"];
export type CanalCadencia = "whatsapp" | "whatsapp_audio" | "whatsapp_video" | "instagram";

export type PassoCadencia = {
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
  cadencia_status: string | null;
  tem_passo: boolean;
  concluida: boolean;
};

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

export function lerPassoCadencia(valor: unknown): PassoCadencia {
  const o = registro(valor);
  const canal = texto(o.canal);
  return {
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
    cadencia_status: texto(o.cadencia_status),
    tem_passo: o.tem_passo === true || (o.tem_passo === undefined && "titulo" in o && o.concluida !== true),
    concluida: o.concluida === true,
  };
}

export function minutosEntre(inicio: string, fim: Date | string) {
  const final = typeof fim === "string" ? new Date(fim) : fim;
  return Math.max(0, Math.floor((final.getTime() - new Date(inicio).getTime()) / 60_000));
}

export function cronometroPrimeiraLigacao(
  lead: { recebido_em: string; primeira_ligacao_em: string | null },
  agora = new Date(),
) {
  if (lead.primeira_ligacao_em) {
    return {
      texto: `Ligou em ${minutosEntre(lead.recebido_em, lead.primeira_ligacao_em)} min`,
      cor: "muted" as const,
    };
  }
  const minutos = minutosEntre(lead.recebido_em, agora);
  return {
    texto: `Chegou há ${minutos} min`,
    cor: minutos > 30 ? ("red" as const) : minutos >= 5 ? ("warn" as const) : ("ok" as const),
  };
}

export function textoProximaAcao(proxima: string | null, agora = new Date()) {
  if (!proxima) return null;
  const ms = new Date(proxima).getTime();
  if (!Number.isFinite(ms)) return null;
  if (ms < agora.getTime()) {
    return { texto: `Atrasado ${minutosEntre(proxima, agora)} min`, vencido: true };
  }
  const mesmoDia = diaFortaleza(proxima) === diaFortaleza(agora);
  return {
    texto: `Próxima: ${mesmoDia ? `hoje ${horaBr(proxima)}` : `${dataBr(proxima)} ${horaBr(proxima)}`}`,
    vencido: false,
  };
}

export function divisoesFila(fila: FilaCadencia[], agora = new Date()) {
  const semTestes = fila.filter((item) => item.eh_teste !== true);
  const hojeIso = diaFortaleza(agora);
  const dataDoItem = (item: FilaCadencia) =>
    item.proxima_acao_em
      ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date(item.proxima_acao_em))
      : "";
  return {
    atrasados: semTestes
      .filter((item) => item.vencido === true)
      .sort((a, b) => (a.proxima_acao_em ?? "").localeCompare(b.proxima_acao_em ?? "")),
    hoje: semTestes.filter(
      (item) => item.vencido !== true && dataDoItem(item) === hojeIso,
    ),
    proximos: semTestes.filter(
      (item) =>
        item.vencido !== true &&
        item.proxima_acao_em !== null &&
        dataDoItem(item) > hojeIso,
    ),
  };
}

export function minutosAteAmanha8(agora = new Date()) {
  const base = new Date(`${diaFortaleza(agora)}T12:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + 1);
  const dia = base.toISOString().slice(0, 10);
  const alvo = new Date(`${dia}T08:00:00.000-03:00`);
  return Math.max(1, Math.ceil((alvo.getTime() - agora.getTime()) / 60_000));
}

export function trechosEntreColchetes(texto: string) {
  return texto.split(/(\[[^\]]+\])/g).filter(Boolean);
}

export function temColchetes(texto: string) {
  return /\[[^\]]+\]/.test(texto);
}
