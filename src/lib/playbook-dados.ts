/** Leitura e escrita do Playbook direto na tabela existente; o banco filtra pela empresa escolhida. */
import { supabaseBrowser } from "@/lib/supabase/client";
import type { DocPlaybook } from "@/lib/playbook";

const COLUNAS = "id,organizacao_id,slug,titulo,descricao,categoria,ordem,etapas_chaves,conteudo_md,ativo,atualizado_em,modo_ligacao";

export async function carregarDocumentos(): Promise<DocPlaybook[]> {
  const { data, error } = await supabaseBrowser().from("playbook_documentos").select(COLUNAS).order("ordem");
  if (error) throw error;
  return (data ?? []) as DocPlaybook[];
}

/** Documentos ativos de uma empresa úteis em uma etapa do funil. */
export async function carregarDocumentosDaEtapa(organizacaoId: string, etapaChave: string): Promise<DocPlaybook[]> {
  const { data, error } = await supabaseBrowser()
    .from("playbook_documentos")
    .select(COLUNAS)
    .eq("organizacao_id", organizacaoId)
    .eq("ativo", true)
    .contains("etapas_chaves", [etapaChave])
    .order("ordem");
  if (error) throw error;
  return (data ?? []) as DocPlaybook[];
}

/** Nome de cada chave de etapa, a partir dos funis visíveis. */
export async function carregarNomesEtapas(): Promise<{ chave: string; nome: string; ordem: number }[]> {
  const { data, error } = await supabaseBrowser().from("etapas_lustro").select("chave,nome,ordem").order("ordem");
  if (error) throw error;
  const vistos = new Map<string, { chave: string; nome: string; ordem: number }>();
  for (const etapa of data ?? []) if (!vistos.has(etapa.chave)) vistos.set(etapa.chave, etapa);
  return [...vistos.values()];
}

async function usuarioAtual() {
  const { data } = await supabaseBrowser().auth.getUser();
  return data.user?.id ?? null;
}

export async function salvarDocumento(id: string, campos: { titulo: string; descricao: string | null; conteudo_md: string }) {
  const { error } = await supabaseBrowser()
    .from("playbook_documentos")
    .update({ ...campos, atualizado_em: new Date().toISOString(), atualizado_por: await usuarioAtual() })
    .eq("id", id);
  if (error) throw error;
}

export async function criarDocumento(novo: {
  organizacao_id: string; slug: string; titulo: string; categoria: string; ordem: number; etapas_chaves: string[];
}) {
  const { error } = await supabaseBrowser()
    .from("playbook_documentos")
    .insert({ ...novo, descricao: null, conteudo_md: `# ${novo.titulo}\n\n`, ativo: true, atualizado_por: await usuarioAtual() });
  if (error) throw error;
}

export async function definirAtivo(id: string, ativo: boolean) {
  const { error } = await supabaseBrowser().from("playbook_documentos").update({ ativo }).eq("id", id);
  if (error) throw error;
}

export async function trocarOrdem(a: DocPlaybook, b: DocPlaybook) {
  const db = supabaseBrowser();
  const [r1, r2] = await Promise.all([
    db.from("playbook_documentos").update({ ordem: b.ordem }).eq("id", a.id),
    db.from("playbook_documentos").update({ ordem: a.ordem }).eq("id", b.id),
  ]);
  if (r1.error) throw r1.error;
  if (r2.error) throw r2.error;
}

/** Documentos ativos da empresa usados no Modo ligação: roteiros marcados e documentos de apoio pelo slug. */
export async function carregarDocumentosLigacao(organizacaoId: string, slugsApoio: string[]): Promise<DocPlaybook[]> {
  const { data, error } = await supabaseBrowser()
    .from("playbook_documentos")
    .select(COLUNAS)
    .eq("organizacao_id", organizacaoId)
    .eq("ativo", true)
    .or(`modo_ligacao.eq.true,slug.in.(${slugsApoio.join(",")})`)
    .order("ordem");
  if (error) throw error;
  return (data ?? []) as DocPlaybook[];
}
