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
  empresa: texto,
  telefone: texto.refine(v => v === "" || (v.replace(/\D/g, "").length >= 10 && v.replace(/\D/g, "").length <= 13), "Informe um telefone válido, com DDD"),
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

/** Fim do contrato igual ao banco: início + N meses (dia ajustado ao fim do mês) menos 1 dia. */
export function fimDoContrato(inicio: string, meses: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !Number.isInteger(meses) || meses < 1) return null;
  const [a, m, d] = inicio.split("-").map(Number);
  const alvoMes = m - 1 + meses;
  const ano = a + Math.floor(alvoMes / 12), mes = alvoMes % 12;
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const data = new Date(Date.UTC(ano, mes, Math.min(d, ultimo)));
  data.setUTCDate(data.getUTCDate() - 1);
  return data.toISOString().slice(0, 10);
}
