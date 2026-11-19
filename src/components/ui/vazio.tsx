import * as React from "react";
import { cn } from "@/lib/utils";

/** Estado vazio sempre com uma frase util, nunca card em branco. */
export function Vazio({
  titulo,
  frase,
  acao,
  className,
}: {
  titulo: string;
  frase: string;
  acao?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[8px] border border-dashed border-line bg-bg-soft px-8 py-14 text-center",
        className,
      )}
    >
      <p className="font-display text-[17px] text-text">{titulo}</p>
      <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">{frase}</p>
      {acao ? <div className="mt-5">{acao}</div> : null}
    </div>
  );
}
