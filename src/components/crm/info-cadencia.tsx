import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import type { LeadCompleto } from "@/lib/crm/tipos";
import { cronometroPrimeiraLigacao, textoProximaAcao } from "@/lib/cadencia";
import { abrirPainelCadencia } from "@/lib/painel-cadencia";
import { Botao } from "@/components/ui/botao";
import { cn } from "@/lib/utils";

export function InfoCadencia({ lead, compacto = false }: { lead: LeadCompleto; compacto?: boolean }) {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const intervalo = window.setInterval(() => setAgora(new Date()), 60_000);
    return () => window.clearInterval(intervalo);
  }, []);

  const cronometro = cronometroPrimeiraLigacao(lead, agora);
  const proxima = textoProximaAcao(lead.proxima_acao_em, agora);
  const cor = { ok: "text-ok", warn: "text-warn", red: "text-red", muted: "text-muted" }[cronometro.cor];

  return (
    <div
      className={cn("space-y-1.5", compacto && "min-w-[160px]")}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <p className={cn("num text-[11px] font-semibold", cor)}>{cronometro.texto}</p>
      {lead.cadencia_status === "ativa" ? (
        <div className="space-y-1">
          <p className="text-[10px] font-semibold text-muted">
            Passo {lead.cadencia_passo ?? 1}/{lead.cadencia_total_passos ?? "–"}
            {lead.cadencia_passo_titulo ? ` · ${lead.cadencia_passo_titulo}` : ""}
          </p>
          {proxima ? (
            <p className={cn("num text-[10px]", proxima.vencido ? "font-semibold text-red" : "text-dim")}>
              {proxima.texto}
            </p>
          ) : null}
        </div>
      ) : null}
      <Botao
        tamanho="sm"
        variante="fantasma"
        className="h-7 border-line px-2 text-[11px]"
        onClick={() => abrirPainelCadencia(lead.id)}
        aria-label={`Follow up de ${lead.nome}`}
      >
        <Phone />
        Follow up
      </Botao>
    </div>
  );
}
