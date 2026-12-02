/**
 * Mapeamento do formulario do Respondi para as colunas do lead.
 *
 * O Respondi identifica a resposta pelo texto da pergunta, e esse texto muda.
 * O formulario real de setembro de 2026 ja chegou com titulos diferentes dos
 * que estavam na spec: "Qual o seu nome?" no lugar de "Qual é o seu nome?",
 * "Qual o faturamento mensal médio da sua empresa?" no lugar de "Qual
 * faturamento mensal da empresa?", e assim por diante.
 *
 * Por isso o casamento nao e por titulo exato. Cada campo tem os titulos ja
 * vistos, comparados sem acento e sem caixa, e um padrao por palavra-chave que
 * segura a mudanca de redacao. A ordem da lista importa: o primeiro campo que
 * casar leva a pergunta, e e por isso que instagram vem antes de empresa, ja
 * que "Qual o Instagram da sua empresa?" contem as duas palavras.
 */

export type CampoRespondi =
  | "nome"
  | "telefone"
  | "email"
  | "instagram"
  | "empresa"
  | "servico"
  | "veiculo"
  | "faturamento"
  | "disposicao"
  | "ja_investe"
  | "segmento";

/** Sem acento, sem caixa, espaco colapsado e sem pontuacao nas pontas. */
export function normalizarPergunta(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[?!.:,;]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Regra = {
  campo: CampoRespondi;
  /** titulos ja observados, guardados em texto normal para ficar legivel */
  titulos: string[];
  /** rede de seguranca quando a redacao mudar */
  padrao: RegExp;
};

export const MAPA_RESPONDI: Regra[] = [
  { campo: "servico", titulos: [], padrao: /\bservico\b/ },
  { campo: "veiculo", titulos: [], padrao: /\b(veiculo|carro|automovel)\b/ },
  {
    campo: "telefone",
    titulos: ["Qual seu telefone com Whatsapp?", "Qual seu telefone com WhatsApp?"],
    padrao: /\b(telefone|whatsapp|whats|celular|contato)\b/,
  },
  {
    campo: "email",
    titulos: ["Qual o seu email?"],
    padrao: /\be-?mail\b/,
  },
  {
    campo: "instagram",
    titulos: ["Qual o Instagram da sua empresa?", "Qual Instagram da sua empresa?"],
    padrao: /\b(instagram|insta|arroba|perfil)\b/,
  },
  {
    campo: "faturamento",
    titulos: [
      "Qual o faturamento mensal médio da sua empresa?",
      "Qual faturamento mensal da empresa?",
    ],
    padrao: /\b(faturamento|fatura|receita mensal)\b/,
  },
  {
    campo: "ja_investe",
    titulos: ["Quanto você já investe em anúncios de tráfego pago?"],
    padrao: /invest\w*\s+(em\s+)?(anuncio|trafego|ads|midia)|quanto\s+.*invest/,
  },
  {
    campo: "disposicao",
    titulos: ["Neste momento, você está disponível para investir"],
    padrao: /(disponivel|disposto|pronto|preparado)\s+(para|a)\s+invest|disposicao/,
  },
  {
    campo: "segmento",
    titulos: ["Qual o segmento do seu negócio?", "Qual é o seu segmento?"],
    padrao: /\b(segmento|ramo|nicho)\b|area de atuacao/,
  },
  {
    campo: "empresa",
    // so casa quando a pergunta e claramente sobre o nome da empresa, senao
    // roubaria a pergunta do Instagram, que tambem fala em empresa
    titulos: ["Qual o nome da sua empresa?"],
    padrao: /nome (da|do) (sua |seu )?(empresa|negocio)|razao social/,
  },
  {
    campo: "nome",
    titulos: ["Qual o seu nome?", "Qual é o seu nome?"],
    padrao: /\bnome\b/,
  },
];

const TITULOS_NORMALIZADOS = MAPA_RESPONDI.map((r) => ({
  campo: r.campo,
  titulos: r.titulos.map(normalizarPergunta),
  padrao: r.padrao,
}));

/**
 * Descobre a que campo uma pergunta pertence.
 * Primeiro tenta titulo conhecido, depois o padrao por palavra-chave.
 * Sem casar com nada, devolve null e a resposta segue guardada em respostas.
 */
export function campoDaPergunta(pergunta: string): CampoRespondi | null {
  const alvo = normalizarPergunta(pergunta);
  if (!alvo) return null;

  for (const regra of TITULOS_NORMALIZADOS) {
    if (regra.titulos.includes(alvo)) return regra.campo;
  }
  for (const regra of TITULOS_NORMALIZADOS) {
    if (regra.padrao.test(alvo)) return regra.campo;
  }
  return null;
}

/** Normaliza a disposicao para os tres valores que a coluna aceita. */
export function normalizarDisposicao(resposta: string | null): string {
  if (!resposta) return "nao_informado";
  const v = normalizarPergunta(resposta);
  if (/^(sim|s|claro|com certeza|estou|tenho)\b/.test(v)) return "disposto";
  if (/^(nao|n)\b/.test(v)) return "nao_disposto";
  return "nao_informado";
}
