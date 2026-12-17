import { supabaseBrowser } from "@/lib/supabase/client";

type RespostaRpc = { data: unknown; error: { message: string } | null };

/**
 * Apaga leads de vez pela RPC `excluir_leads_lustro`, que remove junto o que é
 * só do lead (histórico, ligações, etiquetas, cadência, propostas e reuniões) e
 * bloqueia quem já virou cliente. Devolve quantos foram apagados.
 */
export async function excluirLeads(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  // A RPC é nova; o cast evita depender dos tipos gerados antes da próxima sincronização.
  const rpc = supabaseBrowser().rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<RespostaRpc>;
  const { data, error } = await rpc("excluir_leads_lustro", { p_lead_ids: ids });
  if (error) throw new Error(error.message);
  return typeof data === "number" ? data : ids.length;
}

export function textoConfirmacaoExclusao(nomes: string[]): { titulo: string; descricao: string } {
  if (nomes.length === 1) {
    return {
      titulo: `Apagar ${nomes[0]}?`,
      descricao: "O lead e todo o histórico dele (ligações, notas, reuniões e follow ups) serão apagados de vez. Não dá para desfazer.",
    };
  }
  return {
    titulo: `Apagar ${nomes.length} leads?`,
    descricao: "Os leads selecionados e todo o histórico deles (ligações, notas, reuniões e follow ups) serão apagados de vez. Não dá para desfazer.",
  };
}
