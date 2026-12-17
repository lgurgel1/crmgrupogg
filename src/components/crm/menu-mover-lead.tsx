import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ArrowLeftRight, CalendarClock, Check, Phone, Play, Trash2 } from "lucide-react";
import type { Etapa } from "@/lib/crm/tipos";
import { cn } from "@/lib/utils";

export function MenuMoverLead({
  etapas,
  etapaAtual,
  aoMover,
  aoIniciar,
  aoRetomar,
  aoLigar,
  aoRetorno,
  aoApagar,
  titulo = "Mover lead de etapa",
  className,
}: {
  etapas: Etapa[];
  etapaAtual?: string;
  aoMover: (chave: string) => void;
  aoIniciar?: () => void;
  aoRetomar?: () => void;
  aoLigar?: () => void;
  aoRetorno?: () => void;
  aoApagar?: () => void;
  titulo?: string;
  className?: string;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          title={titulo}
          aria-label={titulo}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className={cn(
            "inline-flex size-6 items-center justify-center rounded-[5px] border border-line bg-bg-soft text-muted transition-colors hover:border-line-forte hover:text-text",
            className,
          )}
        >
          <ArrowLeftRight className="size-3.5" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className="z-[90] min-w-[190px] rounded-lg border border-line bg-bg-card p-1 shadow-2xl"
        >
          {aoLigar || aoRetorno ? (
            <>
              {aoRetorno ? (
                <DropdownMenu.Item onSelect={aoRetorno} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] font-semibold text-text outline-none focus:bg-bg-soft">
                  <CalendarClock className="size-3.5 text-red" /> Agendar retorno
                </DropdownMenu.Item>
              ) : null}
              {aoLigar ? (
                <DropdownMenu.Item onSelect={aoLigar} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] font-semibold text-text outline-none focus:bg-bg-soft">
                  <Phone className="size-3.5 text-red" /> Iniciar ligação
                </DropdownMenu.Item>
              ) : null}
              <DropdownMenu.Separator className="my-1 h-px bg-line" />
            </>
          ) : null}
          <DropdownMenu.Label className="px-2.5 py-2 text-[10px] font-bold tracking-wider text-dim uppercase">Mover para</DropdownMenu.Label>
          {etapas.map((etapa) => (
            <DropdownMenu.Item
              key={etapa.id}
              disabled={etapa.chave === etapaAtual}
              onSelect={() => aoMover(etapa.chave)}
              className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-[12px] text-muted outline-none hover:bg-bg-soft hover:text-text focus:bg-bg-soft focus:text-text data-[disabled]:text-text"
            >
              {etapa.nome}
              {etapa.chave === etapaAtual ? <Check className="size-3.5 text-ok" /> : null}
            </DropdownMenu.Item>
          ))}
          {aoIniciar || aoRetomar ? <DropdownMenu.Separator className="my-1 h-px bg-line" /> : null}
          {aoRetomar ? (
            <DropdownMenu.Item onSelect={aoRetomar} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] text-warn outline-none focus:bg-bg-soft">
              <Play className="size-3.5" /> Retomar cadência
            </DropdownMenu.Item>
          ) : null}
          {aoIniciar ? (
            <DropdownMenu.Item onSelect={aoIniciar} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] text-muted outline-none focus:bg-bg-soft focus:text-text">
              <Play className="size-3.5" /> Iniciar follow up
            </DropdownMenu.Item>
          ) : null}
          {aoApagar ? (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-line" />
              <DropdownMenu.Item onSelect={aoApagar} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] font-semibold text-red outline-none hover:bg-red/10 focus:bg-red/10">
                <Trash2 className="size-3.5" /> Apagar lead
              </DropdownMenu.Item>
            </>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
