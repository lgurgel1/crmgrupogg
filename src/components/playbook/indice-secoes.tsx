import { useEffect, useMemo, useState } from "react";
import { extrairTitulos } from "@/lib/playbook";
import { cn } from "@/lib/utils";

/** "Nesta página": títulos ## e ###, com a seção visível destacada. */
export function IndiceSecoes({ md, raiz, compacto }: { md: string; raiz?: HTMLElement | null; compacto?: boolean }) {
  const titulos = useMemo(() => extrairTitulos(md), [md]);
  const [ativo, setAtivo] = useState<string | null>(titulos[0]?.id ?? null);

  useEffect(() => {
    const elementos = titulos.map((t) => document.getElementById(t.id)).filter((e): e is HTMLElement => Boolean(e));
    if (!elementos.length) return;
    const visiveis = new Set<string>();
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) (e.isIntersecting ? visiveis.add(e.target.id) : visiveis.delete(e.target.id));
        const primeiro = titulos.find((t) => visiveis.has(t.id));
        if (primeiro) setAtivo(primeiro.id);
      },
      { root: raiz ?? null, rootMargin: "0px 0px -65% 0px" },
    );
    elementos.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [titulos, raiz]);

  if (!titulos.length) return compacto ? null : <p className="text-[12px] text-dim">Sem seções.</p>;
  return (
    <nav aria-label="Nesta página" className={cn(compacto ? "flex gap-1.5 overflow-x-auto pb-1" : "space-y-0.5")}>
      {titulos.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => document.getElementById(t.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className={cn(
            compacto
              ? "shrink-0 rounded-md border border-line bg-bg-soft px-2.5 py-1 text-[11px] text-muted hover:text-text"
              : "block w-full border-l-2 py-1 pr-2 text-left text-[12px] leading-snug transition-colors",
            !compacto && (t.nivel === 3 ? "pl-5" : "pl-3"),
            !compacto && (ativo === t.id ? "border-red font-semibold text-text" : "border-transparent text-muted hover:text-text"),
          )}
        >
          {t.texto}
        </button>
      ))}
    </nav>
  );
}
