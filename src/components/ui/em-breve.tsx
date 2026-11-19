import { Vazio } from "@/components/ui/vazio";

export function EmBreve({ titulo, frase }: { titulo: string; frase: string }) {
  return (
    <div className="mx-auto max-w-3xl pt-10">
      <Vazio
        titulo={titulo}
        frase={frase}
        acao={
          <span className="inline-flex items-center rounded-[5px] border border-[rgba(227,30,36,0.35)] bg-[rgba(227,30,36,0.08)] px-2.5 py-1 text-[11px] font-bold tracking-[0.18em] text-red uppercase">
            Em breve
          </span>
        }
      />
    </div>
  );
}
