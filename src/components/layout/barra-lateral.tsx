

import { Link } from "@/lib/navegar";
import { usePathname } from "@/lib/navegar";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAVEGACAO, itemAtivo } from "@/lib/navegacao";
import { Marca } from "@/components/layout/marca";
import { cn } from "@/lib/utils";
import { SeletorEmpresa } from "@/components/layout/seletor-empresa";
import type { Empresa } from "@/lib/empresa";

export function BarraLateral({
  recolhida,
  aoAlternar,
  empresas,
  vencidos,
}: {
  recolhida: boolean;
  aoAlternar: () => void;
  empresas: Empresa[];
  vencidos: number;
}) {
  const pathname = usePathname();
  const ativo = itemAtivo(pathname);

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line bg-bg-soft transition-[width] duration-200",
        recolhida ? "w-[62px]" : "w-[236px] max-md:w-[62px]",
      )}
    >
      <div
        className={cn(
          "flex h-[74px] shrink-0 items-center border-b border-line max-md:justify-center max-md:px-0",
          recolhida ? "justify-center px-0" : "px-5",
        )}
      >
        <Link href="/" aria-label="Grupo GG, visão geral" className="block leading-none">
          {recolhida ? (
            <span className="font-display text-[18px] font-extrabold">
              GG<span className="text-red">.</span>
            </span>
          ) : (
            <>
              <span className="hidden md:block"><Marca tamanho={17} /><span className="label-secao mt-1 block">Gestão empresarial</span></span>
              <span className="font-display text-[18px] font-extrabold md:hidden">GG<span className="text-red">.</span></span>
            </>
          )}
        </Link>
      </div>

      <div className={cn("shrink-0 border-b border-line py-3", recolhida ? "px-2.5" : "px-4 max-md:px-2.5")}>
        <div className="max-md:hidden">
          <SeletorEmpresa empresas={empresas} compacto={recolhida} />
        </div>
        <div className="md:hidden">
          <SeletorEmpresa empresas={empresas} compacto />
        </div>
      </div>

      <nav className="rolagem-fina flex-1 overflow-y-auto py-3">
        {NAVEGACAO.map((grupo, indice) => (
          <div key={grupo.secao ?? `solto-${indice}`} className="mb-1">
            {grupo.secao ? (
              recolhida ? (
                <div className="mx-3 my-2 border-t border-line-soft" />
              ) : (
                <p className="label-secao mt-5 mb-2 px-6 max-md:hidden">{grupo.secao}</p>
              )
            ) : null}

            {grupo.itens.map((item) => {
              const estaAtivo = ativo?.href === item.href;
              const Icone = item.icone;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.rotulo}
                  aria-label={item.rotulo}
                  className={cn(
                    "relative mx-3 my-0.5 flex h-10 items-center gap-3 rounded-[6px] text-[13px] transition-colors duration-150 max-md:justify-center max-md:px-0",
                    recolhida ? "justify-center px-0" : "px-3",
                    estaAtivo ? "bg-[color-mix(in_oklab,var(--red)_22%,var(--bg-card))] font-semibold text-text shadow-[inset_3px_0_var(--red)]" : "text-muted hover:bg-bg-card hover:text-text",
                  )}
                >
                  <Icone
                    className="size-4 shrink-0"
                    style={estaAtivo ? { color: "var(--red)" } : undefined}
                  />
                  {recolhida ? null : <span className="truncate max-md:hidden">{item.rotulo}</span>}
                  {item.href === "/follow-ups" && vencidos > 0 ? (
                    <span
                      aria-label={`${vencidos} follow ups atrasados`}
                      className={cn(
                        "num rounded-full bg-red/15 px-1.5 py-0.5 text-[10px] font-bold text-red",
                        recolhida ? "absolute top-0 right-0" : "ml-auto max-md:absolute max-md:top-0 max-md:right-0",
                      )}
                    >
                      {vencidos}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <button
        type="button"
        onClick={aoAlternar}
        className={cn(
          "flex h-11 shrink-0 items-center gap-2.5 border-t border-line text-[12px] text-dim transition-colors duration-150 hover:text-text max-md:hidden",
          recolhida ? "justify-center px-0" : "px-5",
        )}
      >
        {recolhida ? (
          <PanelLeftOpen className="size-4" />
        ) : (
          <>
            <PanelLeftClose className="size-4" />
            <span>Recolher</span>
          </>
        )}
      </button>
    </aside>
  );
}
