

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/vazio";
import { cn } from "@/lib/utils";

type Evento = Tables<"webhook_eventos_lustro">;

const LIMITE = 20;

export function SecaoWebhook({ eventosIniciais }: { eventosIniciais: Evento[] }) {
  const [eventos, setEventos] = useState(eventosIniciais);
  const [atualizando, setAtualizando] = useState(false);

  async function atualizar() {
    setAtualizando(true);

    const { data, error } = await supabaseBrowser()
      .from("webhook_eventos_lustro")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(LIMITE);

    setAtualizando(false);

    if (error) {
      toast.error("Não foi possível atualizar a lista.", {
        description: error.message,
      });
      return;
    }

    setEventos(data ?? []);
    toast.success(
      data && data.length > 0
        ? `${data.length} ${data.length === 1 ? "evento" : "eventos"} na lista.`
        : "Nenhum evento recebido ainda.",
    );
  }

  return (
    <section>
      <div className="mb-4 flex items-center gap-4">
        <p className="label-secao shrink-0">Webhook</p>
        <div className="h-px flex-1 bg-line" />
        <Botao tamanho="sm" onClick={atualizar} disabled={atualizando}>
          <RefreshCw className={cn(atualizando && "animate-spin")} />
          {atualizando ? "Atualizando" : "Atualizar"}
        </Botao>
      </div>

      <p className="mb-4 max-w-2xl text-[13px] leading-relaxed text-muted">
        Os últimos {LIMITE} disparos recebidos, do mais recente para o mais
        antigo, com o corpo cru como chegou. Nesta etapa a rota só captura, não
        cria lead nem pontua. É por aqui que se descobre o formato real do
        Respondi antes de fechar o mapeamento.
      </p>

      <LinhaEndpoint />

      {eventos.length === 0 ? (
        <Vazio
          titulo="Nenhum disparo recebido ainda"
          frase="Cadastre a URL acima no Respondi, com o token no header x-webhook-token ou na query, e envie um teste. O primeiro disparo aparece aqui depois de Atualizar."
        />
      ) : (
        <ol className="space-y-3">
          {eventos.map((e) => (
            <CartaoEvento key={e.id} evento={e} aoReprocessar={atualizar} />
          ))}
        </ol>
      )}
    </section>
  );
}

function LinhaEndpoint() {
  const [copiado, setCopiado] = useState(false);
  const url =
    typeof window === "undefined"
      ? "/api/public/webhook/respondi"
      : `${window.location.origin}/api/public/webhook/respondi`;

  return (
    <div className="mb-4 flex items-center gap-2 rounded-[8px] border border-line bg-bg-soft px-3 py-2.5">
      <span className="label-secao shrink-0">Endpoint</span>
      <code className="flex-1 truncate font-mono text-[12px] text-text">{url}</code>
      <BotaoCopiar
        texto={url}
        copiado={copiado}
        aoCopiar={setCopiado}
        rotulo="Copiar a URL"
      />
    </div>
  );
}

