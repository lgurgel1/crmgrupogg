/** Regras puras do Modo ligação: etapas do roteiro, preenchimento dos scripts e resumo da qualificação (BANT). */
import { normalizar, preencherScript, removerMarcacao, type LeadParaScript } from "@/lib/playbook";

export const CHAVES_ETAPA = [
  "abertura", "interesse", "need", "timing", "budget", "authority",
  "posicionamento", "transicao", "direcionamento", "objecao", "blindar", "confirmacao",
] as const;

export type EtapaLigacao = { chave: string; titulo: string; nome: string; md: string };

const MARCADOR = /^\s*<!--\s*etapa:([a-z_]+)\s*-->\s*$/i;
const TITULO = /^(#{1,6})\s+(.+?)\s*#*\s*$/;

/** Tira os comentários <!-- etapa:... --> (e qualquer comentário HTML) do markdown. */
export function removerMarcadores(md: string) {
  return md.replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*(\r?\n)?/gm, "");
}

/** Nome curto da etapa: o texto do título sem número, emoji e pontuação inicial. */
export function nomeDaEtapa(titulo: string) {
  return removerMarcacao(titulo).replace(/^[^\p{L}]+/u, "").trim() || titulo.trim();
}

/** Divide o roteiro pelos marcadores: cada etapa vai do título acima do marcador até o título da próxima etapa. */
export function dividirEtapas(md: string): EtapaLigacao[] {
  const linhas = md.split("\n");
  const titulos: number[] = [];
  const marcadores: { linha: number; chave: string }[] = [];
  let emCodigo = false;
  linhas.forEach((linha, i) => {
    if (/^\s*(```|~~~)/.test(linha)) emCodigo = !emCodigo;
    if (emCodigo) return;
    if (TITULO.test(linha)) titulos.push(i);
    const m = MARCADOR.exec(linha);
    if (m?.[1]) marcadores.push({ linha: i, chave: m[1].toLowerCase() });
  });
  const inicios = marcadores.map((m) => [...titulos].reverse().find((t) => t < m.linha) ?? m.linha);
  const saida: EtapaLigacao[] = [];
  let carregado: string[] = [];
  marcadores.forEach((marcador, i) => {
    const ini = inicios[i] ?? marcador.linha;
    const fim = inicios[i + 1] ?? linhas.length;
    const trecho = [...carregado, ...linhas.slice(ini, fim)];
    carregado = [];
    // título solto no fim (sem conteúdo) vira cabeçalho da próxima etapa
    if (i < marcadores.length - 1) {
      let ultimo = trecho.length - 1;
      while (ultimo >= 0 && !trecho[ultimo]?.trim()) ultimo--;
      const linhaUltima = trecho[ultimo] ?? "";
      if (ultimo > 0 && TITULO.test(linhaUltima) && !MARCADOR.test(trecho[ultimo + 1] ?? "")) {
        carregado = [linhaUltima, ""];
        trecho.splice(ultimo);
      }
    }
    const tituloLinha = linhas[ini] ?? "";
    const texto = TITULO.exec(tituloLinha)?.[2] ?? marcador.chave;
    saida.push({ chave: marcador.chave, titulo: texto, nome: nomeDaEtapa(texto), md: removerMarcadores(trecho.join("\n")).trim() });
  });
  return saida;
}

/** Texto antes do primeiro marcador de etapa (e do título dessa etapa), sem o título principal "# ". */
export function introducaoRoteiro(md: string) {
  const etapas = dividirEtapas(md);
  const primeira = etapas[0];
  if (!primeira) return "";
  const linhas = md.split("\n");
  const cabecalho = primeira.md.split("\n")[0]?.trim() ?? "";
  const idx = linhas.findIndex((l) => l.trim() === cabecalho);
  const antes = (idx > 0 ? linhas.slice(0, idx) : []).filter((l) => !/^#\s/.test(l));
  return removerMarcadores(antes.join("\n")).trim();
}

/** Seção ## cujo título começa com o texto pedido, até o próximo título ## (ou #). */
export function secaoDoDocumento(md: string, inicioTitulo: string) {
  const linhas = md.split("\n");
  const alvo = normalizar(inicioTitulo);
  const ini = linhas.findIndex((l) => /^##\s/.test(l) && normalizar(removerMarcacao(l.replace(/^##\s+/, ""))).startsWith(alvo));
  if (ini < 0) return "";
  let fim = linhas.findIndex((l, i) => i > ini && /^#{1,2}\s/.test(l));
  if (fim < 0) fim = linhas.length;
  return linhas.slice(ini, fim).join("\n").trim();
}

export type ContextoLigacao = {
  lead: LeadParaScript;
  seuNome?: string | undefined;
  dia?: string | undefined;
  horario?: string | undefined;
  especialista?: string | undefined;
};

/** Preenche [NOME], [EMPRESA], [SEU NOME] e, depois do agendamento, [DIA], [HORÁRIO] e [NOME DO ESPECIALISTA]. */
export function preencherLigacao(texto: string, ctx: ContextoLigacao) {
  let saida = texto;
  const trocar = (re: RegExp, valor: string | undefined) => {
    if (valor?.trim()) saida = saida.replace(re, valor.trim());
  };
  trocar(/\[SEU NOME\]/gi, ctx.seuNome);
  trocar(/\[NOME DO ESPECIALISTA\]/gi, ctx.especialista);
  trocar(/\[DIA\]/gi, ctx.dia);
  trocar(/\[HOR[AÁ]RIO\]/gi, ctx.horario);
  return preencherScript(saida, ctx.lead);
}

export const DIFICULDADES = ["Pouca procura", "Poucos fechamentos", "Dependência de indicação", "Falta de previsibilidade", "Outra"];
export const FAIXAS_FATURAMENTO = ["Até R$ 20 mil", "R$ 20–40 mil", "R$ 40–70 mil", "R$ 70–100 mil", "+R$ 100 mil"];
export const ONDE_INVESTE = ["Meta Ads", "Google", "Influenciadores", "Offline", "Não investe"];

/** Chip de faturamento a partir da faixa do formulário (pelo maior valor da faixa). */
export function faixaInicial(faixa: string | null | undefined): string | undefined {
  if (!faixa?.trim()) return undefined;
  if (FAIXAS_FATURAMENTO.includes(faixa)) return faixa;
  const valores = [...faixa.replace(/\./g, "").matchAll(/\d+/g)].map((m) => Number(m[0]));
  if (!valores.length) return undefined;
  if (faixa.trim().startsWith("+")) return (valores[0] ?? 0) >= 100000 ? "+R$ 100 mil" : undefined;
  const maior = Math.max(...valores);
  if (maior <= 20000) return "Até R$ 20 mil";
  if (maior <= 40000) return "R$ 20–40 mil";
  if (maior <= 70000) return "R$ 40–70 mil";
  if (maior <= 100000) return "R$ 70–100 mil";
  return "+R$ 100 mil";
}

export type Bant = {
  pode_falar?: boolean;
  conhecia?: boolean;
  dificuldade?: string;
  dificuldade_outra?: string;
  vendas_mes?: number;
  ticket_medio?: number;
  impacto?: string;
  prioridade?: "agora" | "mais_pra_frente";
  gatilho_prioridade?: string;
  faturamento?: string;
  invest_marketing?: number;
  onde_investe?: string[];
  decisor?: "so_ele" | "com_socio" | "outro";
  socio_nome?: string;
  socio_participa?: boolean;
  invest_viavel?: "sim" | "talvez" | "nao";
  acima_minimo?: boolean;
  quem_conduz?: "especialista" | "eu";
  blindar_confirmou?: boolean;
  blindar_nao_falta?: boolean;
  blindar_repetiu?: boolean;
  whatsapp_confirmado?: boolean;
  whatsapp_outro?: string;
  grupo_enviado?: boolean;
};

export function lerBant(valor: unknown): Bant {
  return valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as Bant) : {};
}

export function bantVazio(valor: unknown) {
  return Object.values(lerBant(valor)).every((v) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0));
}

export function itensBlindar(bant: Bant) {
  return [bant.blindar_confirmou, bant.blindar_nao_falta, bant.blindar_repetiu].filter((v) => v === true).length;
}

export function reuniaoBlindada(valor: unknown) {
  return itensBlindar(lerBant(valor)) === 3;
}

const moeda = (n: number) => `R$ ${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Linhas legíveis da qualificação, na ordem em que o closer lê. */
export function linhasQualificacao(bant: Bant): { rotulo: string; valor: string }[] {
  const l: { rotulo: string; valor: string }[] = [];
  const dif = bant.dificuldade === "Outra" ? bant.dificuldade_outra?.trim() || "Outra" : bant.dificuldade;
  if (dif) l.push({ rotulo: "Dificuldade", valor: dif });
  if (bant.vendas_mes !== undefined) l.push({ rotulo: "Vendas/mês", valor: String(bant.vendas_mes) });
  if (bant.ticket_medio !== undefined) l.push({ rotulo: "Ticket médio", valor: moeda(bant.ticket_medio) });
  if (bant.impacto?.trim()) l.push({ rotulo: "Impacto", valor: bant.impacto.trim() });
  if (bant.faturamento) l.push({ rotulo: "Faturamento", valor: bant.faturamento });
  const onde = (bant.onde_investe ?? []).filter((o) => o !== "Não investe");
  if (bant.onde_investe?.includes("Não investe") && !onde.length) l.push({ rotulo: "Marketing", valor: "Não investe" });
  else if (bant.invest_marketing !== undefined || onde.length)
    l.push({ rotulo: "Marketing", valor: [bant.invest_marketing !== undefined ? `${moeda(bant.invest_marketing)}/mês` : "", onde.join(", ")].filter(Boolean).join(" em ") });
  if (bant.prioridade) l.push({ rotulo: "Prioridade", valor: bant.prioridade === "agora" ? "Agora" : `Mais pra frente${bant.gatilho_prioridade?.trim() ? ` (vira prioridade se: ${bant.gatilho_prioridade.trim()})` : ""}` });
  if (bant.decisor) l.push({ rotulo: "Quem decide", valor: bant.decisor === "so_ele" ? "Só ele" : bant.decisor === "outro" ? "Outra pessoa" : `Com o sócio${bant.socio_nome?.trim() ? ` (${bant.socio_nome.trim()})` : ""}` });
  if (bant.decisor === "com_socio" && bant.socio_participa !== undefined) l.push({ rotulo: "Sócio na reunião", valor: bant.socio_participa ? "Sim" : "Não" });
  if (bant.invest_viavel) l.push({ rotulo: "Investimento viável", valor: { sim: "Sim", talvez: "Talvez", nao: "Não" }[bant.invest_viavel] });
  const blind = itensBlindar(bant);
  if (blind > 0 || bant.quem_conduz) l.push({ rotulo: "Reunião blindada", valor: `${blind === 3 ? "Sim" : "Não"} (${blind}/3)` });
  return l;
}

/** Resumo automático para o closer, editável antes de salvar. */
export function gerarResumo(bant: Bant) {
  const p: string[] = [];
  const dif = bant.dificuldade === "Outra" ? bant.dificuldade_outra?.trim() : bant.dificuldade;
  if (dif) p.push(`Dificuldade: ${minuscula(dif)}.`);
  if (bant.vendas_mes !== undefined) p.push(`Vendas/mês: ${bant.vendas_mes}.`);
  if (bant.ticket_medio !== undefined) p.push(`Ticket: ${moeda(bant.ticket_medio)}.`);
  if (bant.impacto?.trim()) p.push(`Impacto: ${bant.impacto.trim().replace(/\.$/, "")}.`);
  if (bant.faturamento) p.push(`Faturamento: ${bant.faturamento}.`);
  const onde = (bant.onde_investe ?? []).filter((o) => o !== "Não investe");
  if (bant.onde_investe?.includes("Não investe") && !onde.length) p.push("Não investe em marketing.");
  else if (bant.invest_marketing !== undefined) p.push(`Investe ${moeda(bant.invest_marketing)}/mês${onde.length ? ` em ${onde.join(", ")}` : " em marketing"}.`);
  else if (onde.length) p.push(`Investe em ${onde.join(", ")}.`);
  if (bant.prioridade === "agora") p.push("Prioridade: agora.");
  if (bant.prioridade === "mais_pra_frente") p.push(`Prioridade: mais pra frente${bant.gatilho_prioridade?.trim() ? ` (vira prioridade se: ${bant.gatilho_prioridade.trim()})` : ""}.`);
  if (bant.decisor === "so_ele") p.push("Decide sozinho.");
  if (bant.decisor === "outro") p.push("Decisão depende de outra pessoa.");
  if (bant.decisor === "com_socio") {
    const nome = bant.socio_nome?.trim() ? ` (${bant.socio_nome.trim()})` : "";
    const participa = bant.socio_participa === true ? ", que vai participar" : bant.socio_participa === false ? ", que não vai participar" : "";
    p.push(`Decide com o sócio${nome}${participa}.`);
  }
  if (bant.invest_viavel) p.push(`Investimento: ${{ sim: "viável", talvez: "talvez viável", nao: "não viável" }[bant.invest_viavel]}.`);
  const blind = itensBlindar(bant);
  if (blind > 0 || bant.quem_conduz) p.push(`Reunião blindada: ${blind === 3 ? "sim" : "não"} (${blind}/3).`);
  return p.join(" ");
}

/** Horário do retorno a partir de um atalho, no fuso America/Fortaleza (UTC-3, sem horário de verão). */
export function horarioRetorno(atalho: "2h" | "amanha" | "2dias", agora = new Date()) {
  if (atalho === "2h") return new Date(agora.getTime() + 2 * 3_600_000);
  const local = new Date(agora.getTime() - 3 * 3_600_000);
  local.setUTCDate(local.getUTCDate() + (atalho === "amanha" ? 1 : 2));
  const dia = local.toISOString().slice(0, 10);
  return new Date(`${dia}T${atalho === "amanha" ? "09" : "10"}:00:00-03:00`);
}
