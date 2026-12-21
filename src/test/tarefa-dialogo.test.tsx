import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const update = vi.fn(() => ({ eq: () => Promise.resolve({ error: null }) }));
vi.mock("@/lib/supabase/client", () => ({ supabaseBrowser: () => ({ from: () => ({ update, insert: vi.fn(() => Promise.resolve({ error: null })), delete: () => ({ eq: () => Promise.resolve({ error: null }) }) }) }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { TarefaDialogo } from "@/components/operacao/tarefa-dialogo";

const tarefa = { id: "t1", titulo: "FAZER CRM", descricao: null, cliente_id: "c1", prazo: "2026-12-23", prioridade: "media", responsavel: "WESDRAS", status: "a_fazer", organizacao_id: "v", criado_em: "", atualizado_em: "", concluida_em: null };

describe("editar tarefa", () => {
  it("abre com os dados do card e salva as alterações", async () => {
    const aoSalvar = vi.fn();
    render(<TarefaDialogo aberto tarefa={tarefa as never} clientes={[{ id: "c1", nome: "Wesdras", organizacao_id: "v" }]} empresas={[]} consolidada aoFechar={() => {}} aoSalvar={aoSalvar} />);
    const titulo = screen.getByDisplayValue("FAZER CRM");
    fireEvent.change(titulo, { target: { value: "Fazer CRM do Wesdras" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await vi.waitFor(() => expect(aoSalvar).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ titulo: "Fazer CRM do Wesdras", cliente_id: "c1", prazo: "2026-12-23" }));
    expect(screen.getByRole("button", { name: /Apagar tarefa/ })).toBeInTheDocument();
  });
});
