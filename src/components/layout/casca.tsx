

import { useState } from "react";
import { useRouter } from "@/lib/navegar";
import { BarraLateral } from "@/components/layout/barra-lateral";
import { BarraSuperior } from "@/components/layout/barra-superior";
import { COOKIE_BARRA } from "@/lib/preferencias";
import { cn } from "@/lib/utils";
import { useEmpresaId, type Empresa } from "@/lib/empresa";
import { usarFilaCadencia, usarNotificacoesCadencia } from "@/lib/usar-fila-cadencia";
import { fecharPainelCadencia, useLeadCadenciaAberto } from "@/lib/painel-cadencia";
import { PainelCadencia } from "@/components/crm/painel-cadencia";
import { FluxoLigacao } from "@/components/cadencia/fluxo-ligacao";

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
  const router = useRouter();
  const empresaId = useEmpresaId();
  const empresa = empresas.find((item) => item.id === empresaId);
  const { fila, carregando } = usarFilaCadencia(empresa);
  usarNotificacoesCadencia(fila, carregando);
  const vencidos = fila.filter((item) => item.vencido === true).length;
  const leadCadencia = useLeadCadenciaAberto();

  function alternar() {
    setRecolhida((r) => {
      const proximo = !r;
      document.cookie = `${COOKIE_BARRA}=${proximo ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
      return proximo;
    });
  }

  return (
    <div className="h-dvh overflow-hidden">
      <BarraLateral recolhida={recolhida} aoAlternar={alternar} empresas={empresas} vencidos={vencidos} />
      <div
        className={cn(
          "flex h-dvh flex-col transition-[padding] duration-200",
          recolhida ? "pl-[62px]" : "pl-[62px] md:pl-[236px]",
        )}
      >
        <BarraSuperior email={email} />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
      <PainelCadencia
        key={leadCadencia ? `${leadCadencia.leadId}-${leadCadencia.tipoAcao}-${leadCadencia.reuniaoId ?? ""}` : "fechado"}
        leadId={leadCadencia?.leadId ?? null}
        tipoAcao={leadCadencia?.tipoAcao ?? "cadencia"}
        reuniaoId={leadCadencia?.reuniaoId ?? null}
        aoFechar={fecharPainelCadencia}
        aoAgendar={(id) => {
          fecharPainelCadencia();
          router.push(`/crm?lead=${id}&agendar=reuniao`);
        }}
        aoMover={(id, chave) => {
          fecharPainelCadencia();
          router.push(`/crm?lead=${id}&mover=${chave}`);
        }}
      />
      <FluxoLigacao />
    </div>
  );
}
