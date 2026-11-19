
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro, hoje } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada } from "@/components/ui/campo";
import { Cabecalho, Estado, Tabela, useSalvar, useTabela } from "./base";
export function Marketing() {
  const midia = useTabela("investimento_midia_lustro");
  const [data, setData] = useState(hoje),
    [valor, setValor] = useState(""),
    [campanha, setCampanha] = useState(""),
    [plataforma, setPlataforma] = useState("Meta");
  const { salvar, salvando } = useSalvar(midia.recarregar);
  return (
    <Estado fontes={[midia]}>
      <Cabecalho
        titulo="Marketing"
        descricao="Registre o investimento de mídia que alimenta os custos de aquisição nas métricas comerciais."
      />
      <form
        className="mb-8 grid items-end gap-4 rounded-lg border border-line bg-bg-card p-5 sm:grid-cols-2 xl:grid-cols-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await salvar(() =>
              supabaseBrowser()
                .from("investimento_midia_lustro")
                .insert({
                  data,
                  valor: Number(valor),
                  campanha: campanha.trim() || null,
                  plataforma: plataforma.trim(),
                }),
            )
          )
            setValor("");
        }}
      >
        <Campo rotulo="DATA">
          <Entrada
            required
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </Campo>
        <Campo rotulo="PLATAFORMA">
          <Entrada
            required
            value={plataforma}
            onChange={(e) => setPlataforma(e.target.value)}
          />
        </Campo>
        <Campo rotulo="CAMPANHA">
          <Entrada
            value={campanha}
            onChange={(e) => setCampanha(e.target.value)}
          />
        </Campo>
        <Campo rotulo="INVESTIMENTO (R$)">
          <Entrada
            required
            type="number"
            min="0.01"
            step="0.01"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </Campo>
        <Botao type="submit" variante="primario" disabled={salvando}>
          Registrar investimento
        </Botao>
      </form>
      <Tabela
        colunas={["Data", "Plataforma", "Campanha", "Valor", "Ações"]}
        vazio={!midia.dados.length}
      >
        {midia.dados
          .sort((a, b) => b.data.localeCompare(a.data))
          .map((m) => (
            <tr key={m.id}>
              <td>{dataBr(m.data)}</td>
              <td>{m.plataforma}</td>
              <td>{m.campanha || "Geral"}</td>
              <td>{dinheiro(m.valor)}</td>
              <td>
                <Botao
                  tamanho="sm"
                  variante="perigo"
                  disabled={salvando}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Excluir este investimento? As métricas serão recalculadas.",
                      )
                    )
                      void salvar(() =>
                        supabaseBrowser()
                          .from("investimento_midia_lustro")
                          .delete()
                          .eq("id", m.id),
                      );
                  }}
                >
                  Excluir
                </Botao>
              </td>
            </tr>
          ))}
      </Tabela>
      <p className="mt-6 rounded-lg border border-line p-5 text-sm text-muted">
        Em breve: gestão completa de campanhas, criativos e performance de
        mídia.
      </p>
    </Estado>
  );
}
