import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { definirEmpresa, useEmpresaId, type Empresa } from "@/lib/empresa";
import { cn } from "@/lib/utils";

function Ponto({ cor }: { cor: string }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ background: cor }} />;
}

export function SeletorEmpresa({ empresas, compacto }: { empresas: Empresa[]; compacto: boolean }) {
  const id = useEmpresaId();
  const [aberto, setAberto] = useState(false);
  const atual = empresas.find((e) => e.id === id) ?? empresas[0];
  if (!atual) return null;
  const rotulo = (e: Empresa) => (e.consolidadora ? `${e.nome} · Visão geral` : e.nome);

  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger
        aria-label="Escolher empresa"
        className={cn(
          "flex h-10 w-full items-center gap-2.5 rounded-[8px] border border-line bg-bg-card text-left text-[13px] transition-colors duration-150 hover:border-line-forte",
          compacto ? "justify-center px-0" : "px-3",
        )}
      >
        <Ponto cor={atual.cor} />
        {compacto ? null : (
          <>
            <span className="flex-1 truncate font-semibold">{rotulo(atual)}</span>
            <ChevronsUpDown className="size-3.5 text-dim" />
          </>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={compacto ? "right" : "bottom"}
          align="start"
          sideOffset={6}
          className="anim-fade z-50 w-[220px] rounded-[8px] border border-line bg-bg-card p-1 shadow-2xl"
        >
          {empresas.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => {
                definirEmpresa(e.id);
                setAberto(false);
              }}
              className="flex h-9 w-full items-center gap-2.5 rounded-[6px] px-2.5 text-left text-[13px] text-muted transition-colors hover:bg-bg-soft hover:text-text"
            >
              <Ponto cor={e.cor} />
              <span className="flex-1 truncate">{rotulo(e)}</span>
              {e.id === atual.id ? <Check className="size-3.5 text-text" /> : null}
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
