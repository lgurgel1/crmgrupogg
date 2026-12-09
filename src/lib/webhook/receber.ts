import { z } from "zod";
import { comparaConstante } from "./token";
import type { JsonNaoNulo } from "@/types/database";

const TETO = 200_000;
const identificacao = z.union([z.record(z.unknown()), z.array(z.unknown()).max(1000)]);
const confidencial = /token|secret|password|senha|authorization|cookie|api.?key|^(autenticacao|headers|recebido|corpo_bruto)$/i;

/** Credenciais nunca entram no histórico, mesmo quando vierem no corpo. */
export function limparPayload(valor: unknown, nivel = 0): unknown {
  if (nivel > 16) throw new Error("Estrutura excede o limite.");
  if (Array.isArray(valor)) return valor.map((item) => limparPayload(item, nivel + 1));
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).filter(([chave]) => !confidencial.test(chave))
      .map(([chave, item]) => [chave, limparPayload(item, nivel + 1)]));
  }
  return valor;
}

type Dependencias = {
  token: () => string | undefined;
  salvar: (corpo: JsonNaoNulo) => Promise<void>;
};

export function criarRecebedor(deps: Dependencias) {
  return async (request: Request): Promise<Response> => {
    const esperado = deps.token();
    const recebido = new URL(request.url).searchParams.get("token") ?? request.headers.get("x-webhook-token");
    if (!esperado || !recebido || !comparaConstante(recebido, esperado)) {
      return Response.json({ ok: false, erro: "Não autorizado." }, { status: 401 });
    }
    if (request.method === "GET") return Response.json({ ok: true });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST, GET" } });
    const reader = request.body?.getReader();
    if (!reader) return Response.json({ ok: false, erro: "Envie um corpo JSON." }, { status: 400 });
    let tamanho = 0;
    const partes: Uint8Array[] = [];
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value) continue;
        tamanho += value.byteLength;
        if (tamanho > TETO) {
          await reader.cancel();
          return Response.json({ ok: false, erro: "Corpo excede o limite." }, { status: 413 });
        }
        partes.push(value);
      }
    } finally { reader.releaseLock(); }
    const bytes = new Uint8Array(tamanho);
    let posicao = 0;
    for (const parte of partes) { bytes.set(parte, posicao); posicao += parte.byteLength; }
    let corpo: JsonNaoNulo;
    try {
      // O processamento recebe o corpo integral, inclusive form.form_name.
      // A rota limpa somente a cópia exibida no histórico de entregas.
      corpo = identificacao.parse(JSON.parse(new TextDecoder().decode(bytes))) as JsonNaoNulo;
    } catch {
      return Response.json({ ok: false, erro: "JSON inválido ou estrutura não suportada." }, { status: 400 });
    }
    try {
      await deps.salvar(corpo);
      // Não expõe nome, telefone, token nem identificadores internos ao remetente.
      return Response.json({ ok: true });
    } catch {
      console.error("[webhook respondi] Falha ao processar entrega autenticada.");
      return Response.json({ ok: false, erro: "Não foi possível salvar o formulário." }, { status: 500 });
    }
  };
}