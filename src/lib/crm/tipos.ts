import type { Tables } from "@/types/database";
import type { FilaCadencia } from "@/lib/cadencia";

export type Lead = Tables<"leads_lustro">;
export type Etapa = Tables<"etapas_lustro">;
export type Closer = Tables<"closers_lustro">;
export type Funil = Tables<"funis_lustro">;
export type Faixa = Tables<"scoring_faixas_lustro">;
export type Etiqueta = Tables<"etiquetas_lustro">;
export type Ligacao = Tables<"ligacoes_lustro">;
export type Interacao = Tables<"interacoes_lustro">;
export type Regra = Tables<"scoring_regras_lustro">;

export type ReuniaoResumo = Pick<
  Tables<"reunioes_lustro">,
  "id" | "lead_id" | "inicio" | "fim" | "status" | "confirmada_em" | "link_reuniao" | "closer_id" | "titulo"
>;

export type LeadCompleto = Lead & {
  ligacoes_total: number;
  ligacoes_atendidas: number;
  etiquetas: string[];
  ultima_interacao: string | null;
  cadencia_total_passos?: number | null;
  cadencia_passo_titulo?: string | null;
  acoes_cadencia: FilaCadencia[];
  reuniao_atual: ReuniaoResumo | null;
};

export type BaseFunil = {
  funis: Funil[];
  etapas: Etapa[];
  closers: Closer[];
  faixas: Faixa[];
  etiquetas: Etiqueta[];
  regras: Regra[];
};
