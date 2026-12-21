import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const tabelas: Record<string, unknown[]> = {
  metas_lustro: [
    { id: "m1", area: "comercial", periodo: "2026-12-01", indicador: "vendas", alvo: 6, closer_id: null },
    { id: "m2", area: "comercial", periodo: "2026-12-01", indicador: "leads", alvo: 120, closer_id: null },
  ],
  investimento_midia_lustro: [{ id: "i", data: "2026-12-05", valor: 4800 }],
  scoring_faixas_lustro: [{ categoria: "A", cor: "#22C55E" }, { categoria: "B", cor: "#F59E0B" }],
};
vi.mock("@/components/operacao/base", async (orig) => {
  const real = await orig<typeof import("@/components/operacao/base")>();
  return { ...real, useTabela: (t: string) => ({ dados: tabelas[t] ?? [], erro: "", carregando: false, recarregar: () => undefined }) };
});
vi.mock("@/lib/empresa", () => ({ useEmpresas: () => ({ atual: { id: "v", consolidadora: false }, lista: [], operacionais: [] }) }));
vi.mock("@/lib/navegar", () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/lib/supabase/client", () => ({ supabaseBrowser: () => ({}) }));
vi.mock("@/lib/operacao", async (orig) => ({ ...(await orig<typeof import("@/lib/operacao")>()), hoje: () => "2026-12-21" }));
vi.mock("@/lib/crm/funil-comercial", async (orig) => {
  const real = await orig<typeof import("@/lib/crm/funil-comercial")>();
  const linhas = [
    ...Array.from({ length: 91 }, (_, i) => ({ lead_id: `l${i}`, cliente_id: null, categoria: i < 18 ? "A" : "B", nivel: 1, dia: "2026-12-10", valor: null })),
    ...Array.from({ length: 32 }, (_, i) => ({ lead_id: `l${i}`, cliente_id: null, categoria: "A", nivel: 3, dia: "2026-12-11", valor: null })),
    { lead_id: "l1", cliente_id: null, categoria: "A", nivel: 6, dia: "2026-12-21", valor: 3000 },
  ];
  return { ...real, carregarFunil: async () => linhas };
});

import { MetasComerciais } from "@/components/operacao/metas-comerciais";

describe("tela de metas comerciais", () => {
  it("mostra metas, funil, semanas e categorias", async () => {
    render(<MetasComerciais />);
    expect(await screen.findByText("Total do mês")).toBeInTheDocument();
    expect(screen.getByText("Funil do mês")).toBeInTheDocument();
    expect(screen.getByText("Semana 5")).toBeInTheDocument();
    expect(screen.getByText("Leads por categoria")).toBeInTheDocument();
    expect(screen.getAllByText(/meta 120/).length).toBeGreaterThan(0);
    expect(screen.getByText("Categoria A")).toBeInTheDocument();
    expect(screen.getAllByText("R$ 4.800,00").length).toBeGreaterThan(0);
  });
});

describe("definir metas", () => {
  it("o botão fica habilitado e abre o formulário", async () => {
    const { fireEvent } = await import("@testing-library/react");
    render(<MetasComerciais />);
    const botao = await screen.findByRole("button", { name: /Definir metas/ });
    expect(botao).not.toBeDisabled();
    fireEvent.click(botao);
    expect(await screen.findByRole("button", { name: "Salvar metas" })).toBeInTheDocument();
    expect(screen.getByLabelText("Meta de Vendas")).toHaveValue(6);
  });
});
