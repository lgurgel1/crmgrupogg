/** Regras puras do Playbook: categorias, âncoras, busca, texto dos scripts e preenchimento por lead. */

export type CategoriaPlaybook = "guia" | "ligacao" | "prospeccao" | "follow_up" | "reuniao" | "reativacao";

export const CATEGORIAS_PLAYBOOK: { chave: CategoriaPlaybook; rotulo: string }[] = [
  { chave: "guia", rotulo: "Comece aqui" },
  { chave: "ligacao", rotulo: "Ligação" },
  { chave: "prospeccao", rotulo: "Prospecção" },
  { chave: "follow_up", rotulo: "Follow up" },
  { chave: "reuniao", rotulo: "Reunião" },
  { chave: "reativacao", rotulo: "Reativação" },
];

export const SLUG_INICIAL = "como-usar";

export type DocPlaybook = {
  id: string;
  organizacao_id: string;
  slug: string;
  titulo: string;
  descricao: string | null;
  categoria: string;
  ordem: number;
  etapas_chaves: string[];
  conteudo_md: string;
  ativo: boolean;
  atualizado_em: string;
  modo_ligacao: boolean;
};

/** minúsculas e sem acentos, para comparar textos */
export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function gerarSlug(texto: string) {
  return normalizar(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "documento";
}

/** Remove a marcação inline do markdown, mantendo os campos entre colchetes. */
export function removerMarcacao(texto: string) {
  return texto
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, "$1$2")
    .replace(/~~(.+?)~~/g, "$1");
}

export type TituloSecao = { nivel: 2 | 3; texto: string; id: string; linha: number };

/** Títulos ## e ### com ids únicos, na ordem do documento (linha começa em 1). */
export function extrairTitulos(md: string): TituloSecao[] {
  const usados = new Map<string, number>();
  const saida: TituloSecao[] = [];
  let emCodigo = false;
  md.split("\n").forEach((linha, i) => {
    if (/^\s*(```|~~~)/.test(linha)) emCodigo = !emCodigo;
    if (emCodigo) return;
    const m = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(linha);
    if (!m || !m[1] || !m[2]) return;
    const texto = removerMarcacao(m[2]).trim();
    const base = gerarSlug(texto);
    const vezes = usados.get(base) ?? 0;
    usados.set(base, vezes + 1);
    saida.push({ nivel: m[1].length === 2 ? 2 : 3, texto, id: vezes ? `${base}-${vezes + 1}` : base, linha: i + 1 });
  });
  return saida;
}

/** Texto puro de um bloco de citação: sem ">" e sem marcação, com as quebras de linha. */
export function textoDoScript(trechoMd: string) {
  return trechoMd
    .split("\n")
    .map((linha) => linha.replace(/^\s*(>\s?)+/, ""))
    .map((linha) => removerMarcacao(linha))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type LeadParaScript = { nome: string; empresa: string | null; segmento: string | null };

export function empresaDoLead(lead: LeadParaScript) {
  const empresa = lead.empresa?.trim();
  if (empresa) return empresa;
  const segmento = normalizar(lead.segmento ?? "");
  if (/agencia|viage/.test(segmento)) return "sua agência";
  if (/hotel|pousada/.test(segmento)) return "sua pousada";
  return "sua empresa";
}

/** [NOME], [LEAD] e @lead viram o primeiro nome; [EMPRESA] vira a empresa do lead. Demais colchetes ficam. */
export function preencherScript(texto: string, lead: LeadParaScript) {
  const primeiro = lead.nome.trim().split(/\s+/)[0] ?? "";
  return texto
    .replace(/\[(NOME|LEAD)\]/gi, primeiro)
    .replace(/@lead\b/gi, primeiro)
    .replace(/\[EMPRESA\]/gi, empresaDoLead(lead));
}

export type ResultadoBusca = { doc: DocPlaybook; antes: string; termo: string; depois: string };

/** Busca no título, descrição e conteúdo, sem diferenciar acentos nem maiúsculas. */
export function buscarNoPlaybook(docs: DocPlaybook[], termo: string): ResultadoBusca[] {
  const alvo = normalizar(termo.trim());
  if (alvo.length < 2) return [];
  const saida: ResultadoBusca[] = [];
  for (const doc of docs) {
    const fontes = [doc.conteudo_md, doc.descricao ?? "", doc.titulo].map((f) =>
      removerMarcacao(f.replace(/^\s*(#+|>|[-*]|\d+\.)\s*/gm, "")).replace(/\s+/g, " "),
    );
    for (const fonte of fontes) {
      const idx = indiceNormalizado(fonte, alvo);
      if (idx < 0) continue;
      const fim = idx + comprimentoOriginal(fonte, idx, alvo.length);
      const ini = Math.max(0, idx - 50);
      saida.push({
        doc,
        antes: (ini > 0 ? "…" : "") + fonte.slice(ini, idx),
        termo: fonte.slice(idx, fim),
        depois: fonte.slice(fim, fim + 70) + (fim + 70 < fonte.length ? "…" : ""),
      });
      break;
    }
  }
  return saida;
}

/** índice no texto original onde começa o termo normalizado */
function indiceNormalizado(texto: string, alvo: string) {
  for (let i = 0; i < texto.length; i++) {
    if (normalizar(texto.slice(i, i + alvo.length + 4)).startsWith(alvo)) return i;
  }
  return -1;
}

function comprimentoOriginal(texto: string, inicio: number, tamanho: number) {
  let n = tamanho;
  while (inicio + n < texto.length && normalizar(texto.slice(inicio, inicio + n)).length < tamanho) n++;
  return n;
}

/** Vizinho da mesma categoria e empresa para trocar a ordem. */
export function vizinhoParaTrocar(docs: DocPlaybook[], doc: DocPlaybook, direcao: -1 | 1) {
  const grupo = docs
    .filter((d) => d.ativo && d.categoria === doc.categoria && d.organizacao_id === doc.organizacao_id)
    .sort((a, b) => a.ordem - b.ordem);
  const i = grupo.findIndex((d) => d.id === doc.id);
  return grupo[i + direcao];
}

export function proximaOrdem(docs: DocPlaybook[], categoria: string, organizacaoId: string) {
  const ordens = docs.filter((d) => d.categoria === categoria && d.organizacao_id === organizacaoId).map((d) => d.ordem);
  return ordens.length ? Math.max(...ordens) + 1 : 0;
}

export function slugLivre(docs: DocPlaybook[], titulo: string, organizacaoId: string) {
  const base = gerarSlug(titulo);
  const usados = new Set(docs.filter((d) => d.organizacao_id === organizacaoId).map((d) => d.slug));
  let slug = base;
  for (let n = 2; usados.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export function dataAtualizacao(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}
