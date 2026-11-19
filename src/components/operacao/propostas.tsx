
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro, hoje } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import {
  Cabecalho,
  Escolha,
  Estado,
  Tabela,
  useSalvar,
  useTabela,
} from "./base";
export function Propostas() {
  const propostas = useTabela("propostas_lustro"),
    leads = useTabela("leads_lustro");
  const [aberto, setAberto] = useState(false),
    [lead, setLead] = useState(""),
    [titulo, setTitulo] = useState(""),
    [plano, setPlano] = useState(""),
    [valor, setValor] = useState(""),
    [validade, setValidade] = useState(""),
    [link, setLink] = useState(""),
    [notas, setNotas] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    propostas.recarregar();
    setAberto(false);
  });
  const estados = [
    "rascunho",
    "enviada",
    "em_analise",
    "aceita",
    "recusada",
    "expirada",
  ];
  return (
    <Estado fontes={[propostas, leads]}>
      <Cabecalho
        titulo="Gerenciador de propostas"
        descricao="Acompanhe o envio, a análise e a validade de cada proposta. Mudanças de status ficam no histórico do lead."
      >
        <Botao variante="primario" onClick={() => setAberto(true)}>
          Nova proposta
        </Botao>
      </Cabecalho>
      <Tabela
        colunas={[
          "Lead",
          "Título / plano",
          "Valor",
          "Status",
          "Enviada em",
          "Validade",
          "Material",
        ]}
        vazio={!propostas.dados.length}
      >
        {propostas.dados.map((p) => {
          const status =
            p.validade &&
            p.validade < hoje() &&
            ["enviada", "em_analise"].includes(p.status)
              ? "expirada"
              : p.status;
          return (
            <tr key={p.id}>
              <td>
                {leads.dados.find((l) => l.id === p.lead_id)?.nome ||
                  "Lead indisponível"}
              </td>
              <td>
                {p.titulo}
                <span className="block text-xs text-muted">{p.plano}</span>
              </td>
              <td>{dinheiro(p.valor)}</td>
              <td>
                <Escolha
                  valor={status}
                  aoMudar={(s) =>
                    void salvar(() =>
                      supabaseBrowser().rpc("alterar_proposta_lustro", {
                        p_proposta_id: p.id,
                        p_status: s,
                      }),
                    )
                  }
                  opcoes={estados.map((id) => ({
                    id,
                    nome: id.replaceAll("_", " "),
                  }))}
                />
              </td>
              <td>{dataBr(p.enviada_em)}</td>
              <td>{dataBr(p.validade)}</td>
              <td>
                {p.link && /^https?:\/\//i.test(p.link) ? (
                  <a
                    href={p.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red"
                  >
                    Abrir
                  </a>
                ) : (
                  "Sem link"
                )}
              </td>
            </tr>
          );
        })}
      </Tabela>
      <Dialogo
        aberto={aberto}
        aoFechar={() => !salvando && setAberto(false)}
        titulo="Nova proposta"
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await salvar(() =>
                supabaseBrowser()
                  .from("propostas_lustro")
                  .insert({
                    lead_id: lead,
                    titulo: titulo.trim(),
                    plano: plano.trim() || null,
                    valor: Number(valor),
                    validade: validade || null,
                    link: link || null,
                    observacoes: notas || null,
                    status: "rascunho",
                  }),
              )
            ) {
              setTitulo("");
              setValor("");
            }
          }}
        >
          <Campo rotulo="LEAD">
            <Escolha
              valor={lead}
              aoMudar={setLead}
              opcoes={leads.dados}
              todos="Selecione o lead"
            />
          </Campo>
          <Campo rotulo="TÍTULO">
            <Entrada
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </Campo>
          <Campo rotulo="PLANO">
            <Entrada value={plano} onChange={(e) => setPlano(e.target.value)} />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="VALOR (R$)">
              <Entrada
                type="number"
                required
                min="0.01"
                step="0.01"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </Campo>
            <Campo rotulo="VALIDADE">
              <Entrada
                type="date"
                min={hoje()}
                value={validade}
                onChange={(e) => setValidade(e.target.value)}
              />
            </Campo>
          </div>
          <Campo rotulo="LINK DO MATERIAL">
            <Entrada
              type="url"
              pattern="https?://.*"
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
          </Campo>
          <Campo rotulo="OBSERVAÇÕES">
            <AreaTexto
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </Campo>
          <Botao variante="primario" type="submit" disabled={!lead || salvando}>
            Criar proposta
          </Botao>
        </form>
      </Dialogo>
    </Estado>
  );
}
