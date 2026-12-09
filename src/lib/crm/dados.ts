import { supabaseBrowser } from "@/lib/supabase/client";
import type { FilaCadencia } from "@/lib/cadencia";
import type { Lead, LeadCompleto, ReuniaoResumo } from "@/lib/crm/tipos";

const LIMITE = 2000;
const CAMPOS_REUNIAO = "id,lead_id,inicio,fim,status,confirmada_em,link_reuniao,closer_id,titulo";

/** Uma consulta à fila alimenta todos os cards; nenhum card faz sua própria chamada. */
export async function carregarLeads(opcoes: {
  funilIds: string[];
  inicio: Date | null;
  fim: Date | null;
}): Promise<LeadCompleto[]> {
  if (opcoes.funilIds.length === 0) return [];
  const supabase = supabaseBrowser();

  let consulta = supabase
    .from("leads_lustro")
    .select("*")
    .in("funil_id", opcoes.funilIds)
    .order("recebido_em", { ascending: false })
    .limit(LIMITE);

  if (opcoes.inicio) consulta = consulta.gte("recebido_em", opcoes.inicio.toISOString());
  if (opcoes.fim) consulta = consulta.lte("recebido_em", opcoes.fim.toISOString());

  const { data: leads, error } = await consulta;
  if (error) throw error;
  const ids = (leads ?? []).map((l) => l.id);
  if (ids.length === 0) return [];

  const [ligacoes, vinculos, interacoes, fila, reunioes] = await Promise.all([
    supabase.from("ligacoes_lustro").select("lead_id, atendeu").in("lead_id", ids),
    supabase.from("lead_etiquetas_lustro").select("lead_id, etiqueta_id").in("lead_id", ids),
    supabase.from("interacoes_lustro").select("lead_id, criado_em").in("lead_id", ids).order("criado_em", { ascending: false }),
    supabase.from("vw_cadencia_fila").select("*").in("lead_id", ids),
    supabase.from("reunioes_lustro").select(CAMPOS_REUNIAO).in("lead_id", ids).eq("status", "agendada").order("inicio", { ascending: false }),
  ]);
  if (fila.error) throw fila.error;
  if (reunioes.error) throw reunioes.error;

  return (leads ?? []).map((lead) => enriquecer(
    lead,
    agruparLigacoes(ligacoes.data ?? []),
    agruparEtiquetas(vinculos.data ?? []),
    agruparUltimas(interacoes.data ?? []),
    agruparFila(fila.data ?? []),
    agruparReunioes((reunioes.data ?? []) as ReuniaoResumo[]),
  ));
}

function agruparLigacoes(linhas: { lead_id: string; atendeu: boolean }[]) {
  const mapa = new Map<string, { total: number; atendidas: number }>();
  for (const linha of linhas) {
    const atual = mapa.get(linha.lead_id) ?? { total: 0, atendidas: 0 };
    atual.total += 1;
    if (linha.atendeu) atual.atendidas += 1;
    mapa.set(linha.lead_id, atual);
  }
  return mapa;
}

function agruparEtiquetas(linhas: { lead_id: string; etiqueta_id: string }[]) {
  const mapa = new Map<string, string[]>();
  for (const linha of linhas) mapa.set(linha.lead_id, [...(mapa.get(linha.lead_id) ?? []), linha.etiqueta_id]);
  return mapa;
}

function agruparUltimas(linhas: { lead_id: string; criado_em: string }[]) {
  const mapa = new Map<string, string>();
  for (const linha of linhas) if (!mapa.has(linha.lead_id)) mapa.set(linha.lead_id, linha.criado_em);
  return mapa;
}

function agruparFila(linhas: FilaCadencia[]) {
  const mapa = new Map<string, FilaCadencia[]>();
  for (const linha of linhas) {
    if (!linha.lead_id) continue;
    mapa.set(linha.lead_id, [...(mapa.get(linha.lead_id) ?? []), linha]);
  }
  return mapa;
}

function agruparReunioes(linhas: ReuniaoResumo[]) {
  const mapa = new Map<string, ReuniaoResumo>();
  for (const linha of linhas) if (linha.lead_id && !mapa.has(linha.lead_id)) mapa.set(linha.lead_id, linha);
  return mapa;
}

function enriquecer(
  lead: Lead,
  contagem: Map<string, { total: number; atendidas: number }>,
  marcadores: Map<string, string[]>,
  ultima: Map<string, string>,
  filas: Map<string, FilaCadencia[]>,
  reunioes: Map<string, ReuniaoResumo>,
): LeadCompleto {
  const c = contagem.get(lead.id);
  const acoes = filas.get(lead.id) ?? [];
  const cadencia = acoes.find((item) => item.tipo_acao === "cadencia") ?? acoes[0];
  return {
    ...lead,
    ligacoes_total: c?.total ?? 0,
    ligacoes_atendidas: c?.atendidas ?? 0,
    etiquetas: marcadores.get(lead.id) ?? [],
    ultima_interacao: ultima.get(lead.id) ?? null,
    cadencia_total_passos: cadencia?.total_passos ?? null,
    cadencia_passo_titulo: cadencia?.passo_titulo ?? null,
    acoes_cadencia: acoes,
    reuniao_atual: reunioes.get(lead.id) ?? null,
  };
}

/** Recarrega somente o card alterado, inclusive quando há mais de uma ação na fila. */
export async function recarregarLead(id: string): Promise<LeadCompleto | null> {
  const supabase = supabaseBrowser();
  const [lead, ligacoes, vinculos, interacoes, fila, reunioes] = await Promise.all([
    supabase.from("leads_lustro").select("*").eq("id", id).maybeSingle(),
    supabase.from("ligacoes_lustro").select("lead_id, atendeu").eq("lead_id", id),
    supabase.from("lead_etiquetas_lustro").select("lead_id, etiqueta_id").eq("lead_id", id),
    supabase.from("interacoes_lustro").select("lead_id, criado_em").eq("lead_id", id).order("criado_em", { ascending: false }).limit(1),
    supabase.from("vw_cadencia_fila").select("*").eq("lead_id", id),
    supabase.from("reunioes_lustro").select(CAMPOS_REUNIAO).eq("lead_id", id).eq("status", "agendada").order("inicio", { ascending: false }),
  ]);
  if (lead.error) throw lead.error;
  if (fila.error) throw fila.error;
  if (reunioes.error) throw reunioes.error;
  if (!lead.data) return null;

  return enriquecer(
    lead.data,
    agruparLigacoes(ligacoes.data ?? []),
    agruparEtiquetas(vinculos.data ?? []),
    agruparUltimas(interacoes.data ?? []),
    agruparFila(fila.data ?? []),
    agruparReunioes((reunioes.data ?? []) as ReuniaoResumo[]),
  );
}
