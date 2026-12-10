import { describe, expect, it } from "vitest";
import { buscarNoPlaybook, extrairTitulos, gerarSlug, preencherScript, textoDoScript, vizinhoParaTrocar, type DocPlaybook } from "@/lib/playbook";

const doc = (p: Partial<DocPlaybook>): DocPlaybook => ({
  id: "1", organizacao_id: "o", slug: "s", titulo: "T", descricao: null, categoria: "ligacao", ordem: 0,
  etapas_chaves: [], conteudo_md: "", ativo: true, atualizado_em: "2026-12-10T12:00:00Z", modo_ligacao: false, ...p,
});

describe("playbook", () => {
  it("gera slug sem acentos", () => expect(gerarSlug("Script de ligação (BANT)")).toBe("script-de-ligacao-bant"));

  it("títulos ## e ### com ids únicos", () => {
    const t = extrairTitulos("# A\n## Objeção\n### Preço\n## Objeção\n```\n## não\n```");
    expect(t.map((x) => x.id)).toEqual(["objecao", "preco", "objecao-2"]);
  });

  it("texto do script sem > e sem marcação, com quebras", () => {
    expect(textoDoScript("> Oi **[NOME]**, tudo bem?\n> Sou da _VoaTech_.")).toBe("Oi [NOME], tudo bem?\nSou da VoaTech.");
  });

  it("preenche nome e empresa do lead e mantém outros campos", () => {
    const lead = { nome: "Vannessa Lima", empresa: null, segmento: "Agência de viagens" };
    expect(preencherScript("Oi [NOME], @lead e [LEAD] da [EMPRESA] às [HORÁRIO 1]", lead)).toBe(
      "Oi Vannessa, Vannessa e Vannessa da sua agência às [HORÁRIO 1]",
    );
    expect(preencherScript("[EMPRESA]", { nome: "A", empresa: null, segmento: "Pousada" })).toBe("sua pousada");
    expect(preencherScript("[EMPRESA]", { nome: "A", empresa: "Viaje Já", segmento: null })).toBe("Viaje Já");
    expect(preencherScript("[EMPRESA]", { nome: "A", empresa: "", segmento: "Clínica" })).toBe("sua empresa");
  });

  it("busca sem acentos nem maiúsculas e devolve o trecho", () => {
    const r = buscarNoPlaybook([doc({ conteudo_md: "## Objeções\nQuando surgir uma objeção de preço" })], "OBJECAO");
    expect(r).toHaveLength(1);
    expect(r[0]?.termo).toBe("objeção");
  });

  it("troca a ordem só com o vizinho da mesma categoria e empresa", () => {
    const a = doc({ id: "a", ordem: 1 }), b = doc({ id: "b", ordem: 3 }), c = doc({ id: "c", ordem: 2, categoria: "reuniao" });
    expect(vizinhoParaTrocar([a, b, c], a, 1)?.id).toBe("b");
    expect(vizinhoParaTrocar([a, b, c], a, -1)).toBeUndefined();
  });
});
