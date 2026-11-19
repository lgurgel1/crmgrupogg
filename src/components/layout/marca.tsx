import { cn } from "@/lib/utils";

export function Marca({ tamanho = 20, className }: { tamanho?: number; className?: string }) {
  return (
    <span
      className={cn("font-display leading-none font-extrabold tracking-[0.04em] uppercase", className)}
      style={{ fontSize: tamanho }}
    >
      Grupo GG<span className="text-red">.</span>
    </span>
  );
}
