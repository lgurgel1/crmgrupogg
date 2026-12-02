// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

// Banco descartável: nenhuma conexão nem escrita no Supabase real.
describe("Transação Respondi", () => {
  const db = new PGlite();
  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TABLE gg_organizacoes(id uuid PRIMARY KEY,slug text,ativo boolean,consolidadora boolean);
      CREATE TABLE funis_lustro(id uuid PRIMARY KEY,organizacao_id uuid,padrao boolean,ativo boolean,criado_em timestamptz DEFAULT now());
      CREATE TABLE etapas_lustro(id uuid PRIMARY KEY,funil_id uuid,ordem integer);
      CREATE TABLE webhook_eventos_lustro(id uuid PRIMARY KEY,processado boolean,lead_id uuid,erro text);
      CREATE TABLE leads_lustro(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organizacao_id uuid,funil_id uuid,etapa_id uuid,
        nome text,telefone text,email text,instagram text,empresa text,segmento text,faturamento_faixa text,ja_investe text,
        disposicao text,pontuacao integer,categoria text,qualificado boolean,origem text,origem_texto text,observacoes text,
        respostas jsonb,payload_bruto jsonb,utm_source text,utm_medium text,utm_campaign text,utm_content text,utm_term text,
        campaign_name text,adset_name text,ad_name text,criado_em timestamptz DEFAULT now());
      INSERT INTO gg_organizacoes VALUES ('00000000-0000-4000-8000-000000000001','lustro',true,false),
        ('00000000-0000-4000-8000-000000000002','voatech',true,false);
      INSERT INTO funis_lustro(id,organizacao_id,padrao,ativo) VALUES
        ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002',true,true),
        ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001',true,true);
      INSERT INTO etapas_lustro VALUES
        ('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000004',9),
        ('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000004',1);
    `);
    for (const file of readdirSync("supabase/migrations").sort()) {
      const sql = readFileSync(`supabase/migrations/${file}`, "utf8");
      if (sql.includes("gg_receber_respondi")) await db.exec(sql);
    }
  }, 30000);
  afterAll(async () => { await db.close(); });
  async function receber(telefone: string) {
    const result = await db.query<{lead_id: string; criado: boolean}>(
      "select * from gg_receber_respondi($1::jsonb)", [JSON.stringify({nome: "Fixture local",telefone})]);
    const row = result.rows[0];
    if (!row) throw new Error("Resultado ausente");
    return row;
  }
  it("não duplica telefone nos últimos 10 minutos, nem modifica o lead", async () => {
    const first = await receber("5511912345678");
    await db.query("update leads_lustro set criado_em=now()-interval '9 minutes',nome='Preservado',telefone='(11) 91234-5678' where id=$1", [first.lead_id]);
    const repeat = await receber("5511912345678");
    expect(first.criado).toBe(true);
    expect(repeat).toEqual({lead_id: first.lead_id,criado:false});
    const kept = await db.query<{nome:string}>("select nome from leads_lustro where id=$1", [first.lead_id]);
    expect(kept.rows[0]?.nome).toBe("Preservado");
  });
  it("permite novo lead com mesmo telefone depois de 10 minutos", async () => {
    const first = await receber("5511987654321");
    await db.query("update leads_lustro set criado_em=now()-interval '11 minutes' where id=$1", [first.lead_id]);
    const next = await receber("5511987654321");
    expect(next.criado).toBe(true);
    expect(next.lead_id).not.toBe(first.lead_id);
  });
  it("entra na Lustro e na etapa de menor ordem sem criar oportunidades paralelas", async () => {
    const result = await receber("5511998765432");
    const lead = await db.query<{organizacao_id:string;etapa_id:string;origem:string}>("select organizacao_id,etapa_id,origem from leads_lustro where id=$1", [result.lead_id]);
    expect(lead.rows[0]).toEqual({organizacao_id:"00000000-0000-4000-8000-000000000001",etapa_id:"00000000-0000-4000-8000-000000000006",origem:"Formulário Respondi"});
  });
  it("não permite chamada da rotina por visitantes ou usuários comuns", async () => {
    const result = await db.query<{anon:boolean;authenticated:boolean;service_role:boolean}>(`select
      has_function_privilege('anon','gg_receber_respondi(jsonb,uuid)','execute') as anon,
      has_function_privilege('authenticated','gg_receber_respondi(jsonb,uuid)','execute') as authenticated,
      has_function_privilege('service_role','gg_receber_respondi(jsonb,uuid)','execute') as service_role`);
    expect(result.rows[0]).toEqual({anon:false,authenticated:false,service_role:true});
  });
});