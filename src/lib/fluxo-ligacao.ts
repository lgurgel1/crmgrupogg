import { useSyncExternalStore } from "react";
import type { ValorRetorno } from "@/lib/retorno";

/** Janelas globais do resultado da ligação e do seletor de retorno (montadas uma vez na casca). */
export type PedidoFluxo =
  | { tipo: "resultado"; leadId: string }
  | { tipo: "retorno"; leadId: string; inicial?: Partial<ValorRetorno> };

let atual: PedidoFluxo | null = null;
const ouvintes = new Set<() => void>();
function emitir() { ouvintes.forEach((o) => o()); }

export function abrirResultadoLigacao(leadId: string) { atual = { tipo: "resultado", leadId }; emitir(); }
export function abrirSeletorRetorno(leadId: string, inicial?: Partial<ValorRetorno>) {
  atual = inicial ? { tipo: "retorno", leadId, inicial } : { tipo: "retorno", leadId };
  emitir();
}
export function fecharFluxoLigacao() { atual = null; emitir(); }

export function useFluxoLigacao() {
  return useSyncExternalStore(
    (o) => { ouvintes.add(o); return () => ouvintes.delete(o); },
    () => atual,
    () => null,
  );
}
