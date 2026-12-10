import { useEffect, useState } from "react";
import { CalendarDays, Phone } from "lucide-react";
import type { Etapa, LeadCompleto } from "@/lib/crm/tipos";
import {
  formatarHorarioAcao,
  indicadorPrimeiraLigacao,
  textoProximaAcao,
  type FilaCadencia,
} from "@/lib/cadencia";
import { abrirPainelCadencia } from "@/lib/painel-cadencia";
import { abrirSeletorRetorno } from "@/lib/fluxo-ligacao";
import { valorInicialRetorno } from "@/lib/retorno";
import { Botao } from "@/components/ui/botao";
import { cn } from "@/lib/utils";

export function InfoCadencia({
  lead,
  etapa,
  compacto = false,
}: {
  lead: LeadCompleto;
  etapa?: Etapa;
  compacto?: boolean;
}) {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const intervalo = window.setInterval(() => setAgora(new Date()), 60_000);
    return () => window.clearInterval(intervalo);
  }, []);

  const cronometro = indicadorPrimeiraLigacao(lead, etapa?.chave, agora);
  const cadencia = lead.acoes_cadencia.find((item) => item.tipo_acao === "cadencia");
  const retorno = lead.acoes_cadencia.find((item) => item.tipo_acao === "retorno");
  const acao = cadencia ?? retorno;
  const proxima = textoProximaAcao(acao?.proxima_acao_em ?? null, agora);
  const cor = cronometro ? { ok: "text-ok", warn: "text-warn", red: "text-red", muted: "text-muted" }[cronometro.cor] : "";
  const cadenciaVisivel = lead.cadencia_status === "ativa" && (etapa?.chave === "novo" || etapa?.chave === "tentando_contato");

  function executar(item: FilaCadencia) {
    if (!item.lead_id) return;
    abrirPainelCadencia(item.lead_id, item.tipo_acao === "retorno" ? "retorno" : "cadencia", item.reuniao_id);
  }

  return (
    <div
      className={cn("space-y-1.5", compacto && "min-w-[190px]")}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      {cronometro ? <p className={cn("num text-[11px] font-semibold", cor)}>{cronometro.texto}</p> : null}

      {cadenciaVisivel && cadencia ? (
        <p className={cn("text-[10px] leading-relaxed", proxima?.vencido ? "font-semibold text-red" : "text-muted")}>
          Passo {cadencia.cadencia_passo ?? 1} de {cadencia.total_passos ?? "–"} · {cadencia.passo_titulo ?? "Follow up"}
          {proxima ? ` · ${proxima.texto}` : ""}
        </p>
      ) : null}

      {retorno ? (
        <button type="button" title="Alterar retorno"
          onClick={() => abrirSeletorRetorno(lead.id, valorInicialRetorno(retorno.proxima_acao_em, retorno.retorno_nota))}
          className={cn("block text-left text-[10px] leading-relaxed underline-offset-2 hover:underline", proxima?.vencido ? "font-semibold text-red" : "text-muted hover:text-text")}>
          Retorno · {retorno.retorno_nota || "Retomar conversa"}{proxima ? ` · ${proxima.texto}` : ""}
        </button>
      ) : null}

      {etapa?.chave === "reuniao_agendada" && lead.reuniao_atual ? (
        <p className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
          <CalendarDays className="size-3" /> Reunião · {formatarHorarioAcao(lead.reuniao_atual.inicio, agora)}
          {lead.reuniao_atual.confirmada_em ? <span className="rounded bg-ok/10 px-1.5 py-0.5 font-semibold text-ok">Confirmada</span> : null}
        </p>
      ) : null}

      {lead.cadencia_status === "pausada" ? <SeloDiscreto texto="Pausado" cor="warn" /> : null}
      {lead.cadencia_status === "concluida" ? <SeloDiscreto texto="Cadência finalizada" cor="muted" /> : null}

      {acao && (cadenciaVisivel || retorno) ? (
        <Botao
          tamanho="sm"
          variante={proxima?.vencido ? "perigo" : "primario"}
          className="h-7 max-w-full px-2 text-[11px]"
          onClick={() => executar(acao)}
          aria-label={`${retorno ? "Executar retorno" : "Executar follow up"} de ${lead.nome}`}
        >
          <Phone />
          <span className="truncate">
            {retorno
              ? "Executar"
              : cadencia?.exige_ligacao
                ? `Ligar · ${cadencia.passo_titulo ?? "Follow up"}`
                : cadencia?.canal === "instagram"
                  ? `Instagram · ${cadencia.passo_titulo ?? "Follow up"}`
                  : `Mensagem · ${cadencia?.passo_titulo ?? "Follow up"}`}
          </span>
        </Botao>
      ) : null}
    </div>
  );
}

function SeloDiscreto({ texto, cor }: { texto: string; cor: "warn" | "muted" }) {
  return <span className={cn("inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold", cor === "warn" ? "bg-warn/10 text-warn" : "bg-bg-soft text-muted")}>{texto}</span>;
}
