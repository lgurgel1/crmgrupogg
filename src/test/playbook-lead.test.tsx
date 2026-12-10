import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Markdown } from "@/components/playbook/markdown";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("script copiado no contexto do lead", () => {
  it("preenche o primeiro nome e a empresa ao copiar", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText: escrever } });
    render(<Markdown md={"> Oi [NOME], tudo certo na [EMPRESA] às [HORÁRIO 1]?"} cor="#F97316" lead={{ nome: "Fabio Souza", empresa: null, segmento: "Hotel" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar script" }));
    await waitFor(() => expect(escrever).toHaveBeenCalledWith("Oi Fabio, tudo certo na sua pousada às [HORÁRIO 1]?"));
  });
});
