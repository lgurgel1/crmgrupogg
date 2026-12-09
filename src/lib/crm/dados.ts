

import { supabaseBrowser } from "@/lib/supabase/client";
import type { Lead, LeadCompleto } from "@/lib/crm/tipos";

const LIMITE = 2000;

/**
 * Carrega os leads do funil no periodo, mais os agregados que o card mostra:
 * contador de ligacoes, etiquetas e data da ultima interacao.
 */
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

  const [ligacoes, vinculos, interacoes] = await Promise.all([
    supabase.from("ligacoes_lustro").select("lead_id, atendeu").in("lead_id", ids),
    supabase.from("lead_etiquetas_lustro").select("lead_id, etiqueta_id").in("lead_id", ids),
    supabase
      .from("interacoes_lustro")
      .select("lead_id, criado_em")
      .in("lead_id", ids)
      .order("criado_em", { ascending: false }),
  ]);

  const contagem = new Map<string, { total: number; atendidas: number }>();
  for (const l of ligacoes.data ?? []) {
    const atual = contagem.get(l.lead_id) ?? { total: 0, atendidas: 0 };
    atual.total += 1;
    if (l.atendeu) atual.atendidas += 1;
    contagem.set(l.lead_id, atual);
  }

  const marcadores = new Map<string, string[]>();
  for (const v of vinculos.data ?? []) {
    const atual = marcadores.get(v.lead_id) ?? [];
    atual.push(v.etiqueta_id);
    marcadores.set(v.lead_id, atual);
  }

  const ultima = new Map<string, string>();
  for (const i of interacoes.data ?? []) {
    if (!ultima.has(i.lead_id)) ultima.set(i.lead_id, i.criado_em);
  }

  return (leads ?? []).map((lead) => enriquecer(lead, contagem, marcadores, ultima));
}

function enriquecer(
  lead: Lead,
  contagem: Map<string, { total: number; atendidas: number }>,
  marcadores: Map<string, string[]>,
  ultima: Map<string, string>,
): LeadCompleto {
  const c = contagem.get(lead.id);
  return {
    ...lead,
    ligacoes_total: c?.total ?? 0,
    ligacoes_atendidas: c?.atendidas ?? 0,
    etiquetas: marcadores.get(lead.id) ?? [],
    ultima_interacao: ultima.get(lead.id) ?? null,
  };
}

/** Recarrega um lead so, depois de uma escrita que mexeu em campos derivados. */
export async function recarregarLead(id: string): Promise<LeadCompleto | null> {
  const supabase = supabaseBrowser();

  const [lead, ligacoes, vinculos, interacoes] = await Promise.all([
    supabase.from("leads_lustro").select("*").eq("id", id).maybeSingle(),
    supabase.from("ligacoes_lustro").select("lead_id, atendeu").eq("lead_id", id),
    supabase.from("lead_etiquetas_lustro").select("lead_id, etiqueta_id").eq("lead_id", id),
    supabase
      .from("interacoes_lustro")
      .select("lead_id, criado_em")
      .eq("lead_id", id)
      .order("criado_em", { ascending: false })
      .limit(1),
  ]);

  if (!lead.data) return null;

  const contagem = new Map<string, { total: number; atendidas: number }>();
  for (const l of ligacoes.data ?? []) {
    const atual = contagem.get(l.lead_id) ?? { total: 0, atendidas: 0 };
    atual.total += 1;
    if (l.atendeu) atual.atendidas += 1;
    contagem.set(l.lead_id, atual);
  }

  const marcadores = new Map<string, string[]>();
  for (const v of vinculos.data ?? []) {
    const atual = marcadores.get(v.lead_id) ?? [];
    atual.push(v.etiqueta_id);
    marcadores.set(v.lead_id, atual);
  }

  const ultima = new Map<string, string>();
  for (const i of interacoes.data ?? []) ultima.set(i.lead_id, i.criado_em);

  return enriquecer(lead.data, contagem, marcadores, ultima);
}
