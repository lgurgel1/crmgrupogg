import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DialogoRetorno } from "@/components/cadencia/retorno";

const { rpc, toastSuccess, toastError } = vi.hoisted(() => ({ rpc: vi.fn(), toastSuccess: vi.fn(), toastError: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ supabaseBrowser: () => ({ rpc }) }));
vi.mock("sonner", () => ({ toast: { success: toastSuccess, error: toastError } }));

beforeEach(() => { vi.clearAllMocks(); });

describe("seletor de retorno", () => {
  it("envia data e hora como texto de Recife, sem converter para UTC", async () => {
    rpc.mockResolvedValue({ data: {}, error: null });
    const fechar = vi.fn();
    render(<DialogoRetorno leadId="l1" inicial={{ data: "2099-12-11", hora: "15:30", nota: "depois do almoço" }} aoFechar={fechar} />);
    expect(screen.getByText("Retorno: sexta, 11/12 às 15:30")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Horário do retorno"), { target: { value: "16:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Agendar retorno" }));
    await vi.waitFor(() => expect(fechar).toHaveBeenCalled());
    expect(rpc).toHaveBeenCalledWith("cadencia_agendar_retorno_local", { p_lead_id: "l1", p_data: "2099-12-11", p_hora: "16:00", p_nota: "depois do almoço" });
    expect(toastSuccess).toHaveBeenCalledWith("Retorno agendado para sex, 11/12 às 16:00");
  });

  it("mostra o erro do banco quando o horário já passou e não fecha", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "Esse horário já passou. Escolha um horário futuro." } });
    const fechar = vi.fn();
    render(<DialogoRetorno leadId="l1" inicial={{ data: "2020-01-01", hora: "09:00" }} aoFechar={fechar} />);
    fireEvent.click(screen.getByRole("button", { name: "Agendar retorno" }));
    await vi.waitFor(() => expect(toastError).toHaveBeenCalledWith("Esse horário já passou. Escolha um horário futuro."));
    expect(fechar).not.toHaveBeenCalled();
  });
});
