import { useSyncExternalStore } from "react";

let leadAtual: string | null = null;
const ouvintes = new Set<() => void>();

function emitir() {
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function abrirPainelCadencia(leadId: string) {
  leadAtual = leadId;
  emitir();
}

export function fecharPainelCadencia() {
  leadAtual = null;
  emitir();
}

export function useLeadCadenciaAberto() {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    () => leadAtual,
    () => null,
  );
}
