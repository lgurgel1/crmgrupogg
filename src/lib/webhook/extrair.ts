import {
  campoDaPergunta,
  normalizarDisposicao,
  type CampoRespondi,
} from "@/lib/webhook/mapa-respondi";
import { normalizarTelefone } from "@/lib/utils";

/**
 * Le o payload do Respondi e devolve algo pronto para virar lead.
 *
 * Formato real observado:
 *   corpo.form.{form_id,form_name}
 *   corpo.respondent.{date,score,status,respondent_id}
 *   corpo.respondent.answers          pergunta -> resposta, ja achatado
 *   corpo.respondent.raw_answers[]    {question:{question_title,question_type}, answer}
 *   corpo.respondent.respondent_utms  {utm_source,utm_medium,utm_campaign,utm_content,utm_term,gclid,fbclid}
 *
 * Nada aqui pontua. A nota sai de calcular_pontuacao_lustro, no banco.
 */

export type LeadExtraido = {
  nome: string | null;
  telefone: string | null;
  email: string | null;
  instagram: string | null;
  empresa: string | null;
  segmento: string | null;
  faturamento_faixa: string | null;
  ja_investe: string | null;
  /** disposto | nao_disposto | nao_informado */
  disposicao: string;
  /** resposta crua da disposicao, do jeito que a funcao do banco espera */
  disposicao_bruta: string | null;
  respostas: Record<string, string>;
  servico: string | null;
  veiculo: string | null;
  observacoes: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  campaign_name: string | null;
  adset_name: string | null;
  ad_name: string | null;
  origem: string;
  origem_texto: string | null;
  recebido_em: string | null;
  /** perguntas que nao casaram com nenhum campo, para aparecer no aviso */
  nao_mapeadas: string[];
};

type Obj = Record<string, unknown>;

function obj(valor: unknown): Obj | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Obj)
    : null;
}

function texto(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null;

  if (typeof valor === "string") return valor.trim() || null;
  if (typeof valor === "number" || typeof valor === "boolean") return String(valor);

  if (Array.isArray(valor)) {
    const partes = valor.map(texto).filter((v): v is string => Boolean(v));
    return partes.length > 0 ? partes.join(", ") : null;
  }

  const o = obj(valor);
  if (o) {
    // resposta de telefone vem como {country, phone}
    if ("phone" in o) {
      const pais = texto(o.country) ?? "";
      const numero = texto(o.phone) ?? "";
      return `${pais} ${numero}`.trim() || null;
    }
    for (const chave of ["value", "text", "label", "answer", "response"]) {
      if (chave in o) return texto(o[chave]);
    }
    return JSON.stringify(o);
  }

  return null;
}

/** Junta as perguntas do payload num mapa pergunta -> resposta em texto. */
function coletarRespostas(raiz: unknown): Record<string, string> {
  const saida: Record<string, string> = {};
  function visitar(valor: unknown, respostas = false, nivel = 0) {
    if (nivel > 16) return;
    if (Array.isArray(valor)) {
      valor.forEach((item) => visitar(item, respostas, nivel + 1));
      return;
    }
    const o = obj(valor);
    if (!o) return;
    const perguntaObj = obj(o.question);
    const pergunta = texto(perguntaObj?.question_title ?? perguntaObj?.title ?? perguntaObj?.label
      ?? o.question_title ?? o.title ?? o.label ?? (typeof o.question === "string" ? o.question : null));
    const resposta = texto(o.answer ?? o.value ?? o.response);
    if (pergunta && resposta) saida[pergunta] = resposta;
    for (const [chave, item] of Object.entries(o)) {
      const recipiente = /^(answers|raw_answers|responses|respostas|fields)$/i.test(chave);
      if (!recipiente && (respostas || campoDaPergunta(chave)) && !["question", "answer", "value", "response", "label", "title", "question_title"].includes(chave)) {
        const v = texto(item);
        if (v && !saida[chave]) saida[chave] = v;
      }
      if (item && typeof item === "object") visitar(item, recipiente, nivel + 1);
    }
  }
  visitar(raiz);
  return saida;
}

/** "2026-09-25 17:18:02" chega sem fuso e vem em UTC. */
function dataRespondi(valor: unknown): string | null {
  const bruto = texto(valor);
  if (!bruto) return null;
  const casou = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(bruto);
  if (!casou) {
    const d = new Date(bruto);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const [, a, m, d, h, min, s] = casou;
  return `${a}-${m}-${d}T${h}:${min}:${s}.000Z`;
}

export function extrairLead(corpo: unknown): LeadExtraido {
  const raiz = obj(corpo) ?? {};
  const respondent = obj(raiz.respondent) ?? {};
  const formulario = obj(raiz.form) ?? {};
  const utms = obj(respondent.respondent_utms) ?? {};

  const respostas = coletarRespostas(corpo);

  const campos: Partial<Record<CampoRespondi, string>> = {};
  const naoMapeadas: string[] = [];

  for (const [pergunta, resposta] of Object.entries(respostas)) {
    const campo = campoDaPergunta(pergunta);
    if (!campo) {
      naoMapeadas.push(pergunta);
      continue;
    }
    // primeira pergunta que casar com o campo manda
    if (campos[campo] === undefined) campos[campo] = resposta;
  }

  const telefoneBruto = campos.telefone ?? null;

  return {
    nome: campos.nome ?? null,
    telefone: telefoneBruto ? normalizarTelefone(telefoneBruto) || null : null,
    email: campos.email ?? null,
    instagram: campos.instagram ?? null,
    empresa: campos.empresa ?? null,
    segmento: campos.segmento ?? null,
    faturamento_faixa: campos.faturamento ?? null,
    ja_investe: campos.ja_investe ?? null,
    disposicao: normalizarDisposicao(campos.disposicao ?? null),
    disposicao_bruta: campos.disposicao ?? null,
    respostas,
    servico: campos.servico ?? null,
    veiculo: campos.veiculo ?? null,
    observacoes: Object.entries(respostas)
      .filter(([pergunta]) => !["nome", "telefone"].includes(campoDaPergunta(pergunta) ?? ""))
      .map(([pergunta, resposta]) => `${pergunta}: ${resposta}`).join("\n") || null,
    utm_source: texto(utms.utm_source),
    utm_medium: texto(utms.utm_medium),
    utm_campaign: texto(utms.utm_campaign),
    utm_content: texto(utms.utm_content),
    utm_term: texto(utms.utm_term),
    // o Respondi nao manda esses tres. ficam nulos ate a origem passar a mandar
    campaign_name: texto(utms.campaign_name),
    adset_name: texto(utms.adset_name),
    ad_name: texto(utms.ad_name),
    origem: "Formulário Respondi",
    origem_texto: texto(formulario.form_name),
    recebido_em: dataRespondi(respondent.date),
    nao_mapeadas: naoMapeadas,
  };
}
