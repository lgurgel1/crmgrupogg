

import { useState } from "react";
import { BarraLateral } from "@/components/layout/barra-lateral";
import { BarraSuperior } from "@/components/layout/barra-superior";
import { COOKIE_BARRA } from "@/lib/preferencias";
import { cn } from "@/lib/utils";
import type { Empresa } from "@/lib/empresa";

export function Casca({
  email,
  recolhidaInicial,
  empresas,
  children,
}: {
  email: string;
  empresas: Empresa[];
  recolhidaInicial: boolean;
  children: React.ReactNode;
}) {
  // a preferencia vem em cookie, lida no servidor, entao a largura ja
  // nasce certa e a barra nao pisca no primeiro render
  const [recolhida, setRecolhida] = useState(recolhidaInicial);

  function alternar() {
    setRecolhida((r) => {
      const proximo = !r;
      document.cookie = `${COOKIE_BARRA}=${proximo ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
      return proximo;
    });
  }

  return (
    <div className="h-dvh overflow-hidden">
      <BarraLateral recolhida={recolhida} aoAlternar={alternar} empresas={empresas} />
      <div
        className={cn(
          "flex h-dvh flex-col transition-[padding] duration-200",
          recolhida ? "pl-[62px]" : "pl-[62px] md:pl-[244px]",
        )}
      >
        <BarraSuperior email={email} />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
