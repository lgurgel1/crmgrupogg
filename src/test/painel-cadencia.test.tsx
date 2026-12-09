import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PainelCadencia } from "@/components/crm/painel-cadencia";

const { rpc, single, eq, select, from, abrir, toastSuccess, toastError } = vi.hoisted(() => {
  const rpc = vi.fn();
  const single = vi.fn();
  const eq = vi.fn(() => ({ single }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { rpc, single, eq, select, from, abrir: vi.fn(), toastSuccess: vi.fn(), toastError: vi.fn() };
});

vi.mock("@/lib/supabase/client", () => ({
  supabaseBrowser: () => ({ rpc, from }),
}));
vi.mock("sonner", () => ({
  toast: { success: toastSuccess, error: toastError },
}));

const lead = { id: "lead-teste", nome: "Teste", empresa: "Empresa teste", telefone: "5511999999999" };
const primeiro = {
  passo: 1,
  total_passos: 9,
  dia: 1,
  titulo: "1ª ação",
  objetivo: "Primeiro contato",
  acao: "Ligar",
  canal: "whatsapp",
  exige_ligacao: true,
  mensagem: "Olá, posso ajudar?",
  whatsapp: "5511999999999",
  cadencia_status: "ativa",
  tem_passo: true,
};
const segundo = {
  ...primeiro,
  passo: 2,
  titulo: "2ª ação",
  canal: "whatsapp_audio",
  proxima_acao_em: "2026-12-09T14:30:00Z",
};
let passoAtual: Record<string, unknown>;

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "open", { writable: true, value: abrir });
  passoAtual = primeiro;
  single.mockResolvedValue({ data: lead, error: null });
  rpc.mockImplementation(async (nome: string) => {
    if (nome === "cadencia_passo_atual") return { data: passoAtual, error: null };
    if (nome === "cadencia_registrar_ligacao") return { data: passoAtual, error: null };
    if (nome === "cadencia_concluir_passo") {
      passoAtual = segundo;
      return { data: segundo, error: null };
    }
    return { data: null, error: null };
  });
});

describe("painel Executar passo", () => {
  it("faz Não atendeu → WhatsApp → Feito → passo 2 → Atendeu", async () => {
    const agendar = vi.fn();
    render(<PainelCadencia leadId="lead-teste" aoFechar={vi.fn()} aoAgendar={agendar} />);

    await screen.findByText("Dia 1 · Passo 1 de 9 · 1ª ação");
    fireEvent.click(screen.getByRole("button", { name: "Não atendeu" }));
    await screen.findByLabelText("Mensagem editável");
    expect(rpc).toHaveBeenCalledWith("cadencia_registrar_ligacao", expect.objectContaining({ p_atendeu: false }));

    fireEvent.click(screen.getByRole("button", { name: "Abrir WhatsApp com a mensagem" }));
    expect(abrir).toHaveBeenCalledWith(
      "https://wa.me/5511999999999?text=Ol%C3%A1%2C%20posso%20ajudar%3F",
      "_blank",
      "noopener,noreferrer",
    );

    fireEvent.click(screen.getByRole("button", { name: "Feito, agendar próximo" }));
    await screen.findByText("Dia 1 · Passo 2 de 9 · 2ª ação");
    expect(rpc).toHaveBeenCalledWith("cadencia_concluir_passo", { p_lead_id: "lead-teste" });
    expect(toastSuccess).toHaveBeenCalledWith("Próximo passo: 2ª ação em 09/12/2026, 11:30");

    passoAtual = { ...segundo, tem_passo: false, cadencia_status: "encerrada" };
    fireEvent.click(screen.getByRole("button", { name: "Atendeu" }));
    await screen.findByText("Lead em Contatado");
    expect(rpc).toHaveBeenCalledWith("cadencia_registrar_ligacao", expect.objectContaining({ p_atendeu: true }));
    fireEvent.click(screen.getByRole("button", { name: "Agendar reunião" }));
    expect(agendar).toHaveBeenCalledWith("lead-teste");
    expect(toastError).not.toHaveBeenCalled();
  });
});
