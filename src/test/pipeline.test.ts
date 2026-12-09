import { describe, expect, it } from "vitest";
import type { Empresa } from "@/lib/empresa";
import type { Etapa, Etiqueta, Funil, LeadCompleto } from "@/lib/crm/tipos";
import {
  TODAS_AS_EMPRESAS,
  destinoDoLead,
  escolherFunil,
  etapasVisiveis,
  filtrarLeadsBase,
  mapaColunas,
} from "@/lib/crm/pipeline";

const grupo: Empresa = { id: "grupo", slug: "grupo", nome: "Grupo GG", cor: "#5B8CFF", consolidadora: true };
const lustro: Empresa = { id: "lustro", slug: "lustro", nome: "Lustro", cor: "#E31E24", consolidadora: false };
const voatech: Empresa = { id: "voatech", slug: "voatech", nome: "VoaTech", cor: "#F97316", consolidadora: false };
const funis = [
  { id: "funil-lustro", organizacao_id: "lustro", nome: "Funil Respondi", padrao: true },
  { id: "funil-voatech", organizacao_id: "voatech", nome: "Pipeline VoaTech", padrao: true },
] as Funil[];

function etapa(funil_id: string, chave: string, ordem: number): Etapa {
  return { id: `${funil_id}-${chave}`, funil_id, chave, nome: chave, ordem } as Etapa;
}
const etapas = funis.flatMap((funil) => [etapa(funil.id, "novo", 1), etapa(funil.id, "ganho", 2)]);

function lead(id: string, organizacao_id: string, funil_id: string, etiquetas: string[] = []): LeadCompleto {
  return {
    id,
    organizacao_id,
    funil_id,
    etapa_id: `${funil_id}-novo`,
    recebido_em: "2026-12-01T12:00:00Z",
    etiquetas,
  } as LeadCompleto;
}

describe("pipeline multiempresa", () => {
  it("troca para o funil padrão da empresa e nunca mantém o funil anterior", () => {
    expect(escolherFunil(voatech, funis, "funil-lustro")).toBe("funil-voatech");
    expect(escolherFunil(lustro, funis, "funil-voatech")).toBe("funil-lustro");
    expect(escolherFunil(grupo, funis, null)).toBe(TODAS_AS_EMPRESAS);
  });

  it("consolida as colunas por chave e move dentro do funil do próprio lead", () => {
    const colunas = etapasVisiveis(etapas, new Set(funis.map((funil) => funil.id)), true);
    expect(colunas.map((coluna) => coluna.chave)).toEqual(["novo", "ganho"]);
    expect(mapaColunas(etapas, colunas)["funil-voatech-novo"]).toBe("funil-lustro-novo");
    const item = lead("1", "voatech", "funil-voatech");
    expect(destinoDoLead("funil-lustro-ganho", item, etapas, true)?.id).toBe("funil-voatech-ganho");
  });

  it("conta 38 leads VoaTech, 93 Lustro e 131 no Grupo GG sem período e com testes visíveis", () => {
    const etiquetaTeste = { id: "teste", nome: "Teste" } as Etiqueta;
    const leads = [
      ...Array.from({ length: 93 }, (_, i) => lead(`l-${i}`, "lustro", "funil-lustro")),
      ...Array.from({ length: 38 }, (_, i) => lead(`v-${i}`, "voatech", "funil-voatech", i < 16 ? ["teste"] : [])),
    ];
    const opcoes = { inicio: null, fim: null, ocultarTestes: false, etiquetas: [etiquetaTeste] };
    expect(filtrarLeadsBase(leads, { ...opcoes, empresaId: "voatech", funilIds: new Set(["funil-voatech"]) })).toHaveLength(38);
    expect(filtrarLeadsBase(leads, { ...opcoes, empresaId: "lustro", funilIds: new Set(["funil-lustro"]) })).toHaveLength(93);
    expect(filtrarLeadsBase(leads, { ...opcoes, funilIds: new Set(funis.map((funil) => funil.id)) })).toHaveLength(131);
    expect(filtrarLeadsBase(leads, { ...opcoes, ocultarTestes: true, funilIds: new Set(funis.map((funil) => funil.id)) })).toHaveLength(115);
  });
});
