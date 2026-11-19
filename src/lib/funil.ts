import type { Tables } from "@/types/database";

export type Etapa = Tables<"etapas_lustro">;
export type Closer = Tables<"closers_lustro">;
export type Funil = Tables<"funis_lustro">;
export type Faixa = Tables<"scoring_faixas_lustro">;
export type Lead = Tables<"leads_lustro">;
export type Etiqueta = Tables<"etiquetas_lustro">;
export type Ligacao = Tables<"ligacoes_lustro">;
export type Interacao = Tables<"interacoes_lustro">;

/**
 * Cor por categoria. Substituida pelas faixas reais quando elas chegam do
 * banco. E divide o cinza com D de proposito: a escala tem cinco letras, mas
 * so quatro niveis de atencao, e o fundo dela nao pede cor nova.
 */
export const COR_CATEGORIA: Record<string, string> = {
  A: "#22C55E",
  B: "#F59E0B",
  C: "#E31E24",
  D: "#5C5C64",
  E: "#5C5C64",
};

export function corDaCategoria(
  categoria: string | null | undefined,
  faixas?: Faixa[],
) {
  if (!categoria) return COR_CATEGORIA.E;
  const faixa = faixas?.find((f) => f.categoria === categoria);
  return faixa?.cor ?? COR_CATEGORIA[categoria] ?? COR_CATEGORIA.E;
}

export const MOTIVOS_PERDA = [
  "Preço",
  "Sem fit",
  "Escolheu concorrente",
  "Sem verba",
  "Sumiu",
  "Fora do perfil",
  "Sem previsão",
] as const;

export const DISPOSICAO = {
  disposto: { rotulo: "Disposto a investir", cor: "var(--ok)" },
  nao_disposto: { rotulo: "Não disposto", cor: "var(--red)" },
  nao_informado: { rotulo: "Disposição não informada", cor: "var(--dim)" },
} as const;

export function rotuloDisposicao(valor: string | null | undefined) {
  if (valor === "disposto") return DISPOSICAO.disposto;
  if (valor === "nao_disposto") return DISPOSICAO.nao_disposto;
  return DISPOSICAO.nao_informado;
}

/** Etapas que pedem dado antes de aceitar o card. */
export type ChaveExigente =
  | "follow_agendamento"
  | "follow_pos"
  | "reuniao_agendada"
  | "reuniao_realizada"
  | "no_show"
  | "ganho"
  | "perdido"
  | "futuro_contato";

const EXIGENTES: ChaveExigente[] = [
  "follow_agendamento",
  "follow_pos",
  "reuniao_agendada",
  "reuniao_realizada",
  "no_show",
  "ganho",
  "perdido",
  "futuro_contato",
];

export function exigeDado(chave: string): chave is ChaveExigente {
  return (EXIGENTES as string[]).includes(chave);
}

/**
 * Envelhecimento do card na etapa atual.
 * Devolve a fracao preenchida da barra e o nivel, calculados sobre
 * etapa_alterada_em contra os limites da propria etapa.
 */
export function envelhecimento(
  etapaAlteradaEm: string,
  etapa: Etapa | undefined,
) {
  const atencao = etapa?.limite_atencao_horas ?? null;
  const critico = etapa?.limite_critico_horas ?? null;
  if (atencao === null && critico === null) return null;

  const horas = (Date.now() - new Date(etapaAlteradaEm).getTime()) / 3_600_000;
  const teto = critico ?? atencao ?? 1;
  const fracao = Math.max(0, Math.min(1, horas / teto));

  let nivel: "ok" | "atencao" | "critico" = "ok";
  if (critico !== null && horas >= critico) nivel = "critico";
  else if (atencao !== null && horas >= atencao) nivel = "atencao";

  return { horas, fracao, nivel };
}

export function textoEnvelhecimento(horas: number) {
  if (horas < 1) return "há menos de 1 hora nesta etapa";
  if (horas < 24) return `há ${Math.floor(horas)}h nesta etapa`;
  const dias = Math.floor(horas / 24);
  return `há ${dias} ${dias === 1 ? "dia" : "dias"} nesta etapa`;
}

export const COR_NIVEL: Record<"ok" | "atencao" | "critico", string> = {
  ok: "var(--line)",
  atencao: "var(--warn)",
  critico: "var(--red)",
};
