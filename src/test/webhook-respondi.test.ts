// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { extrairLead } from "@/lib/webhook/extrair";
import { criarRecebedor, limparPayload } from "@/lib/webhook/receber";
import { processarEvento } from "@/lib/webhook/processar";

describe("Respondi: extração", () => {
  it("lê perguntas aninhadas e preserva serviço, veículo e outras respostas", () => {
    const lead = extrairLead({ data: { respondent: { raw_answers: [
      { question: { question_title: "Qual seu nome?" }, answer: "Teste unitário" },
      { question: { question_title: "WhatsApp" }, answer: { country: "+55", phone: "(11) 91234-5678" } },
      { question: { question_title: "Qual serviço?" }, answer: "Polimento" },
      { question: { question_title: "Qual veículo?" }, answer: "Sedan" },
      { question: { question_title: "Melhor horário" }, answer: ["Manhã", "Tarde"] },
    ] } } });
    expect(lead.nome).toBe("Teste unitário");
    expect(lead.telefone).toBe("5511912345678");
    expect(lead.servico).toBe("Polimento");
    expect(lead.veiculo).toBe("Sedan");
    expect(lead.observacoes).toContain("Melhor horário: Manhã, Tarde");
    expect(lead.origem).toBe("Formulário Respondi");
  });
  it("preserva o DDI de telefones internacionais", () => {
    const lead = extrairLead({ answers: { Nome: "Internacional", Telefone: "+1 202 555 0123" } });
    expect(lead.telefone).toBe("12025550123");
  });
  it("aceita answers na raiz e prefixa 55 em telefone nacional com DDD 55", () => {
    const lead = extrairLead({ answers: { Nome: "Teste", Celular: "55 91234-5678", "Serviço": "Lavagem" } });
    expect(lead.telefone).toBe("5555912345678");
    expect(lead.observacoes).toBe("Serviço: Lavagem");
  });
  it("aceita listas de respostas com title e value em objetos aninhados", () => {
    expect(extrairLead({ data: { answers: [{ title: "Nome", value: "Teste" }, { title: "Telefone", value: "11912345678" }] } }).telefone).toBe("5511912345678");
  });
});

describe("Respondi: processamento", () => {
  it("envia telefone internacional e payload_bruto completo ao banco", async () => {
    const rpc = vi.fn()
      .mockResolvedValueOnce({ data: [{ pontos: 0, categoria: "D", qualificado: false }], error: null })
      .mockResolvedValueOnce({ data: [{ lead_id: "lead-internacional", criado: true }], error: null });
    const corpo = {
      form: { form_name: "Formulário internacional" },
      respondent: { answers: { Nome: "Pessoa", Telefone: "+1 202 555 0123" } },
    };
    await processarEvento({ rpc } as never, null, corpo);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[1]?.[0]).toBe("gg_receber_respondi");
    const args = rpc.mock.calls[1]?.[1] as { p_lead: { telefone: string; payload_bruto: unknown } };
    expect(args.p_lead.telefone).toBe("12025550123");
    expect(args.p_lead.payload_bruto).toEqual(corpo);
  });
});

describe("Respondi: acesso e resposta HTTP", () => {
  // Valores de fixture não são credenciais reais; não há acesso ao ambiente.
  const request = (token?: string, body = '{"nome":"Teste"}') => new Request(
    `https://example.test/api/public/webhook/respondi${token ? `?token=${token}` : ""}`,
    { method: "POST", body, headers: { "content-type": "application/json" } },
  );
  it.each([undefined, "fixture-incorreta"])("recusa token ausente ou inválido sem gravar", async (token) => {
    const salvar = vi.fn();
    const receber = criarRecebedor({ token: () => "fixture-correta", salvar });
    expect((await receber(request(token))).status).toBe(401);
    expect(salvar).not.toHaveBeenCalled();
  });
  it("retorna 200 e preserva o payload completo para o processamento", async () => {
    const salvar = vi.fn().mockResolvedValue(undefined);
    const corpo = JSON.stringify({ form: { form_name: "Formulário principal" }, nome: "Teste" });
    const response = await criarRecebedor({ token: () => "fixture-correta", salvar })(request("fixture-correta", corpo));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(salvar).toHaveBeenCalledWith({ form: { form_name: "Formulário principal" }, nome: "Teste" });
  });
  it("retorna 500 quando a gravação falha e não registra o corpo", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await criarRecebedor({ token: () => "fixture-correta", salvar: vi.fn().mockRejectedValue(new Error("privado")) })(request("fixture-correta"));
      expect(response.status).toBe(500);
      expect(log).toHaveBeenCalledWith("[webhook respondi] Falha ao processar entrega autenticada.");
    } finally { log.mockRestore(); }
  });
  it("recusa JSON inválido antes de gravar", async () => {
    const salvar = vi.fn();
    expect((await criarRecebedor({ token: () => "fixture-correta", salvar })(request("fixture-correta", "{"))).status).toBe(400);
    expect(salvar).not.toHaveBeenCalled();
  });
  it("limita o corpo a 200000 bytes", async () => {
    const salvar = vi.fn();
    expect((await criarRecebedor({ token: () => "fixture-correta", salvar })(request("fixture-correta", "x".repeat(200001)))).status).toBe(413);
    expect(salvar).not.toHaveBeenCalled();
  });
  it("não armazena credenciais em objetos aninhados", () => {
    expect(limparPayload({ token: "fixture", respondent: { authorization: "fixture", answers: { Nome: "Teste" } } })).toEqual({ respondent: { answers: { Nome: "Teste" } } });
  });
});