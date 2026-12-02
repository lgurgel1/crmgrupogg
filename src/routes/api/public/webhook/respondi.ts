import { createFileRoute } from "@tanstack/react-router";
import { comparaConstante } from "@/lib/webhook/token";
import { processarEvento } from "@/lib/webhook/processar";
import type { Json, JsonNaoNulo } from "@/types/database";


/**
 * Entrada de leads do Respondi.
 *
 * Nesta etapa a rota so captura. Ela grava o corpo inteiro, mais os headers,
 * em webhook_eventos_lustro e para por ai. Nao cria lead, nao mapeia campo e
 * nao pontua. O formato exato que o Respondi manda ainda nao e conhecido, e e
 * esta rota, junto com a tela de Webhook em /configuracoes, que vai mostrar.
 *
 * Tentativa recusada tambem e gravada. Sem isso, um disparo com token errado
 * some sem deixar rastro e nao da para saber o que a plataforma mandou.
 *
 * Regra de ouro: a unica resposta que nao e 200 e a de token invalido.
 * Plataforma que recebe erro desativa o webhook sozinha, entao falha de
 * processamento vai para a coluna erro, nunca para o status da resposta.
 */

/** Cabecalhos que nao fazem sentido guardar em claro no banco. */
const OCULTAR = new Set([
  "x-webhook-token",
  "authorization",
  "cookie",
  "proxy-authorization",
]);

/** Teto do corpo guardado, para uma tentativa recusada nao encher a tabela. */
const TETO_RECUSADO = 20_000;
const TETO_ACEITO = 200_000;


/** Junta entradas repetidas do formulario numa lista, em vez de perder valor. */
function objetoDeEntradas(entradas: Iterable<[string, FormDataEntryValue]>) {
  const saida: Record<string, Json> = {};

  for (const [chave, valor] of entradas) {
    const texto =
      typeof valor === "string"
        ? valor
        : `<arquivo ${valor.name || "sem nome"}, ${valor.size} bytes>`;

    const atual = saida[chave];
    if (atual === undefined) saida[chave] = texto;
    else if (Array.isArray(atual)) atual.push(texto);
    else saida[chave] = [atual, texto];
  }

  return saida;
}

type Corpo = { corpo: Json; corpo_bruto?: string; aviso?: string };

async function lerCorpo(request: Request, teto: number): Promise<Corpo> {
  const tipo = (request.headers.get("content-type") ?? "").toLowerCase();

  if (tipo.includes("multipart/form-data")) {
    const formulario = await request.formData();
    return { corpo: objetoDeEntradas(formulario.entries()) };
  }

  const bruto = await request.text();

  if (!bruto.trim()) {
    return { corpo: {}, aviso: "Corpo vazio." };
  }

  if (tipo.includes("application/x-www-form-urlencoded")) {
    return { corpo: objetoDeEntradas(new URLSearchParams(bruto).entries()) };
  }

  try {
    return { corpo: JSON.parse(bruto) as Json };
  } catch {
    // guarda o texto cru assim mesmo, que e justamente o que precisa ser visto
    return {
      corpo: null,
      corpo_bruto: bruto.slice(0, teto),
      aviso: `Corpo nao e JSON valido. Content-Type recebido: ${tipo || "ausente"}.`,
    };
  }
}

function urlSemToken(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.has("token")) url.searchParams.set("token", "oculto");
  return url.pathname + (url.search || "");
}

function cabecalhos(request: Request): Record<string, string> {
  const saida: Record<string, string> = {};
  request.headers.forEach((valor, chave) => {
    saida[chave] = OCULTAR.has(chave.toLowerCase()) ? "<oculto>" : valor;
  });
  return saida;
}

/**
 * Confere o token e, quando recusa, explica o porque sem guardar o valor.
 * Tamanho e o resultado apos trim bastam para achar typo e espaco sobrando,
 * que foi exatamente o que ja aconteceu com a variavel de ambiente.
 */
function conferirToken(request: Request) {
  const esperado = process.env.RESPONDI_WEBHOOK_TOKEN;
  const doHeader = request.headers.get("x-webhook-token");
  const daQuery = new URL(request.url).searchParams.get("token");
  const recebido = doHeader ?? daQuery;

  const diagnostico: Record<string, Json> = {
    variavel_configurada: Boolean(esperado),
    header_presente: doHeader !== null,
    query_presente: daQuery !== null,
    origem_usada: doHeader !== null ? "header" : daQuery !== null ? "query" : null,
    tamanho_recebido: recebido?.length ?? 0,
    tamanho_esperado: esperado?.length ?? 0,
    confere_apos_trim:
      Boolean(esperado) && Boolean(recebido) && recebido!.trim() === esperado!.trim(),
  };

  if (!esperado) {
    return { ok: false, motivo: "RESPONDI_WEBHOOK_TOKEN não está no ambiente.", diagnostico };
  }
  if (!recebido) {
    return {
      ok: false,
      motivo:
        "Nenhum token recebido. O Respondi não mandou o header x-webhook-token nem o parâmetro ?token= na URL.",
      diagnostico,
    };
  }
  if (!comparaConstante(recebido, esperado)) {
    return {
      ok: false,
      motivo: diagnostico.confere_apos_trim
        ? "O token só difere por espaço em volta. Provável espaço extra colado junto no Respondi."
        : "Token recebido não confere com o esperado.",
      diagnostico,
    };
  }

  return { ok: true, motivo: null, diagnostico };
}

