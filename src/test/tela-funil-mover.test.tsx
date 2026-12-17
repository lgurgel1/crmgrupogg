import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BaseFunil, LeadCompleto } from "@/lib/crm/tipos";
import type { Empresa } from "@/lib/empresa";

// jsdom não tem PointerEvent; o Radix precisa de button/pointerType.
if (typeof window !== "undefined" && !("PointerEvent" in window)) {
  class PointerEventFake extends MouseEvent {
    pointerType: string;
    constructor(type: string, params: PointerEventInit = {}) {
      super(type, params);
      this.pointerType = params.pointerType ?? "mouse";
    }
  }
  Object.defineProperty(window, "PointerEvent", { value: PointerEventFake, writable: true });
  Object.defineProperty(globalThis, "PointerEvent", { value: PointerEventFake, writable: true });
}
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

const lead = {
  id: "lead-1", nome: "Lucas", funil_id: "f1", etapa_id: "e-novo", organizacao_id: "org",
  etapa_alterada_em: new Date().toISOString(), recebido_em: new Date().toISOString(), criado_em: new Date().toISOString(),
  categoria: null, disposicao: "nao_informado", faturamento_faixa: null, faturamento_valor: null,
  valor_negociacao: null, proximo_contato_em: null, telefone: null, instagram: null, bant: {}, closer_id: null,
  cadencia_status: null, primeira_ligacao_em: null, proxima_acao_em: null, empresa: null, segmento: null,
  ligacoes_total: 0, ligacoes_atendidas: 0, etiquetas: [], ultima_interacao: null,
  acoes_cadencia: [], reuniao_atual: null,
} as unknown as LeadCompleto;

const { rpc, carregarLeads, recarregarLead } = vi.hoisted(() => ({
  rpc: vi.fn(async () => ({ data: { mudou: true }, error: null })),
  carregarLeads: vi.fn(),
  recarregarLead: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  supabaseBrowser: () => ({
    rpc,
    channel: () => { const c = { on: () => c, subscribe: () => c }; return c; },
    removeChannel: async () => {},
    from: () => ({ update: () => ({ eq: async () => ({ error: null }) }), delete: () => ({ eq: async () => ({ error: null }) }) }),
  }),
}));
vi.mock("@/lib/crm/dados", () => ({ carregarLeads, recarregarLead }));
vi.mock("@/lib/navegar", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/usar-periodo", () => ({ usePeriodo: () => ({ periodo: { inicio: null, fim: null } }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { TelaFunil } from "@/components/crm/tela-funil";

const base = {
  funis: [{ id: "f1", nome: "Pipeline", padrao: true, ativo: true, organizacao_id: "org", criado_em: "" }],
  etapas: [
    { id: "e-novo", chave: "novo", nome: "Novo", funil_id: "f1", ordem: 1, tipo: "aberta", limite_atencao_horas: 1, limite_critico_horas: 4 },
    { id: "e-follow", chave: "tentando_contato", nome: "Em follow up", funil_id: "f1", ordem: 2, tipo: "aberta", limite_atencao_horas: 24, limite_critico_horas: 48 },
  ],
  closers: [], faixas: [], etiquetas: [], regras: [],
} as unknown as BaseFunil;
const empresa = { id: "org", slug: "voatech", nome: "VoaTech", cor: "#F97316", consolidadora: false, ativo: true } as unknown as Empresa;

beforeEach(() => {
  vi.clearAllMocks();
  carregarLeads.mockResolvedValue([lead]);
  recarregarLead.mockResolvedValue({ ...lead, etapa_id: "e-follow" });
});

describe("TelaFunil: Mover para pelo card", () => {
  it("chama mover_lead_etapa com a chave escolhida", async () => {
    render(<TelaFunil base={base} empresa={empresa} empresas={[empresa]} />);
    const gatilho = await screen.findByRole("button", { name: "Mover lead de etapa" });
    await act(async () => { fireEvent.pointerDown(gatilho, { button: 0, ctrlKey: false, pointerType: "mouse" }); });
    const item = await screen.findByRole("menuitem", { name: "Em follow up" });
    await act(async () => {
      fireEvent.pointerDown(item, { button: 0, pointerType: "mouse" });
      fireEvent.pointerUp(item, { button: 0, pointerType: "mouse" });
      fireEvent.click(item);
    });
    expect(rpc).toHaveBeenCalledWith("mover_lead_etapa", expect.objectContaining({ p_lead_id: "lead-1", p_etapa_chave: "tentando_contato" }));
  });

  it("apaga o lead pelo menu do card depois de confirmar", async () => {
    render(<TelaFunil base={base} empresa={empresa} empresas={[empresa]} />);
    const gatilho = await screen.findByRole("button", { name: "Mover lead de etapa" });
    await act(async () => { fireEvent.pointerDown(gatilho, { button: 0, ctrlKey: false, pointerType: "mouse" }); });
    const item = await screen.findByRole("menuitem", { name: "Apagar lead" });
    await act(async () => {
      fireEvent.pointerDown(item, { button: 0, pointerType: "mouse" });
      fireEvent.pointerUp(item, { button: 0, pointerType: "mouse" });
      fireEvent.click(item);
    });
    await screen.findByText("Apagar Lucas?");
    expect(rpc).not.toHaveBeenCalledWith("excluir_leads_lustro", expect.anything());
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Apagar de vez" })); });
    expect(rpc).toHaveBeenCalledWith("excluir_leads_lustro", { p_lead_ids: ["lead-1"] });
    expect(screen.queryByText("Lucas")).not.toBeInTheDocument();
  });
});
