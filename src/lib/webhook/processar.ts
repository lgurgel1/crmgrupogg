import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, JsonNaoNulo, TablesUpdate } from "@/types/database";
import { extrairLead, type LeadExtraido } from "@/lib/webhook/extrair";

type Cliente = SupabaseClient<Database>;

export type Resultado = {
  lead_id: string;
  criado: boolean;
  nome: string;
  pontuacao: number;
  categoria: string;
  qualificado: boolean;
  aviso: string | null;
};

/** So escreve o campo quando veio valor, para nao apagar o que ja existe. */
function sePreenchido<T>(valor: T | null | undefined) {
  return valor === null || valor === undefined || valor === ""
    ? undefined
    : valor;
}

async function pontuar(supabase: Cliente, lead: LeadExtraido) {
  // A nota sai sempre do banco. O texto do faturamento vai inteiro, porque a
  // funcao compara por igualdade exata com scoring_regras_lustro.
  const { data, error } = await supabase.rpc("calcular_pontuacao_lustro", {
    p_faturamento: lead.faturamento_faixa as string, // o banco aceita null
    p_disposicao:
      lead.disposicao === "disposto"
        ? "Sim"
        : lead.disposicao === "nao_disposto"
          ? "Não"
          : (null as unknown as string),
  });

  if (error) throw new Error(`Falha ao pontuar: ${error.message}`);

  const linha = Array.isArray(data) ? data[0] : null;

  return {
    pontuacao: linha?.pontos ?? 0,
    categoria: linha?.categoria ?? "D",
    // com disposicao nula a funcao devolve null, e a coluna e not null.
    // o coalesce fica aqui, no consumo, para nao depender de quem chama.
    qualificado: linha?.qualificado === true,
  };
}

/**
 * Transforma um evento ja capturado em lead.
 *
 * Usada pela propria rota do webhook, logo depois de gravar o evento, e pela
 * rota de reprocessamento, quando o mapeamento muda e o evento antigo precisa
 * entrar de novo sem o formulario ser preenchido outra vez.
 */
export async function processarEvento(
  supabase: Cliente,
  eventoId: string | null,
  corpo: unknown,
): Promise<Resultado> {
  const lead = extrairLead(corpo);

  if (!lead.nome && !lead.telefone) {
    throw new Error(
      "Payload sem nome e sem telefone. Nenhuma pergunta casou com esses campos, confira o mapeamento.",
    );
  }

  // funil padrao e a primeira etapa dele
  const { data: funil } = await supabase
    .from("funis_lustro")
    .select("id")
    .eq("ativo", true)
    .order("padrao", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!funil) throw new Error("Nenhum funil ativo para receber o lead.");

  const { data: etapa } = await supabase
    .from("etapas_lustro")
    .select("id")
    .eq("funil_id", funil.id)
    .order("ordem", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!etapa) throw new Error("O funil não tem etapas cadastradas.");

  const nota = await pontuar(supabase, lead);

  const comuns = {
    nome: lead.nome ?? "Sem nome",
    telefone: sePreenchido(lead.telefone),
    email: sePreenchido(lead.email),
    instagram: sePreenchido(lead.instagram),
    empresa: sePreenchido(lead.empresa),
    segmento: sePreenchido(lead.segmento),
    faturamento_faixa: sePreenchido(lead.faturamento_faixa),
    ja_investe: sePreenchido(lead.ja_investe),
    disposicao: lead.disposicao,
    pontuacao: nota.pontuacao,
    categoria: nota.categoria,
    qualificado: nota.qualificado,
    origem: lead.origem,
    origem_texto: sePreenchido(lead.origem_texto),
    utm_source: sePreenchido(lead.utm_source),
    utm_medium: sePreenchido(lead.utm_medium),
    utm_campaign: sePreenchido(lead.utm_campaign),
    utm_content: sePreenchido(lead.utm_content),
    utm_term: sePreenchido(lead.utm_term),
    campaign_name: sePreenchido(lead.campaign_name),
    adset_name: sePreenchido(lead.adset_name),
    ad_name: sePreenchido(lead.ad_name),
    respostas: lead.respostas as unknown as JsonNaoNulo,
    payload_bruto: corpo as JsonNaoNulo,
  };

  // lead que ja existe nao vira registro novo, e reconhecido pelo telefone
  const existente = lead.telefone
    ? (
        await supabase
          .from("leads_lustro")
          .select("id, etapa_id, nome")
          .eq("telefone", lead.telefone)
          .order("recebido_em", { ascending: false })
          .limit(1)
          .maybeSingle()
      ).data
    : null;

  let leadId: string;
  let criado: boolean;

  if (existente) {
    const patch: TablesUpdate<"leads_lustro"> = { ...comuns };

    // volta para a primeira etapa so quando estava em perdido
    const { data: etapaAtual } = await supabase
      .from("etapas_lustro")
      .select("tipo")
      .eq("id", existente.etapa_id)
      .maybeSingle();

    if (etapaAtual?.tipo === "perdido") patch.etapa_id = etapa.id;

    const { error } = await supabase
      .from("leads_lustro")
      .update(patch)
      .eq("id", existente.id);

    if (error) throw new Error(`Falha ao atualizar o lead: ${error.message}`);

    await supabase.from("interacoes_lustro").insert({
      lead_id: existente.id,
      tipo: "nota",
      descricao:
        "Preencheu o formulário de novo. Respostas e pontuação atualizadas." +
        (etapaAtual?.tipo === "perdido" ? " Voltou para a primeira etapa." : ""),
      usuario: "Webhook Respondi",
    });

    leadId = existente.id;
    criado = false;
  } else {
    const { data, error } = await supabase
      .from("leads_lustro")
      .insert({
        ...comuns,
        funil_id: funil.id,
        etapa_id: etapa.id,
        ...(lead.recebido_em ? { recebido_em: lead.recebido_em } : {}),
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new Error(`Falha ao criar o lead: ${error?.message}`);
    }

    leadId = data.id;
    criado = true;
  }

  const aviso =
    lead.nao_mapeadas.length > 0
      ? `Perguntas sem campo correspondente, guardadas em respostas: ${lead.nao_mapeadas.join(" | ")}`
      : null;

  if (eventoId) {
    await supabase
      .from("webhook_eventos_lustro")
      .update({ processado: true, lead_id: leadId, erro: aviso })
      .eq("id", eventoId);
  }

  return {
    lead_id: leadId,
    criado,
    nome: comuns.nome,
    pontuacao: nota.pontuacao,
    categoria: nota.categoria,
    qualificado: nota.qualificado,
    aviso,
  };
}