async function supabaseAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function gravar(linha: {
  payload: JsonNaoNulo;
  erro: string | null;
}) {
  return (await supabaseAdmin())
    .from("webhook_eventos_lustro")
    .insert({
      origem: "respondi",
      payload: linha.payload,
      processado: false,
      erro: linha.erro,
    })
    .select("id")
    .single();
}

async function POST(request: Request) {
  const auth = conferirToken(request);
  const teto = auth.ok ? TETO_ACEITO : TETO_RECUSADO;

  let leitura: Corpo;
  try {
    leitura = await lerCorpo(request, teto);
  } catch (e) {
    leitura = {
      corpo: null,
      aviso: `Falha ao ler o corpo: ${e instanceof Error ? e.message : String(e)}`,
    };
  }

  const payload: JsonNaoNulo = {
    corpo: leitura.corpo,
    ...(leitura.corpo_bruto !== undefined
      ? { corpo_bruto: leitura.corpo_bruto }
      : {}),
    headers: cabecalhos(request),
    recebido: {
      metodo: request.method,
      caminho: urlSemToken(request),
      content_type: request.headers.get("content-type"),
      em: new Date().toISOString(),
    },
    ...(auth.ok ? {} : { autenticacao: auth.diagnostico }),
  };

  const erro = auth.ok
    ? (leitura.aviso ?? null)
    : `RECUSADO 401. ${auth.motivo}`;

  try {
    const { data, error } = await gravar({ payload, erro });
    if (error) throw error;

    if (!auth.ok) {
      return Response.json(
        { ok: false, erro: "token inválido", evento_id: data.id },
        { status: 401 },
      );
    }

    // corpo ilegivel nao tem o que virar lead, mas ja ficou capturado
    if (!leitura.corpo || typeof leitura.corpo !== "object") {
      return Response.json(
        { ok: true, evento_id: data.id, lead_id: null },
        { status: 200 },
      );
    }

    try {
      const lead = await processarEvento(await supabaseAdmin(), data.id, leitura.corpo);
      return Response.json(
        {
          ok: true,
          evento_id: data.id,
          lead_id: lead.lead_id,
          criado: lead.criado,
          pontuacao: lead.pontuacao,
          categoria: lead.categoria,
        },
        { status: 200 },
      );
    } catch (e) {
      // o evento fica capturado e o motivo vai para a tela, sem derrubar
      // o webhook. da para reprocessar depois de ajustar o mapeamento.
      const mensagem = e instanceof Error ? e.message : String(e);
      console.error("[webhook respondi] capturado, mas não virou lead:", mensagem);

      await (await supabaseAdmin())
        .from("webhook_eventos_lustro")
        .update({ erro: `Capturado, mas não virou lead. ${mensagem}` })
        .eq("id", data.id);

      return Response.json(
        { ok: true, evento_id: data.id, lead_id: null, erro: mensagem },
        { status: 200 },
      );
    }
  } catch (e) {
    const mensagem = e instanceof Error ? e.message : String(e);
    console.error("[webhook respondi] falha ao gravar o evento:", mensagem);

    if (!auth.ok) {
      return Response.json({ ok: false, erro: "token inválido" }, { status: 401 });
    }

    try {
      await gravar({
        payload: { recebido: { em: new Date().toISOString() } },
        erro: `Falha ao gravar o payload completo: ${mensagem}`,
      });
    } catch {
      // banco fora do ar. nada mais a fazer sem derrubar o webhook
    }

    return Response.json({ ok: true, gravado: false }, { status: 200 });
  }
}

/**
 * Algumas plataformas validam a URL com um GET antes de deixar salvar, e um
 * 405 ali faz a integracao parecer quebrada. Responde 200 sem gravar nada.
 */
async function GET() {
  return Response.json(
    {
      ok: true,
      rota: "webhook do Respondi",
      metodo_esperado: "POST",
      autenticacao: "header x-webhook-token, ou ?token= na URL",
    },
    { status: 200 },
  );
}

export const Route = createFileRoute("/api/public/webhook/respondi")({
  server: {
    handlers: {
      POST: ({ request }) => POST(request),
      GET: () => GET(),
    },
  },
});
