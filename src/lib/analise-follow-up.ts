import type { Database } from "@/types/database";

export type MetricaLead = Database["public"]["Views"]["vw_metricas_leads"]["Row"];

export type LimitesPeriodo = {
  inicio: Date | null;
  fim: Date | null;
};

export type FiltroAnalise = LimitesPeriodo & {
  empresaId?: string | null;
  somenteComercial?: boolean;
};

export type ResumoFollowUp = {
  leads: number;
  ligados: number;
  contatados: number;
  reunioes: number;
  realizadas: number;
  ganhos: number;
  nuncaLigados: number;
  ligadosAte5: number;
  totalLigacoes: number;
  ligacoesAtendidas: number;
  tempoMedio: number | null;
  tempoMediano: number | null;
  percentualAte5: number | null;
  percentualNuncaLigados: number | null;
  taxaAtendimento: number | null;
  percentualContatados: number | null;
  percentualReuniao: number | null;
  percentualRealizada: number | null;
  percentualGanho: number | null;
};

const MINUTO = 60;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

function numeroValido(valor: number | null): valor is number {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0;
}

export function foiLigado(lead: Pick<MetricaLead, "primeira_ligacao_em">) {
  return lead.primeira_ligacao_em !== null;
}

export function emHorarioComercial(valor: string) {
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime())) return false;
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Fortaleza",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(data);
  const hora = Number(partes.find((parte) => parte.type === "hour")?.value);
  const minuto = Number(partes.find((parte) => parte.type === "minute")?.value);
  const minutos = hora * 60 + minuto;
  return minutos >= 8 * 60 && minutos < 20 * 60;
}

export function filtrarLeadsAnalise(leads: MetricaLead[], filtro: FiltroAnalise) {
  return leads.filter((lead) => {
    if (lead.eh_teste === true) return false;
    if (filtro.empresaId && lead.organizacao_id !== filtro.empresaId) return false;
    if (!lead.recebido_em) return false;
    if (filtro.somenteComercial && !emHorarioComercial(lead.recebido_em)) return false;
    const recebido = new Date(lead.recebido_em).getTime();
    if (!Number.isFinite(recebido)) return false;
    if (filtro.inicio && recebido < filtro.inicio.getTime()) return false;
    if (filtro.fim && recebido > filtro.fim.getTime()) return false;
    return true;
  });
}

export function periodoAnterior(periodo: LimitesPeriodo): LimitesPeriodo {
  if (!periodo.inicio || !periodo.fim) return { inicio: null, fim: null };
  const duracao = periodo.fim.getTime() - periodo.inicio.getTime() + 1;
  return {
    inicio: new Date(periodo.inicio.getTime() - duracao),
    fim: new Date(periodo.inicio.getTime() - 1),
  };
}

export function media(valores: number[]) {
  if (!valores.length) return null;
  return valores.reduce((total, valor) => total + valor, 0) / valores.length;
}

export function mediana(valores: number[]) {
  if (!valores.length) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2
    ? ordenados[meio]!
    : (ordenados[meio - 1]! + ordenados[meio]!) / 2;
}

function percentual(parte: number, total: number) {
  return total > 0 ? (parte / total) * 100 : null;
}

export function resumirFollowUp(leads: MetricaLead[]): ResumoFollowUp {
  const tempos = leads
    .map((lead) => lead.segundos_ate_primeira_ligacao)
    .filter(numeroValido);
  const ligados = leads.filter(foiLigado).length;
  const contatados = leads.filter((lead) => lead.primeiro_contato_em !== null).length;
  const reunioes = leads.filter((lead) => lead.teve_reuniao === true).length;
  const realizadas = leads.filter((lead) => lead.reuniao_realizada === true).length;
  const ganhos = leads.filter((lead) => lead.ganho === true).length;
  const nuncaLigados = leads.length - ligados;
  const ligadosAte5 = leads.filter((lead) => {
    const segundos = lead.segundos_ate_primeira_ligacao;
    return numeroValido(segundos) && segundos <= 5 * MINUTO;
  }).length;
  const totalLigacoes = leads.reduce((total, lead) => total + (lead.total_ligacoes ?? 0), 0);
  const ligacoesAtendidas = leads.reduce((total, lead) => total + (lead.ligacoes_atendidas ?? 0), 0);

  return {
    leads: leads.length,
    ligados,
    contatados,
    reunioes,
    realizadas,
    ganhos,
    nuncaLigados,
    ligadosAte5,
    totalLigacoes,
    ligacoesAtendidas,
    tempoMedio: media(tempos),
    tempoMediano: mediana(tempos),
    percentualAte5: percentual(ligadosAte5, leads.length),
    percentualNuncaLigados: percentual(nuncaLigados, leads.length),
    taxaAtendimento: percentual(ligacoesAtendidas, totalLigacoes),
    percentualContatados: percentual(contatados, leads.length),
    percentualReuniao: percentual(reunioes, leads.length),
    percentualRealizada: percentual(realizadas, reunioes),
    percentualGanho: percentual(ganhos, realizadas),
  };
}

export function formatarDuracao(segundos: number | null) {
  if (segundos === null || !Number.isFinite(segundos)) return "—";
  const minutos = Math.max(0, Math.round(segundos / 60));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  return `${horas} h ${String(minutos % 60).padStart(2, "0")} min`;
}

