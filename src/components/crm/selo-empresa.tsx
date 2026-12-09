import type { Empresa } from "@/lib/empresa";

export function SeloEmpresa({ empresa }: { empresa: Empresa | undefined }) {
  if (!empresa) return null;
  return (
    <span
      className="inline-flex w-fit items-center gap-1.5 rounded-[4px] border border-line bg-bg-soft px-1.5 py-0.5 text-[10px] font-semibold text-muted"
      title={`Empresa do grupo: ${empresa.nome}`}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: empresa.cor }}
      />
      {empresa.nome}
    </span>
  );
}
