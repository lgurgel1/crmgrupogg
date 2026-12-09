import { useSyncExternalStore } from "react";
import type { TipoAcaoFila } from "@/lib/cadencia";

export type PedidoCadencia = {
  leadId: string;
  tipoAcao: TipoAcaoFila;
  reuniaoId: string | null;
};

let atual: PedidoCadencia | null = null;
const ouvintes = new Set<() => void>();
function emitir() { ouvintes.forEach((ouvinte) => ouvinte()); }

export function abrirPainelCadencia(
  leadId: string,
  tipoAcao: TipoAcaoFila = "cadencia",
  reuniaoId: string | null = null,
) {
  atual = { leadId, tipoAcao, reuniaoId };
  emitir();
}

export function fecharPainelCadencia() {
  atual = null;
  emitir();
}

export function useLeadCadenciaAberto() {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    () => atual,
    () => null,
  );
}