export function formatarPercentual(valor: number | null) {
  if (valor === null || !Number.isFinite(valor)) return "—";
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(valor)}%`;
}

export function respostasPorPasso(leads: MetricaLead[]) {
  return Array.from({ length: 9 }, (_, indice) => ({
    passo: indice + 1,
    quantidade: leads.filter((lead) => lead.passo_resposta === indice + 1).length,
  }));
}

export function funilFollowUp(resumo: ResumoFollowUp) {
  const etapas = [
    { nome: "Recebidos", quantidade: resumo.leads },
    { nome: "Ligados", quantidade: resumo.ligados },
    { nome: "Contatados", quantidade: resumo.contatados },
    { nome: "Reunião", quantidade: resumo.reunioes },
    { nome: "Reunião realizada", quantidade: resumo.realizadas },
    { nome: "Ganho", quantidade: resumo.ganhos },
  ];
  return etapas.map((etapa, indice) => ({
    ...etapa,
    conversao: indice === 0 ? 100 : percentual(etapa.quantidade, etapas[indice - 1]!.quantidade),
  }));
}

export const FAIXAS_LIGACAO = [
  "Até 5 min",
  "5–30 min",
  "30 min–2 h",
  "2–24 h",
  "Mais de 24 h",
  "Nunca ligado",
] as const;

export function ligacoesPorFaixa(leads: MetricaLead[]) {
  const quantidades = [0, 0, 0, 0, 0, 0];
  for (const lead of leads) {
    const segundos = lead.segundos_ate_primeira_ligacao;
    if (!foiLigado(lead)) quantidades[5]! += 1;
    else if (!numeroValido(segundos)) continue;
    else if (segundos <= 5 * MINUTO) quantidades[0]! += 1;
    else if (segundos <= 30 * MINUTO) quantidades[1]! += 1;
    else if (segundos <= 2 * HORA) quantidades[2]! += 1;
    else if (segundos <= DIA) quantidades[3]! += 1;
    else quantidades[4]! += 1;
  }
  return FAIXAS_LIGACAO.map((faixa, indice) => ({ faixa, quantidade: quantidades[indice]! }));
}

export type CampoAgrupamento = "ad_name" | "segmento" | "utm_source";

export function agruparDesempenho(leads: MetricaLead[], campo: CampoAgrupamento) {
  const vazio = campo === "ad_name"
    ? "Sem anúncio identificado"
    : campo === "segmento"
      ? "Sem segmento identificado"
      : "Sem origem identificada";
  const grupos = new Map<string, MetricaLead[]>();
  for (const lead of leads) {
    const nome = lead[campo]?.trim() || vazio;
    grupos.set(nome, [...(grupos.get(nome) ?? []), lead]);
  }
  return [...grupos.entries()].map(([nome, itens]) => {
    const resumo = resumirFollowUp(itens);
    const campanhas = campo === "ad_name"
      ? [...new Set(itens.map((lead) => lead.campaign_name?.trim()).filter(Boolean))].sort()
      : [];
    return {
      nome,
      campanha: campanhas.join(" · "),
      leads: resumo.leads,
      percentualContatados: resumo.percentualContatados,
      reunioes: resumo.reunioes,
      ganhos: resumo.ganhos,
      tempoMedio: resumo.tempoMedio,
    };
  }).sort((a, b) => b.leads - a.leads || a.nome.localeCompare(b.nome, "pt-BR"));
}

export function chaveDiaLocal(valor: string | Date) {
  const data = typeof valor === "string" ? new Date(valor) : valor;
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(data);
  const numero = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? "00";
  return `${numero("year")}-${numero("month")}-${numero("day")}`;
}

function proximoDia(dia: string) {
  const data = new Date(`${dia}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + 1);
  return data.toISOString().slice(0, 10);
}

function rotuloDia(dia: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${dia}T12:00:00Z`));
}

export function serieDiaria(leads: MetricaLead[], periodo: LimitesPeriodo) {
  const dias = new Map<string, MetricaLead[]>();
  for (const lead of leads) {
    if (!lead.recebido_em) continue;
    const dia = chaveDiaLocal(lead.recebido_em);
    dias.set(dia, [...(dias.get(dia) ?? []), lead]);
  }
  let primeiro = periodo.inicio ? chaveDiaLocal(periodo.inicio) : null;
  let ultimo = periodo.fim ? chaveDiaLocal(periodo.fim) : null;
  if (!primeiro || !ultimo) {
    const ordenados = [...dias.keys()].sort();
    primeiro = ordenados[0] ?? null;
    ultimo = ordenados.at(-1) ?? null;
  }
  if (!primeiro || !ultimo || primeiro > ultimo) return [];
  const serie = [];
  for (let dia = primeiro; ; dia = proximoDia(dia)) {
    const itens = dias.get(dia) ?? [];
    const tempos = itens.map((lead) => lead.segundos_ate_primeira_ligacao).filter(numeroValido);
    serie.push({ dia, rotulo: rotuloDia(dia), leads: itens.length, tempoMedio: media(tempos) });
    if (dia === ultimo) return serie;
  }
}
