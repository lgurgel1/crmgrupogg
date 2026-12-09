

import * as React from "react";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type Opcao = {
  valor: string;
  rotulo: string;
  /** desenha um ponto na cor informada antes do rotulo */
  cor?: string;
  /** título opcional que agrupa opções relacionadas */
  grupo?: string;
};

/**
 * O Radix reserva a string vazia para o placeholder, entao ela nao pode ser
 * o valor de um item. Trocamos por um sentinela na entrada e na saida, e quem
 * usa o componente segue trabalhando com "" normalmente.
 */
const VAZIO = "__vazio__";

const paraDentro = (v: string) => (v === "" ? VAZIO : v);
const paraFora = (v: string) => (v === VAZIO ? "" : v);

const ALTURAS = {
  sm: "h-8 text-[12px]",
  md: "h-9 text-[13px]",
} as const;

export function Selecao({
  valor,
  aoMudar,
  opcoes,
  placeholder = "Selecione",
  tamanho = "md",
  className,
  desabilitado,
  "aria-label": ariaLabel,
}: {
  valor: string;
  aoMudar: (valor: string) => void;
  opcoes: Opcao[];
  placeholder?: string;
  tamanho?: keyof typeof ALTURAS;
  className?: string;
  desabilitado?: boolean;
  "aria-label"?: string;
}) {
  return (
    <Select.Root
      value={paraDentro(valor)}
      onValueChange={(v) => aoMudar(paraFora(v))}
      disabled={desabilitado}
    >
      <Select.Trigger
        aria-label={ariaLabel}
        className={cn(
          "inline-flex w-full items-center justify-between gap-2 rounded-[6px] border border-line bg-bg-soft px-3 text-text transition-colors duration-150",
          "hover:border-line-forte focus:border-[color-mix(in_oklab,var(--red)_calc(0.6*100%),transparent)] focus:outline-none",
          "disabled:pointer-events-none disabled:opacity-40",
          "data-[placeholder]:text-dim",
          ALTURAS[tamanho],
          className,
        )}
      >
        <span className="truncate text-left">
          <Select.Value placeholder={placeholder} />
        </span>
        <Select.Icon asChild>
          <ChevronDown className="size-3.5 shrink-0 text-muted" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          // ancorado abaixo do gatilho e com a largura dele.
          // z acima do painel lateral e dos dialogos, que ficam em 50
          className="z-[60] overflow-hidden rounded-[8px] border border-line bg-bg-card shadow-[0_16px_36px_rgba(0,0,0,0.5)]"
          style={{ width: "var(--radix-select-trigger-width)" }}
        >
          <Select.ScrollUpButton className="flex h-5 items-center justify-center text-dim">
            <ChevronUp className="size-3.5" />
          </Select.ScrollUpButton>

          {/* acima de oito itens a lista rola dentro do painel */}
          <Select.Viewport className="rolagem-fina max-h-[268px] overflow-y-auto p-1">
            {[...new Set(opcoes.map((opcao) => opcao.grupo ?? ""))].map((grupo) => {
              const itens = opcoes.filter((opcao) => (opcao.grupo ?? "") === grupo);
              const conteudo = itens.map((opcao) => (
                <Item key={opcao.valor || VAZIO} opcao={opcao} tamanho={tamanho} />
              ));
              return grupo ? (
                <Select.Group key={grupo}>
                  <Select.Label className="px-2.5 pt-2 pb-1 text-[10px] font-bold tracking-[0.12em] text-dim uppercase">
                    {grupo}
                  </Select.Label>
                  {conteudo}
                </Select.Group>
              ) : (
                <React.Fragment key="sem-grupo">{conteudo}</React.Fragment>
              );
            })}
          </Select.Viewport>

          <Select.ScrollDownButton className="flex h-5 items-center justify-center text-dim">
            <ChevronDown className="size-3.5" />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

function Item({
  opcao,
  tamanho,
}: {
  opcao: Opcao;
  tamanho: keyof typeof ALTURAS;
}) {
  return (
    <Select.Item
      value={paraDentro(opcao.valor)}
      className={cn(
        "relative flex cursor-pointer items-center gap-2 rounded-[5px] py-1.5 pr-7 pl-2.5 outline-none select-none",
        "text-muted transition-colors duration-150",
        "data-[highlighted]:bg-bg-soft data-[highlighted]:text-text",
        "data-[state=checked]:font-semibold data-[state=checked]:text-red",
        tamanho === "sm" ? "text-[12px]" : "text-[13px]",
      )}
    >
      {opcao.cor ? (
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ background: opcao.cor }}
        />
      ) : null}
      <Select.ItemText>{opcao.rotulo}</Select.ItemText>
      <Select.ItemIndicator className="absolute right-2.5">
        <Check className="size-3.5" />
      </Select.ItemIndicator>
    </Select.Item>
  );
}
