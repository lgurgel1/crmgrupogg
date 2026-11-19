import * as React from "react";
import { cn } from "@/lib/utils";

export function Selo({
  cor,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { cor?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[5px] px-2 py-0.5 text-[11px] font-semibold",
        className,
      )}
      style={
        cor
          ? {
              color: cor,
              background: `color-mix(in srgb, ${cor} 12%, transparent)`,
              border: `1px solid color-mix(in srgb, ${cor} 32%, transparent)`,
            }
          : undefined
      }
      {...props}
    >
      {children}
    </span>
  );
}

/** Quadrado de 20px com a inicial da categoria, como pede a spec do card. */
export function QuadradoCategoria({
  categoria,
  cor,
  tamanho = 20,
}: {
  categoria: string | null;
  cor: string;
  tamanho?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[5px] font-extrabold"
      style={{
        width: tamanho,
        height: tamanho,
        fontSize: tamanho * 0.55,
        color: cor,
        background: `color-mix(in srgb, ${cor} 16%, transparent)`,
        border: `1px solid color-mix(in srgb, ${cor} 38%, transparent)`,
      }}
      title={categoria ? `Categoria ${categoria}` : "Sem categoria"}
    >
      {categoria ?? "?"}
    </span>
  );
}
