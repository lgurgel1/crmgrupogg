import { Vazio } from "@/components/ui/vazio";

export function EmBreve({ titulo, frase }: { titulo: string; frase: string }) {
  return (
    <div className="mx-auto max-w-3xl pt-10">
      <Vazio
        titulo={titulo}
        frase={frase}
        acao={
          <span className="inline-flex items-center rounded-[5px] border border-[color-mix(in_oklab,var(--red)_calc(0.35*100%),transparent)] bg-[color-mix(in_oklab,var(--red)_calc(0.08*100%),transparent)] px-2.5 py-1 text-[11px] font-bold tracking-[0.18em] text-red uppercase">
            Em breve
          </span>
        }
      />
    </div>
  );
}
