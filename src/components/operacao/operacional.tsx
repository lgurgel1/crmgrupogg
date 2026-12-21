
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro, hoje } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Dialogo } from "@/components/ui/dialogo";
import { NovoClienteBotao } from "./novo-cliente";
import { ClienteDetalhe } from "./cliente-detalhe";
import { TarefaDialogo } from "./tarefa-dialogo";
import { useEmpresas } from "@/lib/empresa";
import {
  Cabecalho,
  Cards,
  Escolha,
  Estado,
  Tabela,
  useSalvar,
  useTabela,
} from "./base";
const ESTADOS = [
  { id: "a_fazer", nome: "A fazer" },
  { id: "fazendo", nome: "Fazendo" },
  { id: "revisao", nome: "Revisão" },
  { id: "concluida", nome: "Concluída" },
];
export function Operacional({
  somenteClientes = false,
}: {
  somenteClientes?: boolean;
}) {
  const clientes = useTabela("clientes_lustro"),
    tarefas = useTabela("tarefas_lustro"),
    financeiro = useTabela("financeiro_lustro");
  const { lista: empresas, atual: empresaAtual } = useEmpresas();
  const [filtro, setFiltro] = useState(""),
    [aberto, setAberto] = useState(false),
    [selecionado, setSelecionado] = useState("");
  const [tarefaId, setTarefaId] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    tarefas.recarregar();
    clientes.recarregar();
    setAberto(false);
  });
  const lista = tarefas.dados.filter((t) => !filtro || t.cliente_id === filtro),
    atrasada = (t: (typeof lista)[number]) =>
      t.status !== "concluida" && Boolean(t.prazo && t.prazo < hoje());
  const atual = clientes.dados.find((c) => c.id === selecionado);
  const tarefaAberta = tarefas.dados.find((t) => t.id === tarefaId) ?? null;
  const mover = (id: string, status: string) =>
    salvar(() =>
      supabaseBrowser().from("tarefas_lustro").update({ status }).eq("id", id),
    );
  return (
    <Estado fontes={[clientes, tarefas, financeiro]}>
      <Cabecalho
        titulo={somenteClientes ? "Clientes" : "Operacional"}
        descricao={
          somenteClientes
            ? "Clique em um cliente para ver e editar todos os dados dele."
            : "Acompanhe as entregas, os prazos e a execução por cliente."
        }
      >
        {somenteClientes && <NovoClienteBotao aoSalvar={clientes.recarregar} />}
        {!somenteClientes && (
          <Botao variante="primario" onClick={() => setAberto(true)}>
            Nova tarefa
          </Botao>
        )}
      </Cabecalho>
      <Cards
        itens={[
          {
            titulo: "Clientes ativos",
            valor: clientes.dados.filter((c) => c.status === "ativo").length,
          },
          {
            titulo: "Em onboarding",
            valor: clientes.dados.filter((c) => c.status === "onboarding")
              .length,
          },
          {
            titulo: "Tarefas em aberto",
            valor: tarefas.dados.filter((t) => t.status !== "concluida").length,
          },
          {
            titulo: "Tarefas atrasadas",
            valor: tarefas.dados.filter(atrasada).length,
          },
        ]}
      />
      {somenteClientes ? (
        <Tabela
          colunas={[
            "Nome / empresa",
            "Empresa do grupo",
            "Plano",
            "Mensalidade",
            "Já pago",
            "Início",
            "Fim",
            "Status",
            "Responsável",
          ]}
          vazio={!clientes.dados.length}
        >
          {clientes.dados.map((c) => (
            <tr
              key={c.id}
              className="cursor-pointer hover:bg-bg-soft"
              onClick={() => setSelecionado(c.id)}
            >
              <td>
                <Botao variante="fantasma"
                  className="h-auto justify-start whitespace-normal px-0 text-left"
                  onClick={() => setSelecionado(c.id)}
                >
                  {c.nome}
                  <span className="block text-xs text-muted">{c.empresa}</span>
                </Botao>
              </td>
              <td>{empresas.find(e => e.id === c.organizacao_id)?.nome ?? "—"}</td>
              <td>{c.plano}</td>
              <td>{dinheiro(c.valor_mensal || 0)}</td>
              <td>{c.valor_pago == null ? <span className="text-dim">Não informado</span> : dinheiro(c.valor_pago)}</td>
              <td>{dataBr(c.inicio_contrato)}</td>
              <td>{dataBr(c.fim_contrato)}</td>
              <td>{{ onboarding: "Onboarding", ativo: "Ativo", pausado: "Pausado", encerrado: "Encerrado" }[c.status] ?? c.status}</td>
              <td>{c.responsavel}</td>
            </tr>
          ))}
        </Tabela>
      ) : (
        <>
          <div className="mb-4 max-w-xs">
            <Escolha
              valor={filtro}
              aoMudar={setFiltro}
              opcoes={clientes.dados}
              todos="Todos os clientes"
            />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-4">
            {ESTADOS.map((s) => (
              <section
                key={s.id}
                className="min-h-60 rounded-lg border border-line bg-bg-soft p-3"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain");
                  if (!salvando && lista.some((t) => t.id === id))
                    void mover(id, s.id);
                }}
              >
                <h2 className="mb-4 flex justify-between text-sm font-bold">
                  {s.nome}
                  <span className="text-dim">
                    {lista.filter((t) => t.status === s.id).length}
                  </span>
                </h2>
                <div className="space-y-3">
                  {lista
                    .filter((t) => t.status === s.id)
                    .map((t) => (
                      <article
                        key={t.id}
                        draggable={!salvando}
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", t.id)
                        }
                        onClick={() => setTarefaId(t.id)}
                        title="Clique para editar"
                        className="cursor-pointer rounded-lg border border-line bg-bg-card p-3 transition-colors hover:border-line-forte"
                      >
                        <h3 className="text-sm font-bold">{t.titulo}</h3>
                        <p className="mt-1 text-xs text-muted">
                          {clientes.dados.find((c) => c.id === t.cliente_id)
                            ?.nome || "Sem cliente"}
                        </p>
                        {t.descricao && (
                          <p className="mt-2 whitespace-pre-wrap text-xs text-muted">
                            {t.descricao}
                          </p>
                        )}
                        <p className="mt-3 text-xs text-dim">
                          Prioridade {{ alta: "alta", media: "média", baixa: "baixa" }[t.prioridade ?? ""] ?? "não definida"} /{" "}
                          {t.responsavel || "Sem responsável"}
                        </p>
                        <p
                          className={`my-3 text-xs ${atrasada(t) ? "text-red" : "text-muted"}`}
                        >
                          {t.prazo ? `Prazo: ${dataBr(t.prazo)}` : "Sem prazo"}
                        </p>
                        <div onClick={(e) => e.stopPropagation()}>
                          <Escolha
                            valor={t.status}
                            aoMudar={(v) => void mover(t.id, v)}
                            opcoes={ESTADOS}
                          />
                        </div>
                      </article>
                    ))}
                </div>
                {!lista.some((t) => t.status === s.id) && (
                  <p className="py-8 text-center text-xs text-dim">
                    Nenhuma tarefa nesta etapa.
                  </p>
                )}
              </section>
            ))}
          </div>
        </>
      )}
      <TarefaDialogo
        aberto={aberto || Boolean(tarefaAberta)}
        tarefa={tarefaAberta}
        clientes={clientes.dados}
        empresas={empresas.filter((e) => !e.consolidadora)}
        consolidada={Boolean(empresaAtual?.consolidadora)}
        aoFechar={() => { setAberto(false); setTarefaId(""); }}
        aoSalvar={() => { tarefas.recarregar(); setAberto(false); setTarefaId(""); }}
      />
      <Dialogo
        aberto={Boolean(atual)}
        aoFechar={() => setSelecionado("")}
        titulo={atual?.nome || "Cliente"}
        descricao="Clique em qualquer campo para editar e depois em Salvar alterações."
        largura={720}
      >
        {atual && (
          <ClienteDetalhe
            key={atual.id + atual.atualizado_em}
            cliente={atual}
            empresaNome={empresas.find((e) => e.id === atual.organizacao_id)?.nome ?? "Empresa"}
            financeiro={financeiro.dados}
            tarefas={tarefas.dados.filter((t) => t.cliente_id === atual.id)}
            aoSalvar={() => {
              clientes.recarregar();
              financeiro.recarregar();
              setSelecionado("");
            }}
          />
        )}
      </Dialogo>
    </Estado>
  );
}
