import { cn } from "@/lib/utils";

export function Marca({
  tamanho = 20,
  className,
}: {
  tamanho?: number;
  className?: string;
}) {
  return (
    <span
      className={cn("font-display leading-none font-bold tracking-tight", className)}
      style={{ fontSize: tamanho }}
    >
      Lustro
      <span className="text-red">.</span>
    </span>
  );
}
