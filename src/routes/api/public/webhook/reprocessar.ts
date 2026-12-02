import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { processarEvento } from "@/lib/webhook/processar";


/**
 * Transforma em lead um evento que ja esta capturado.
 *
 * Serve para quando o mapeamento muda, ou quando o disparo chegou antes de a
 * criacao de lead existir, sem precisar preencher o formulario de novo.
 *
 * Reprocessamento exige sessão de administrador do grupo. O token de recepção
 * permite apenas entregar formulários, nunca ler eventos ou dados existentes.
 */


export async function autorizado(request: Request) {
  // sessao do painel: o navegador manda o access token no Authorization
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!bearer) return false;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return false;
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${bearer}` } },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser(bearer);

  if (!user) return false;
  const { data, error } = await supabase.rpc("gg_eh_admin", { _user: user.id });
  return !error && data === true;
}

async function POST(request: Request) {
  if (!(await autorizado(request))) {
    return Response.json({ ok: false, erro: "não autorizado" }, { status: 401 });
  }

  let corpo: { evento_id?: string; todos?: boolean };
  try {
    corpo = z.object({ evento_id: z.string().uuid().optional(), todos: z.boolean().optional() })
      .refine((v) => Boolean(v.evento_id) || v.todos === true)
      .parse(await request.json());
  } catch {
    return Response.json({ ok: false, erro: "Informe o evento ou todos=true." }, { status: 400 });
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const supabase = supabaseAdmin;

  let consulta = supabase
    .from("webhook_eventos_lustro")
    .select("id, payload, erro")
    .eq("processado", false)
    .order("criado_em", { ascending: true });

  if (corpo.evento_id) {
    consulta = supabase
      .from("webhook_eventos_lustro")
      .select("id, payload, erro")
      .eq("id", corpo.evento_id);
  }

  const { data: eventos, error } = await consulta;

  if (error) {
    return Response.json({ ok: false, erro: "Falha ao consultar eventos." }, { status: 500 });
  }
  if (!eventos || eventos.length === 0) {
    return Response.json(
      { ok: true, processados: 0, resultados: [], aviso: "Nada para reprocessar." },
      { status: 200 },
    );
  }

  const resultados: unknown[] = [];

  for (const evento of eventos) {
    const payload = evento.payload as { corpo?: unknown } | null;
    const conteudo = payload?.corpo;

    if (!conteudo || typeof conteudo !== "object") {
      resultados.push({
        evento_id: evento.id,
        ok: false,
        erro: "Evento sem corpo utilizável.",
      });
      continue;
    }

    try {
      const lead = await processarEvento(supabase, evento.id, conteudo);
      resultados.push({
        evento_id: evento.id,
        ok: true,
        lead_id: lead.lead_id,
        criado: lead.criado,
        nome: lead.nome,
        pontuacao: lead.pontuacao,
        categoria: lead.categoria,
        qualificado: lead.qualificado,
      });
    } catch (e) {
      const mensagem = "Falha ao processar. Confira as respostas do evento.";
      await supabase
        .from("webhook_eventos_lustro")
        .update({ erro: `Reprocessamento falhou. ${mensagem}` })
        .eq("id", evento.id);
      resultados.push({ evento_id: evento.id, ok: false, erro: mensagem });
    }
  }

  return Response.json(
    { ok: true, processados: resultados.length, resultados },
    { status: 200 },
  );
}

export const Route = createFileRoute("/api/public/webhook/reprocessar")({
  server: { handlers: { POST: ({ request }) => POST(request) } },
});
