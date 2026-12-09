import type { Empresa } from "@/lib/empresa";
import type { Etapa, Etiqueta, Funil, Lead, LeadCompleto } from "@/lib/crm/tipos";
import { noPeriodo } from "@/lib/operacao";

export const TODAS_AS_EMPRESAS = "__todas_as_empresas__";
export const CHAVE_OCULTAR_TESTES = "gg:ocultar-testes";
const CHAVE_FUNIL = "gg:funil:";

export function funisDaEmpresa(funis: Funil[], empresa: Empresa) {
  return empresa.consolidadora
    ? funis
    : funis.filter((funil) => funil.organizacao_id === empresa.id);
}

export function escolherFunil(
  empresa: Empresa,
  funis: Funil[],
  salvo?: string | null,
) {
  const disponiveis = funisDaEmpresa(funis, empresa);
  if (
    empresa.consolidadora &&
    (!salvo || salvo === TODAS_AS_EMPRESAS)
  ) {
    return TODAS_AS_EMPRESAS;
  }
  if (salvo && disponiveis.some((funil) => funil.id === salvo)) return salvo;
  if (empresa.consolidadora) return TODAS_AS_EMPRESAS;
  return (
    disponiveis.find((funil) => funil.padrao)?.id ?? disponiveis[0]?.id ?? ""
  );
}

export function lerFunilSalvo(empresaId: string) {
  try {
    return localStorage.getItem(`${CHAVE_FUNIL}${empresaId}`);
  } catch {
    return null;
  }
}

export function guardarFunil(empresaId: string, funilId: string) {
  try {
    localStorage.setItem(`${CHAVE_FUNIL}${empresaId}`, funilId);
  } catch {
    // A escolha continua valendo nesta tela quando o storage está indisponível.
  }
}

export function lerOcultarTestes() {
  try {
    return localStorage.getItem(CHAVE_OCULTAR_TESTES) !== "false";
  } catch {
    return true;
  }
}

export function guardarOcultarTestes(ocultar: boolean) {
  try {
    localStorage.setItem(CHAVE_OCULTAR_TESTES, String(ocultar));
  } catch {
    // Sem storage, o estado atual da tela continua funcionando.
  }
}

export function etapasVisiveis(
  etapas: Etapa[],
  funilIds: Set<string>,
  consolidado: boolean,
) {
  const selecionadas = etapas
    .filter((etapa) => funilIds.has(etapa.funil_id))
    .sort((a, b) => a.ordem - b.ordem);
  if (!consolidado) return selecionadas;

  const porChave = new Map<string, Etapa>();
  for (const etapa of selecionadas) {
    if (!porChave.has(etapa.chave)) porChave.set(etapa.chave, etapa);
  }
  return [...porChave.values()];
}

export function mapaColunas(etapas: Etapa[], colunas: Etapa[]) {
  const colunaPorChave = new Map(colunas.map((etapa) => [etapa.chave, etapa.id]));
  return Object.fromEntries(
    etapas.map((etapa) => [etapa.id, colunaPorChave.get(etapa.chave) ?? etapa.id]),
  );
}

export function destinoDoLead(
  etapaDestino: string,
  lead: LeadCompleto,
  etapas: Etapa[],
  consolidado: boolean,
) {
  const coluna = etapas.find((etapa) => etapa.id === etapaDestino);
  if (!coluna) return undefined;
  if (!consolidado) return coluna;
  return etapas.find(
    (etapa) => etapa.funil_id === lead.funil_id && etapa.chave === coluna.chave,
  );
}

type LeadFiltravel = Lead & { etiquetas?: string[] };

export function ehLeadTeste(lead: LeadFiltravel, etiquetas: Etiqueta[]) {
  const testes = new Set(
    etiquetas
      .filter((etiqueta) => etiqueta.nome.trim().toLocaleLowerCase("pt-BR") === "teste")
      .map((etiqueta) => etiqueta.id),
  );
  return lead.etiquetas?.some((id) => testes.has(id)) ?? false;
}

export function filtrarLeadsBase<T extends LeadFiltravel>(
  leads: T[],
  opcoes: {
    empresaId?: string | null;
    funilIds?: Set<string>;
    inicio: Date | null;
    fim: Date | null;
    ocultarTestes: boolean;
    etiquetas: Etiqueta[];
  },
) {
  return leads.filter((lead) => {
    if (opcoes.empresaId && lead.organizacao_id !== opcoes.empresaId) return false;
    if (opcoes.funilIds && !opcoes.funilIds.has(lead.funil_id)) return false;
    if (!noPeriodo(lead.recebido_em, opcoes.inicio, opcoes.fim)) return false;
    if (opcoes.ocultarTestes && ehLeadTeste(lead, opcoes.etiquetas)) return false;
    return true;
  });
}
