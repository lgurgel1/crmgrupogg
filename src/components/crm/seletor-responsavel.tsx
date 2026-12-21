import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, UserRound } from "lucide-react";
import type { Closer } from "@/lib/crm/tipos";
import { cn } from "@/lib/utils";

/** Selo do responsável (closer) no card: mostra quem trata o lead e troca com um clique. */
export function SeletorResponsavel({
  closerId,
  opcoes,
  aoEscolher,
}: {
  closerId: string | null;
  opcoes: Closer[];
  aoEscolher: (closerId: string | null) => void;
}) {
  const atual = opcoes.find((c) => c.id === closerId) ?? null;
  const parar = (event: React.SyntheticEvent) => event.stopPropagation();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        onPointerDown={parar}
        onClick={parar}
        aria-label={atual ? `Responsável: ${atual.nome}. Trocar` : "Definir responsável"}
        title={atual ? `Responsável: ${atual.nome}` : "Definir responsável"}
        className={cn(
          "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold transition-colors outline-none",
          atual ? "border-transparent text-white" : "border-dashed border-line text-dim hover:border-line-forte hover:text-text",
        )}
        style={atual ? { background: atual.cor ?? "var(--line-forte)" } : undefined}
      >
        <UserRound className="size-3" />
        {atual ? atual.nome : "Responsável"}
        <ChevronDown className="size-3 opacity-70" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          onPointerDown={parar}
          onClick={parar}
          align="start"
          sideOffset={4}
          className="z-50 min-w-[170px] rounded-[8px] border border-line bg-bg-card p-1 shadow-2xl"
        >
          <DropdownMenu.Label className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-dim uppercase">Quem está tratando</DropdownMenu.Label>
          {opcoes.map((c) => (
            <DropdownMenu.Item
              key={c.id}
              onSelect={() => aoEscolher(c.id)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12px] outline-none hover:bg-bg-soft focus:bg-bg-soft"
            >
              <span className="size-2.5 rounded-full" style={{ background: c.cor ?? "var(--line-forte)" }} />
              <span className="flex-1">{c.nome}</span>
              {c.id === closerId ? <Check className="size-3.5 text-red" /> : null}
            </DropdownMenu.Item>
          ))}
          {closerId ? (
            <DropdownMenu.Item
              onSelect={() => aoEscolher(null)}
              className="cursor-pointer rounded-md px-2.5 py-2 text-[12px] text-muted outline-none hover:bg-bg-soft focus:bg-bg-soft"
            >
              Tirar responsável
            </DropdownMenu.Item>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
