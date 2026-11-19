

import { format } from "date-fns";
import type { Closer, Etapa, LeadCompleto } from "@/lib/crm/tipos";

/** Colunas do lead, na ordem em que fazem sentido para leitura. */
const COLUNAS: (keyof LeadCompleto)[] = [
  "id",
  "nome",
  "telefone",
  "email",
  "instagram",
  "empresa",
  "pontuacao",
  "categoria",
  "qualificado",
  "faturamento_faixa",
  "faturamento_valor",
  "disposicao",
  "ja_investe",
  "segmento",
  "valor_negociacao",
  "valor_fechado",
  "motivo_perda",
  "briefing_closer",
  "observacoes",
  "proximo_contato_em",
  "reuniao_em",
  "origem",
  "origem_texto",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "campaign_name",
  "adset_name",
  "ad_name",
  "ligacoes_total",
  "ligacoes_atendidas",
  "etapa_alterada_em",
  "recebido_em",
  "criado_em",
  "atualizado_em",
  "ultima_interacao",
];

function escapar(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  let texto: string;
  if (typeof valor === "boolean") texto = valor ? "sim" : "não";
  else if (typeof valor === "object") texto = JSON.stringify(valor);
  else texto = String(valor);
  if (/[";\n\r]/.test(texto)) return '"' + texto.replace(/"/g, '""') + '"';
  return texto;
}

function respostasDoLead(lead: LeadCompleto): Record<string, unknown> {
  const r = lead.respostas;
  if (r && typeof r === "object" && !Array.isArray(r)) {
    return r as Record<string, unknown>;
  }
  return {};
}

export function montarCsv(
  leads: LeadCompleto[],
  etapas: Etapa[],
  closers: Closer[],
): string {
  const nomeEtapa = new Map(etapas.map((e) => [e.id, e.nome]));
  const nomeCloser = new Map(closers.map((c) => [c.id, c.nome]));

  // uniao das perguntas do formulario, achatadas em colunas proprias
  const perguntas: string[] = [];
  for (const lead of leads) {
    for (const chave of Object.keys(respostasDoLead(lead))) {
      if (!perguntas.includes(chave)) perguntas.push(chave);
    }
  }

  const cabecalho = [
    ...COLUNAS.map(String),
    "etapa",
    "closer",
    ...perguntas.map((p) => "resposta: " + p),
  ];

  const linhas = leads.map((lead) => {
    const respostas = respostasDoLead(lead);
    return [
      ...COLUNAS.map((c) => escapar(lead[c])),
      escapar(nomeEtapa.get(lead.etapa_id) ?? ""),
      escapar(lead.closer_id ? (nomeCloser.get(lead.closer_id) ?? "") : ""),
      ...perguntas.map((p) => escapar(respostas[p])),
    ].join(";");
  });

  return [cabecalho.map(escapar).join(";"), ...linhas].join("\r\n");
}

export function baixarCsv(conteudo: string, prefixo = "leads-lustro") {
  // BOM para o Excel abrir com acento correto
  const blob = new Blob(["﻿" + conteudo], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${prefixo}-${format(new Date(), "yyyy-MM-dd-HHmm")}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
