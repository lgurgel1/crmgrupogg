import { useState } from "react";
import { Campo, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";

export const PLANO_ROTA = "Método Rota de Vendas";

/** Plano: "Método Rota de Vendas" ou "Plano personalizado" com a descrição do que foi vendido. */
export function CampoPlano({ valor, aoMudar, obrigatorio = false }: { valor: string; aoMudar: (v: string) => void; obrigatorio?: boolean }) {
  const [modo, setModo] = useState<"" | "rota" | "personalizado">(() => (valor === PLANO_ROTA ? "rota" : valor.trim() ? "personalizado" : ""));
  return (
    <div className="space-y-3">
      <Campo rotulo="PLANO">
        <Selecao
          valor={modo}
          aria-label="Plano"
          placeholder="Escolha o plano"
          aoMudar={(v) => {
            const novo = v as "rota" | "personalizado";
            setModo(novo);
            aoMudar(novo === "rota" ? PLANO_ROTA : valor === PLANO_ROTA ? "" : valor);
          }}
          opcoes={[
            { valor: "rota", rotulo: PLANO_ROTA },
            { valor: "personalizado", rotulo: "Plano personalizado" },
          ]}
        />
      </Campo>
      {modo === "personalizado" ? (
        <Campo rotulo="O QUE FOI VENDIDO NO PLANO PERSONALIZADO">
          <Entrada aria-label="Descrição do plano personalizado" required={obrigatorio} autoFocus value={valor === PLANO_ROTA ? "" : valor} onChange={(e) => aoMudar(e.target.value)} placeholder="Ex.: tráfego pago + disparos em grupo + treinamento" />
        </Campo>
      ) : null}
    </div>
  );
}
