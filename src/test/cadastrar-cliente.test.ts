// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

describe("Cadastro transacional de cliente (banco descartável)", () => {
  const db = new PGlite();
  const org = "00000000-0000-4000-8000-000000000002";
  const lead = "00000000-0000-4000-8000-000000000003";
  beforeAll(async () => {
    await db.exec(`CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-4000-8000-000000000001'::uuid $$;
      CREATE FUNCTION gg_tem_acesso(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT $1='${org}'::uuid $$;
      CREATE TABLE gg_organizacoes(id uuid,ativo boolean,consolidadora boolean);
      INSERT INTO gg_organizacoes VALUES ('${org}',true,false);
      CREATE TABLE leads_lustro(id uuid PRIMARY KEY,organizacao_id uuid,funil_id uuid,etapa_id uuid);
      INSERT INTO leads_lustro VALUES ('${lead}','${org}','00000000-0000-4000-8000-000000000004',NULL);
      CREATE TABLE etapas_lustro(id uuid,funil_id uuid,tipo text,ordem integer);
      INSERT INTO etapas_lustro VALUES ('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000004','ganho',10);
      CREATE TABLE clientes_lustro(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organizacao_id uuid,lead_id uuid,nome text,empresa text,telefone text,email text,cnpj text,instagram text,cidade text,faturamento_mensal numeric,plano text,valor_mensal numeric,valor_pago numeric,data_pagamento date,inicio_contrato date,fim_contrato date,duracao_contrato_meses integer,status text,responsavel text,briefing text);
    `);
    const file = readdirSync("supabase/migrations").sort().find(f => readFileSync(`supabase/migrations/${f}`, "utf8").includes("FUNCTION public.gg_cadastrar_cliente"));
    if (!file) throw new Error("Migração ausente");
    const definition = readFileSync(`supabase/migrations/${file}`, "utf8").match(/CREATE OR REPLACE FUNCTION public\.gg_cadastrar_cliente\([\s\S]*?\$\$;/i)?.[0];
    if (!definition) throw new Error("Rotina ausente");
    await db.exec(definition);
  }, 30000);
  afterAll(async () => { await db.close(); });
  const dados = {organizacao_id:org,lead_id:lead,nome:"Sócio local",empresa:"Empresa local",telefone:"11912345678",faturamento_mensal:30000,valor_pago:4000,data_pagamento:"2026-12-06",inicio_contrato:"2026-12-06",duracao_contrato_meses:6};
  it("salva contato, faturamento, pagamento e seis meses, convertendo o lead em Ganho", async () => {
    await db.query("select gg_cadastrar_cliente($1::jsonb)", [JSON.stringify(dados)]);
    const result = await db.query<{nome:string;empresa:string;telefone:string;faturamento_mensal:string;valor_pago:string;duracao_contrato_meses:number;fim:string}>("select nome,empresa,telefone,faturamento_mensal,valor_pago,duracao_contrato_meses,fim_contrato::text as fim from clientes_lustro");
    expect(result.rows[0]).toEqual({nome:"Sócio local",empresa:"Empresa local",telefone:"11912345678",faturamento_mensal:"30000",valor_pago:"4000",duracao_contrato_meses:6,fim:"2027-06-05"});
    const stage = await db.query<{etapa_id:string}>("select etapa_id from leads_lustro where id=$1", [lead]);
    expect(stage.rows[0]?.etapa_id).toBe("00000000-0000-4000-8000-000000000005");
  });
  it("não duplica um cliente já vinculado ao lead", async () => {
    await expect(db.query("select gg_cadastrar_cliente($1::jsonb)", [JSON.stringify(dados)])).rejects.toThrow("Este lead já possui cliente");
    expect((await db.query<{n:number}>("select count(*)::integer as n from clientes_lustro")).rows[0]?.n).toBe(1);
  });
  it("rejeita cadastrar em empresa sem acesso", async () => {
    await expect(db.query("select gg_cadastrar_cliente($1::jsonb)", [JSON.stringify({...dados,organizacao_id:"00000000-0000-4000-8000-000000000009"})])).rejects.toThrow("Empresa não permitida");
  });
});