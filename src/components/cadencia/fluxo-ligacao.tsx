import { fecharFluxoLigacao, useFluxoLigacao } from "@/lib/fluxo-ligacao";
import { DialogoRetorno } from "@/components/cadencia/retorno";
import { ResultadoLigacao } from "@/components/cadencia/resultado-ligacao";

export function FluxoLigacao() {
  const pedido = useFluxoLigacao();
  if (!pedido) return null;
  if (pedido.tipo === "resultado") return <ResultadoLigacao key={`r-${pedido.leadId}`} leadId={pedido.leadId} aoFechar={fecharFluxoLigacao} />;
  return <DialogoRetorno key={`t-${pedido.leadId}`} leadId={pedido.leadId} inicial={pedido.inicial} aoFechar={fecharFluxoLigacao} />;
}
