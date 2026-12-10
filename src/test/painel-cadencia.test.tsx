import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PainelCadencia, horarioRetorno, textoConfirmacaoReuniao } from "@/components/crm/painel-cadencia";

const { rpc, single, order, eq, select, from, abrir, toastSuccess, toastError } = vi.hoisted(() => {
  const rpc = vi.fn();
  const single = vi.fn();
  const order = vi.fn();
  const eq = vi.fn(() => ({ single, order }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { rpc, single, order, eq, select, from, abrir: vi.fn(), toastSuccess: vi.fn(), toastError: vi.fn() };
});

vi.mock("@/lib/supabase/client", () => ({ supabaseBrowser: () => ({ rpc, from }) }));
vi.mock("sonner", () => ({ toast: { success: toastSuccess, error: toastError } }));
const { abrirResultado } = vi.hoisted(() => ({ abrirResultado: vi.fn() }));
vi.mock("@/lib/fluxo-ligacao", () => ({ abrirResultadoLigacao: abrirResultado, abrirSeletorRetorno: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => <a href="#roteiro" onClick={onClick}>{children}</a> }));

const lead = { id: "lead-teste", nome: "Teste", empresa: "Empresa teste", telefone: "5511999999999", instagram: null, funil_id: "funil", etapa_id: "novo" };
const etapas = [
  { id: "novo", chave: "novo", nome: "Novo", funil_id: "funil", ordem: 1 },
  { id: "contatado", chave: "contatado", nome: "Contatado", funil_id: "funil", ordem: 3 },
];
const primeiro = {
  tipo_acao: "cadencia", passo: 1, total_passos: 9, dia: 1, titulo: "1ª ação",
  objetivo: "Primeiro contato", acao: "Ligar", canal: "whatsapp", exige_ligacao: true,
  mensagem: "Olá, posso ajudar?", whatsapp: "5511999999999", cadencia_status: "ativa", tem_passo: true,
};
const segundo = { ...primeiro, passo: 2, titulo: "2ª ação", canal: "whatsapp_audio", proxima_acao_em: "2026-12-09T14:30:00Z" };
let passoAtual: Record<string, unknown>;

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "open", { writable: true, value: abrir });
  passoAtual = primeiro;
  single.mockResolvedValue({ data: lead, error: null });
  order.mockResolvedValue({ data: etapas, error: null });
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
    const fechar = vi.fn();
    render(<PainelCadencia leadId="lead-teste" aoFechar={fechar} aoAgendar={agendar} />);

    await screen.findByText("Dia 1 · Passo 1 de 9 · 1ª ação");
    fireEvent.click(screen.getByRole("button", { name: "Não atendeu" }));
    await screen.findByLabelText("Mensagem editável");
    expect(rpc).toHaveBeenCalledWith("cadencia_registrar_ligacao", expect.objectContaining({ p_atendeu: false }));

    fireEvent.click(screen.getByRole("button", { name: "Abrir WhatsApp com a mensagem" }));
    expect(abrir).toHaveBeenCalledWith("https://wa.me/5511999999999?text=Ol%C3%A1%2C%20posso%20ajudar%3F", "_blank", "noopener,noreferrer");

    fireEvent.click(screen.getByRole("button", { name: "Feito, agendar próximo" }));
    await screen.findByText("Dia 1 · Passo 2 de 9 · 2ª ação");
    expect(rpc).toHaveBeenCalledWith("cadencia_concluir_passo", { p_lead_id: "lead-teste" });
    expect(toastSuccess).toHaveBeenCalledWith(expect.stringMatching(/^Próximo: 2ª ação · /));

    fireEvent.click(screen.getByRole("button", { name: "Atendeu" }));
    await vi.waitFor(() => expect(abrirResultado).toHaveBeenCalledWith("lead-teste"));
    expect(rpc).toHaveBeenCalledWith("cadencia_registrar_ligacao", expect.objectContaining({ p_atendeu: true }));
    expect(fechar).toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });
});

describe("próximo passo e reunião", () => {
  it("agenda os atalhos de retorno no horário de Fortaleza", () => {
    const agora = new Date("2026-12-09T12:00:00Z");
    expect(horarioRetorno("2h", "", agora)).toBe("2026-12-09T14:00:00.000Z");
    expect(horarioRetorno("amanha", "", agora)).toBe("2026-12-10T12:00:00.000Z");
    expect(horarioRetorno("2dias", "", agora)).toBe("2026-12-11T12:00:00.000Z");
    expect(horarioRetorno("segunda", "", agora)).toBe("2026-12-14T12:00:00.000Z");
    expect(horarioRetorno("custom", "2026-12-15T14:30", agora)).toBe("2026-12-15T17:30:00.000Z");
  });

  it("monta a confirmação com hoje, amanhã ou a data da reunião", () => {
    const agora = new Date("2026-12-09T12:00:00Z");
    expect(textoConfirmacaoReuniao("Fabio Silva", "2026-12-09T17:00:00Z", agora)).toBe("Oi, Fabio! Passando para confirmar nossa reunião hoje às 14:00. Posso confirmar?");
    expect(textoConfirmacaoReuniao("Fabio Silva", "2026-12-10T17:00:00Z", agora)).toBe("Oi, Fabio! Passando para confirmar nossa reunião amanhã às 14:00. Posso confirmar?");
    expect(textoConfirmacaoReuniao("Fabio Silva", "2026-12-11T17:00:00Z", agora)).toBe("Oi, Fabio! Passando para confirmar nossa reunião 11/12 às 14:00. Posso confirmar?");
  });
});
