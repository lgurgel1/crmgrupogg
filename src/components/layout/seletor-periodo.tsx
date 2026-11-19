

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarRange, Check, ChevronDown } from "lucide-react";
import { PRESETS, type ChavePeriodo } from "@/lib/periodo";
import { usePeriodo } from "@/lib/usar-periodo";
import { Botao } from "@/components/ui/botao";
import { Entrada, Rotulo } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

export function SeletorPeriodo({ compacto = false }: { compacto?: boolean }) {
  const { periodo, definir, de, ate } = usePeriodo();
  const [aberto, setAberto] = useState(false);
  const [inicioLivre, setInicioLivre] = useState(de ?? "");
  const [fimLivre, setFimLivre] = useState(ate ?? "");

  function escolher(chave: ChavePeriodo) {
    if (chave === "livre") return;
    definir(chave);
    setAberto(false);
  }

  function aplicarLivre() {
    if (!inicioLivre || !fimLivre) return;
    definir("livre", inicioLivre, fimLivre);
    setAberto(false);
  }

  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-8 items-center gap-2 rounded-[6px] border border-line bg-bg-soft px-2.5 text-[12px] text-text transition-colors duration-150 hover:border-line-forte focus:border-[color-mix(in_oklab,var(--red)_calc(0.6*100%),transparent)] focus:outline-none",
            compacto ? "w-[198px]" : "max-w-[130px] sm:max-w-[210px]",
          )}
        >
          <CalendarRange className="size-3.5 shrink-0 text-muted" />
          <span className="flex-1 truncate text-left">{periodo.rotulo}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-[60] w-[248px] rounded-[8px] border border-line bg-bg-card p-1 shadow-[0_16px_36px_rgba(0,0,0,0.5)]"
        >
          {PRESETS.filter((p) => p.chave !== "livre").map((p) => (
            <button
              key={p.chave}
              type="button"
              onClick={() => escolher(p.chave)}
              className={cn(
                "flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-bg-soft hover:text-text",
                periodo.chave === p.chave ? "font-semibold text-red" : "text-muted",
              )}
            >
              {p.rotulo}
              {periodo.chave === p.chave ? <Check className="size-3.5" /> : null}
            </button>
          ))}

          <div className="mt-1.5 border-t border-line-soft px-2.5 pt-2.5 pb-1">
            <p className="label-secao mb-2">Período livre</p>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Rotulo className="mb-1 text-[10px]">DE</Rotulo>
                <Entrada
                  type="date"
                  value={inicioLivre}
                  onChange={(e) => setInicioLivre(e.target.value)}
                  className="h-8 px-2 text-[12px]"
                />
              </div>
              <div className="flex-1">
                <Rotulo className="mb-1 text-[10px]">ATÉ</Rotulo>
                <Entrada
                  type="date"
                  value={fimLivre}
                  onChange={(e) => setFimLivre(e.target.value)}
                  className="h-8 px-2 text-[12px]"
                />
              </div>
            </div>
            <Botao
              variante="primario"
              tamanho="sm"
              className="mt-2.5 w-full"
              disabled={!inicioLivre || !fimLivre}
              onClick={aplicarLivre}
            >
              Aplicar
            </Botao>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
