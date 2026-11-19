

import * as React from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-[6px] border border-line bg-bg-soft px-3 text-[13px] text-text transition-colors duration-150 placeholder:text-dim hover:border-line-forte focus:border-[color-mix(in_oklab,var(--red)_calc(0.6*100%),transparent)] focus:outline-none disabled:opacity-40";

export const Entrada = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(base, "h-9", className)} {...props} />
));
Entrada.displayName = "Entrada";

export const AreaTexto = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(base, "resize-y py-2 leading-relaxed", className)}
    {...props}
  />
));
AreaTexto.displayName = "AreaTexto";

/*
 * Nao existe select nativo neste projeto. A lista de opcoes do <select> e
 * desenhada pelo sistema operacional, chega com fundo branco e ignora as
 * variaveis do tema. Use Selecao de @/components/ui/selecao.
 */

export function Rotulo({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-[11px] font-semibold text-dim", className)}
      {...props}
    />
  );
}

export function Campo({
  rotulo,
  dica,
  children,
  className,
}: {
  rotulo?: string;
  dica?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {rotulo ? <Rotulo>{rotulo}</Rotulo> : null}
      {children}
      {dica ? <p className="mt-1 text-[11px] text-dim">{dica}</p> : null}
    </div>
  );
}
