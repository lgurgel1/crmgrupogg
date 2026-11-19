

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
}: {
  recolhida: boolean;
  aoAlternar: () => void;
  empresas: Empresa[];
}) {
  const pathname = usePathname();
  const ativo = itemAtivo(pathname);

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line bg-bg-soft transition-[width] duration-200",
        recolhida ? "w-[62px]" : "w-[244px] max-md:w-[62px]",
      )}
    >
      <div
        className={cn(
          "flex h-[60px] shrink-0 items-center border-b border-line max-md:justify-center max-md:px-0",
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
                <p className="label-secao mt-4 mb-1.5 px-5 max-md:hidden">{grupo.secao}</p>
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
                    "relative mx-2 flex h-9 items-center gap-2.5 rounded-[7px] text-[13px] transition-colors duration-150 max-md:justify-center max-md:px-0",
                    recolhida ? "justify-center px-0" : "px-3",
                    estaAtivo ? "bg-bg-card font-semibold text-text" : "text-muted hover:bg-bg-card/60 hover:text-text",
                  )}
                >
                  {estaAtivo ? (
                    <span className="absolute top-1 bottom-1 left-0 w-[2px] rounded-r bg-red" />
                  ) : null}
                  <Icone
                    className="size-4 shrink-0"
                    style={estaAtivo ? { color: "var(--red)" } : undefined}
                  />
                  {recolhida ? null : <span className="truncate max-md:hidden">{item.rotulo}</span>}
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