function CartaoEvento({
  evento,
  aoReprocessar,
}: {
  evento: Evento;
  aoReprocessar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const [reprocessando, setReprocessando] = useState(false);
  const json = JSON.stringify(evento.payload, null, 2);

  async function reprocessar() {
    setReprocessando(true);

    try {
      const { data: sessao } = await supabaseBrowser().auth.getSession();
      const r = await fetch("/api/public/webhook/reprocessar", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${sessao.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({ evento_id: evento.id }),
      });
      const dados = await r.json();
      const primeiro = dados?.resultados?.[0];

      if (!r.ok || !primeiro?.ok) {
        toast.error("Não virou lead.", {
          description: primeiro?.erro ?? dados?.erro ?? "Erro desconhecido.",
        });
      } else {
        toast.success(
          `${primeiro.criado ? "Lead criado" : "Lead atualizado"}: ${primeiro.nome}`,
          {
            description: `${primeiro.pontuacao} pontos, categoria ${primeiro.categoria}.`,
          },
        );
      }
    } catch (e) {
      toast.error("Falha ao reprocessar.", {
        description: e instanceof Error ? e.message : undefined,
      });
    }

    setReprocessando(false);
    aoReprocessar();
  }

  return (
    <li className="overflow-hidden rounded-[8px] border border-line bg-bg-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line-soft px-4 py-2.5">
        <span className="num text-[12px] font-semibold text-text">
          {format(new Date(evento.criado_em), "d MMM yyyy, HH:mm:ss", {
            locale: ptBR,
          })}
        </span>

        <span className="rounded-[4px] bg-bg-soft px-1.5 py-0.5 text-[11px] text-muted">
          {evento.origem}
        </span>

        <span
          className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold"
          style={{
            color: evento.processado ? "var(--ok)" : "var(--dim)",
            background: evento.processado
              ? "color-mix(in srgb, var(--ok) 12%, transparent)"
              : "var(--bg-soft)",
          }}
        >
          {evento.processado ? "processado" : "não processado"}
        </span>

        {evento.lead_id ? (
          <span className="font-mono text-[11px] text-dim">
            lead {evento.lead_id.slice(0, 8)}
          </span>
        ) : null}

        <span className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={reprocessar}
            disabled={reprocessando}
            title="Transformar este evento em lead"
            className="inline-flex h-6 items-center gap-1.5 rounded-[5px] border border-line bg-bg-soft px-2 text-[11px] text-muted transition-colors duration-150 hover:border-line-forte hover:text-text disabled:opacity-40"
          >
            <RefreshCw className={cn("size-3", reprocessando && "animate-spin")} />
            {reprocessando
              ? "processando"
              : evento.processado
                ? "reprocessar"
                : "virar lead"}
          </button>
          <BotaoCopiar
            texto={json}
            copiado={copiado}
            aoCopiar={setCopiado}
            rotulo="Copiar o JSON"
          />
        </span>
      </div>

      {evento.erro ? (
        <p className="border-b border-line-soft bg-[color-mix(in_oklab,var(--red)_calc(0.06*100%),transparent)] px-4 py-2 font-mono text-[11px] leading-relaxed break-words text-red">
          {evento.erro}
        </p>
      ) : null}

      <pre className="rolagem-fina max-h-[420px] overflow-auto px-4 py-3 font-mono text-[11px] leading-[1.7] whitespace-pre-wrap break-words">
        <Json texto={json} />
      </pre>
    </li>
  );
}

function BotaoCopiar({
  texto,
  copiado,
  aoCopiar,
  rotulo,
}: {
  texto: string;
  copiado: boolean;
  aoCopiar: (v: boolean) => void;
  rotulo: string;
}) {
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      aoCopiar(true);
      setTimeout(() => aoCopiar(false), 1600);
    } catch {
      toast.error("O navegador bloqueou a cópia.", {
        description: "Selecione o texto e copie na mão.",
      });
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      title={rotulo}
      aria-label={rotulo}
      className="inline-flex h-6 items-center gap-1.5 rounded-[5px] border border-line bg-bg-soft px-2 text-[11px] text-muted transition-colors duration-150 hover:border-line-forte hover:text-text"
    >
      {copiado ? (
        <Check className="size-3 text-ok" />
      ) : (
        <Copy className="size-3" />
      )}
      {copiado ? "copiado" : "copiar"}
    </button>
  );
}

type Pedaco = { texto: string; tipo: "chave" | "valor" | "estrutura" };

/**
 * Realce do JSON montado como elementos, nunca como HTML injetado.
 * O conteudo vem de fora, de um disparo que qualquer um pode forjar, entao
 * nada aqui pode virar markup.
 */
function Json({ texto }: { texto: string }) {
  const pedacos: Pedaco[] = [];
  const padrao =
    /"(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

  let fim = 0;
  let achado: RegExpExecArray | null;

  while ((achado = padrao.exec(texto)) !== null) {
    if (achado.index > fim) {
      pedacos.push({ texto: texto.slice(fim, achado.index), tipo: "estrutura" });
    }
    pedacos.push({
      texto: achado[0],
      // o grupo 1 so casa quando a string e seguida de dois pontos, ou seja, chave
      tipo: achado[1] !== undefined ? "chave" : "valor",
    });
    fim = achado.index + achado[0].length;
  }

  if (fim < texto.length) {
    pedacos.push({ texto: texto.slice(fim), tipo: "estrutura" });
  }

  return (
    <code>
      {pedacos.map((p, i) => (
        <span
          key={i}
          className={
            p.tipo === "chave"
              ? "text-muted"
              : p.tipo === "valor"
                ? "text-text"
                : "text-dim"
          }
        >
          {p.texto}
        </span>
      ))}
    </code>
  );
}
