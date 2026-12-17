import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Quadro } from "@/components/crm/quadro";
import type { Etapa, LeadCompleto } from "@/lib/crm/tipos";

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

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

const etapas = [
  { id: "e-novo", chave: "novo", nome: "Novo", funil_id: "f1", ordem: 1, tipo: "aberta", limite_atencao_horas: 1, limite_critico_horas: 4 },
  { id: "e-follow", chave: "tentando_contato", nome: "Em follow up", funil_id: "f1", ordem: 2, tipo: "aberta", limite_atencao_horas: 24, limite_critico_horas: 48 },
] as unknown as Etapa[];

const lead = {
  id: "lead-1", nome: "Lucas", funil_id: "f1", etapa_id: "e-novo", organizacao_id: "org",
  etapa_alterada_em: new Date().toISOString(), recebido_em: new Date().toISOString(),
  categoria: null, disposicao: "nao_informado", faturamento_faixa: null, faturamento_valor: null,
  valor_negociacao: null, proximo_contato_em: null, telefone: null, instagram: null, bant: {},
  cadencia_status: null, primeira_ligacao_em: null, proxima_acao_em: null,
  ligacoes_total: 0, ligacoes_atendidas: 0, etiquetas: [], ultima_interacao: null,
  acoes_cadencia: [], reuniao_atual: null,
} as unknown as LeadCompleto;

describe("menu Mover para do card", () => {
  it("envia a CHAVE da etapa para aoMoverPorChave (e não para o arrastar)", async () => {
    const aoMover = vi.fn();
    const aoMoverPorChave = vi.fn();
    const aoAbrir = vi.fn();
    render(
      <Quadro
        etapas={etapas} etapasTodas={etapas} leads={[lead]} colunaPorEtapa={{ "e-novo": "e-novo", "e-follow": "e-follow" }}
        empresas={[]} faixas={[]} regras={[]} selecionados={new Set()} aoAlternarSelecao={vi.fn()}
        aoMover={aoMover} aoMoverPorChave={aoMoverPorChave} aoCadencia={vi.fn()} aoAbrir={aoAbrir}
        aoSalvarValor={vi.fn()} aoAgendar={vi.fn()} aoAnotar={vi.fn()} aoApagar={vi.fn()}
      />,
    );
    const gatilho = screen.getByRole("button", { name: "Mover lead de etapa" });
    await act(async () => {
      fireEvent.pointerDown(gatilho, { button: 0, ctrlKey: false, pointerType: "mouse" });
    });
    const item = await screen.findByRole("menuitem", { name: "Em follow up" });
    await act(async () => {
      fireEvent.pointerDown(item, { button: 0, pointerType: "mouse" });
      fireEvent.pointerUp(item, { button: 0, pointerType: "mouse" });
      fireEvent.click(item);
    });
    expect(aoMoverPorChave).toHaveBeenCalledWith("lead-1", "tentando_contato");
    expect(aoMover).not.toHaveBeenCalled();
    expect(aoAbrir).not.toHaveBeenCalled();
  });
});
