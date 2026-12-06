import { z } from "zod";

const texto = z.string().trim().max(500);
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}, "Data inválida");
export const clienteSchema = z.object({
  organizacao_id: z.string().uuid(),
  lead_id: z.union([z.string().uuid(), z.literal("")]),
  nome: texto.min(1, "Informe o nome do sócio"),
  empresa: texto.min(1, "Informe a empresa"),
  telefone: texto.refine(v => v.replace(/\D/g, "").length >= 10 && v.replace(/\D/g, "").length <= 13, "Informe um telefone válido"),
  email: z.union([z.string().email().max(255), z.literal("")]),
  cnpj: texto, instagram: texto, cidade: texto, plano: texto, responsavel: texto,
  briefing: z.string().trim().max(10000),
  faturamento_mensal: z.number().finite().nonnegative().nullable(),
  valor_mensal: z.number().finite().nonnegative().nullable(),
  valor_pago: z.number().finite().nonnegative(),
  data_pagamento: z.union([data, z.literal("")]),
  inicio_contrato: data,
  duracao_contrato_meses: z.number().int().min(1).max(120),
}).refine(v => v.valor_pago === 0 || v.data_pagamento !== "", {
  message: "Informe a data do pagamento", path: ["data_pagamento"],
});
export type NovoCliente = z.infer<typeof clienteSchema>;