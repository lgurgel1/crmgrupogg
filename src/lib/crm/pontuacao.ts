import type { Lead, Regra } from "@/lib/crm/tipos";

/**
 * A pontuacao sai sempre de calcular_pontuacao_lustro, no banco.
 * Este arquivo so traduz valores e monta a leitura da composicao na tela.
 * Nada aqui recalcula nota.
 *
 * A regra tem um condicional: o formulario do Respondi so pergunta a
 * disposicao a investir para quem marca uma das duas faixas de faturamento de
 * baixo. Nas quatro de cima a pergunta nao aparece, e a disposicao nao soma.
 */

/** Acima deste valor de faturamento a disposicao nem e perguntada. */
export const TETO_FATURAMENTO_COM_DISPOSICAO = 2;

/** Como a disposicao aparece no formulario, e o que vai gravado na coluna. */
export const OPCOES_DISPOSICAO = [
  { valor: "disposto", rotulo: "Sim" },
  { valor: "nao_disposto", rotulo: "Não" },
  { valor: "nao_informado", rotulo: "Não informado" },
] as const;

/**
 * Valor que a funcao do banco espera em p_disposicao.
 * Nao informado vira null, e nulo nao e Nao, entao lead de faturamento alto
 * continua qualificando mesmo sem ter respondido a pergunta.
 */
export function disposicaoParaRegra(valor: string | null | undefined) {
  if (valor === "disposto") return "Sim";
  if (valor === "nao_disposto") return "Não";
  return null;
}

/** Opcoes de faturamento lidas do banco, da menor para a maior pontuacao. */
export function opcoesFaturamento(regras: Regra[]) {
  return regras
    .filter((r) => r.campo === "faturamento")
    .sort((a, b) => a.pontos - b.pontos)
    .map((r) => ({ valor: r.valor, rotulo: r.valor, pontos: r.pontos }));
}

function pontosDe(regras: Regra[], campo: string, valor: string | null) {
  if (valor === null) return 0;
  return regras.find((r) => r.campo === campo && r.valor === valor)?.pontos ?? 0;
}

/** Quanto vale a faixa de faturamento escolhida. */
export function pontosDoFaturamento(regras: Regra[], faixa: string | null) {
  return pontosDe(regras, "faturamento", faixa);
}

/** A disposicao so entra na conta nas duas faixas de baixo. */
export function disposicaoSeAplica(pontosFaturamento: number) {
  return pontosFaturamento <= TETO_FATURAMENTO_COM_DISPOSICAO;
}

/** Maior nota possivel com as regras ativas de agora, respeitando o condicional. */
export function pontuacaoMaxima(regras: Regra[]) {
  const ativas = regras.filter((r) => r.ativo);
  const faturamentos = ativas.filter((r) => r.campo === "faturamento");
  const maiorDisposicao = ativas
    .filter((r) => r.campo === "disposicao")
    .reduce((m, r) => Math.max(m, r.pontos), 0);

  if (faturamentos.length === 0) return maiorDisposicao;

  return faturamentos.reduce((maior, r) => {
    const total = r.pontos + (disposicaoSeAplica(r.pontos) ? maiorDisposicao : 0);
    return Math.max(maior, total);
  }, 0);
}

export type Composicao = {
  faturamento: number;
  disposicao: number;
  /** falso quando a pergunta nem chegou a ser feita, por causa do condicional */
  disposicaoSeAplica: boolean;
  soma: number;
  total: number;
  /** falso quando as regras mudaram depois de o lead ter sido pontuado */
  confere: boolean;
};

/** Quebra a nota gravada nos criterios, para a linha do painel lateral. */
export function composicaoPontuacao(
  lead: Pick<Lead, "faturamento_faixa" | "disposicao" | "pontuacao">,
  regras: Regra[],
): Composicao {
  const faturamento = pontosDoFaturamento(regras, lead.faturamento_faixa);
  const aplica = disposicaoSeAplica(faturamento);

  const disposicao = aplica
    ? pontosDe(regras, "disposicao", disposicaoParaRegra(lead.disposicao))
    : 0;

  const soma = faturamento + disposicao;

  return {
    faturamento,
    disposicao,
    disposicaoSeAplica: aplica,
    soma,
    total: lead.pontuacao,
    confere: soma === lead.pontuacao,
  };
}
