

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "@/lib/navegar";
import {
  CHAVE_STORAGE,
  PERIODO_PADRAO,
  type ChavePeriodo,
  ehChavePeriodo,
  resolverPeriodo,
} from "@/lib/periodo";

/**
 * Periodo global, persistido na URL e no localStorage.
 * A URL manda. O storage so serve para lembrar a escolha entre sessoes.
 */
export function usePeriodo() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const bruta = params.get("periodo");
  const chave: ChavePeriodo = ehChavePeriodo(bruta) ? bruta : PERIODO_PADRAO;
  const de = params.get("de");
  const ate = params.get("ate");

  const periodo = useMemo(
    () => resolverPeriodo(chave, de, ate),
    [chave, de, ate],
  );

  // sem parametro na URL, recupera a ultima escolha
  useEffect(() => {
    if (bruta) return;
    let salvo: string | null = null;
    try {
      salvo = localStorage.getItem(CHAVE_STORAGE);
    } catch {
      return;
    }
    if (!salvo || salvo === PERIODO_PADRAO || !ehChavePeriodo(salvo)) return;
    if (salvo === "livre") return;
    const p = new URLSearchParams(params.toString());
    p.set("periodo", salvo);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }, [bruta, params, pathname, router]);

  const definir = useCallback(
    (nova: ChavePeriodo, novoDe?: string, novoAte?: string) => {
      const p = new URLSearchParams(params.toString());
      p.set("periodo", nova);
      if (nova === "livre") {
        if (novoDe) p.set("de", novoDe);
        if (novoAte) p.set("ate", novoAte);
      } else {
        p.delete("de");
        p.delete("ate");
      }
      try {
        localStorage.setItem(CHAVE_STORAGE, nova);
      } catch {
        // sem storage, a escolha vale so nesta navegacao
      }
      router.replace(`${pathname}?${p.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  return { periodo, definir, de, ate };
}
