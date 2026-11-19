import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { comparaConstante } from "@/lib/webhook/token";
import { processarEvento } from "@/lib/webhook/processar";


/**
 * Transforma em lead um evento que ja esta capturado.
 *
 * Serve para quando o mapeamento muda, ou quando o disparo chegou antes de a
 * criacao de lead existir, sem precisar preencher o formulario de novo.
 *
 * Aceita duas autenticacoes: sessao do painel, que e o botao Reprocessar na
 * tela de Webhook, e o token do webhook, para uso por linha de comando. O
 * token ja permite inserir evento, entao nao ganha poder novo aqui.
 */


async function autorizado(request: Request) {
  const esperado = process.env.RESPONDI_WEBHOOK_TOKEN;
  const recebido =
    request.headers.get("x-webhook-token") ??
    new URL(request.url).searchParams.get("token");

  if (esperado && recebido && comparaConstante(recebido, esperado)) return true;

  // sessao do painel: o navegador manda o access token no Authorization
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!bearer) return false;
  const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser(bearer);

  return Boolean(user);
}

async function POST(request: Request) {
  if (!(await autorizado(request))) {
    return Response.json({ ok: false, erro: "não autorizado" }, { status: 401 });
  }

  let corpo: { evento_id?: string; todos?: boolean } = {};
  try {
    corpo = (await request.json()) as typeof corpo;
  } catch {
    // sem corpo, cai no modo todos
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
    return Response.json({ ok: false, erro: error.message }, { status: 500 });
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
      const mensagem = e instanceof Error ? e.message : String(e);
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
