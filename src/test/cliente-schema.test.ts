import { describe, expect, it } from "vitest";
import { clienteSchema } from "@/lib/cliente-schema";

const cliente = { organizacao_id: "00000000-0000-4000-8000-000000000002", lead_id: "", nome: "Sócio local", empresa: "Empresa de teste local", telefone: "11912345678", email: "", cnpj: "", instagram: "", cidade: "", plano: "", responsavel: "", briefing: "", faturamento_mensal: 30000, valor_mensal: 2000, valor_pago: 4000, data_pagamento: "2026-12-06", inicio_contrato: "2026-12-06", duracao_contrato_meses: 6 };
describe("Cadastro de cliente", () => {
  it("preserva empresa, sócio, faturamento, telefone, pagamento e duração", () => {
    const salvo = clienteSchema.parse(cliente);
    expect(salvo).toMatchObject({nome:"Sócio local",empresa:"Empresa de teste local",telefone:"11912345678",faturamento_mensal:30000,valor_pago:4000,duracao_contrato_meses:6});
  });
  it("exige data para um pagamento recebido", () => {
    expect(clienteSchema.safeParse({...cliente,data_pagamento:""}).success).toBe(false);
  });
  it("rejeita duração fracionada e pagamento negativo", () => {
    expect(clienteSchema.safeParse({...cliente,duracao_contrato_meses:1.5}).success).toBe(false);
    expect(clienteSchema.safeParse({...cliente,valor_pago:-1}).success).toBe(false);
  });
});