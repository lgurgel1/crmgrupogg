
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro, hoje } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { NovoClienteBotao } from "./novo-cliente";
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
    tarefas = useTabela("tarefas_lustro");
  const { lista: empresas } = useEmpresas();
  const [filtro, setFiltro] = useState(""),
    [aberto, setAberto] = useState(false),
    [selecionado, setSelecionado] = useState("");
  const [titulo, setTitulo] = useState(""),
    [descricao, setDescricao] = useState(""),
    [cliente, setCliente] = useState(""),
    [prazo, setPrazo] = useState(""),
    [prioridade, setPrioridade] = useState("media"),
    [responsavel, setResponsavel] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    tarefas.recarregar();
    clientes.recarregar();
    setAberto(false);
  });
  const lista = tarefas.dados.filter((t) => !filtro || t.cliente_id === filtro),
    atrasada = (t: (typeof lista)[number]) =>
      t.status !== "concluida" && Boolean(t.prazo && t.prazo < hoje());
  const atual = clientes.dados.find((c) => c.id === selecionado);
  const mover = (id: string, status: string) =>
    salvar(() =>
      supabaseBrowser().from("tarefas_lustro").update({ status }).eq("id", id),
    );
  return (
    <Estado fontes={[clientes, tarefas]}>
      <Cabecalho
        titulo={somenteClientes ? "Clientes" : "Operacional"}
        descricao={
          somenteClientes
            ? ""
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
              <td>{c.valor_pago == null ? "—" : dinheiro(c.valor_pago)}</td>
              <td>{dataBr(c.inicio_contrato)}</td>
              <td>{dataBr(c.fim_contrato)}</td>
              <td>{c.status}</td>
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
                        className="cursor-grab rounded-lg border border-line bg-bg-card p-3"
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
                          Prioridade {t.prioridade || "não definida"} /{" "}
                          {t.responsavel || "Sem responsável"}
                        </p>
                        <p
                          className={`my-3 text-xs ${atrasada(t) ? "text-red" : "text-muted"}`}
                        >
                          {t.prazo ? `Prazo: ${dataBr(t.prazo)}` : "Sem prazo"}
                        </p>
                        <Escolha
                          valor={t.status}
                          aoMudar={(v) => void mover(t.id, v)}
                          opcoes={ESTADOS}
                        />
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
      <Dialogo
        aberto={aberto}
        aoFechar={() => !salvando && setAberto(false)}
        titulo="Nova tarefa"
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await salvar(() =>
                supabaseBrowser()
                  .from("tarefas_lustro")
                  .insert({
                    titulo: titulo.trim(),
                    descricao: descricao.trim() || null,
                    cliente_id: cliente || null,
                    prazo: prazo || null,
                    prioridade,
                    responsavel: responsavel.trim() || null,
                    status: "a_fazer",
                  }),
              )
            ) {
              setTitulo("");
              setDescricao("");
            }
          }}
        >
          <Campo rotulo="TÍTULO">
            <Entrada
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </Campo>
          <Campo rotulo="CLIENTE">
            <Escolha
              valor={cliente}
              aoMudar={setCliente}
              opcoes={clientes.dados}
              todos="Sem cliente"
            />
          </Campo>
          <Campo rotulo="DESCRIÇÃO">
            <AreaTexto
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
            />
          </Campo>
          <Campo rotulo="RESPONSÁVEL">
            <Entrada
              value={responsavel}
              onChange={(e) => setResponsavel(e.target.value)}
            />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="PRAZO">
              <Entrada
                type="date"
                value={prazo}
                onChange={(e) => setPrazo(e.target.value)}
              />
            </Campo>
            <Campo rotulo="PRIORIDADE">
              <Escolha
                valor={prioridade}
                aoMudar={setPrioridade}
                opcoes={["alta", "media", "baixa"].map((id) => ({
                  id,
                  nome: id,
                }))}
              />
            </Campo>
          </div>
          <Botao variante="primario" type="submit" disabled={salvando}>
            Criar tarefa
          </Botao>
        </form>
      </Dialogo>
      <Dialogo
        aberto={Boolean(atual)}
        aoFechar={() => setSelecionado("")}
        titulo={atual?.nome || "Cliente"}
        descricao={atual?.empresa || "Dados do cliente"}
        largura={640}
      >
        {atual && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="STATUS">
                <Escolha
                  valor={atual.status}
                  aoMudar={(status) =>
                    void salvar(() =>
                      supabaseBrowser()
                        .from("clientes_lustro")
                        .update({ status })
                        .eq("id", atual.id),
                    )
                  }
                  opcoes={["onboarding", "ativo", "pausado", "encerrado"].map(
                    (id) => ({ id, nome: id }),
                  )}
                />
              </Campo>
              <Campo rotulo="RESPONSÁVEL">
                <Entrada
                  defaultValue={atual.responsavel || ""}
                  onBlur={(e) => {
                    if (e.target.value !== atual.responsavel)
                      void salvar(() =>
                        supabaseBrowser()
                          .from("clientes_lustro")
                          .update({ responsavel: e.target.value || null })
                          .eq("id", atual.id),
                      );
                  }}
                />
              </Campo>
            </div>
            <p className="text-sm text-muted">
              Empresa do grupo: {empresas.find(e => e.id === atual.organizacao_id)?.nome ?? "—"}<br />
              Sócio / contato: {atual.nome}<br />
              Telefone: {atual.telefone || "Não informado"}
              <br />
              E-mail: {atual.email || "Não informado"}<br />
              CNPJ: {atual.cnpj || "Não informado"}<br />
              Cidade: {atual.cidade || "Não informado"}<br />
              Instagram: {atual.instagram || "Não informado"}
            </p>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Faturamento mensal da empresa</dt><dd>{atual.faturamento_mensal == null ? "Não informado" : dinheiro(atual.faturamento_mensal)}</dd></div>
              <div><dt className="text-muted">Valor já pago</dt><dd>{atual.valor_pago == null ? "Não informado" : dinheiro(atual.valor_pago)}</dd></div>
              <div><dt className="text-muted">Data do pagamento</dt><dd>{dataBr(atual.data_pagamento)}</dd></div>
              <div><dt className="text-muted">Duração do contrato</dt><dd>{atual.duracao_contrato_meses ? `${atual.duracao_contrato_meses} meses` : "Não informada"}</dd></div>
              <div><dt className="text-muted">Início do contrato</dt><dd>{dataBr(atual.inicio_contrato)}</dd></div>
              <div><dt className="text-muted">Fim do contrato</dt><dd>{dataBr(atual.fim_contrato)}</dd></div>
            </dl>
            <Campo rotulo="NPS INFORMADO (0 A 10)">
              <Entrada key={atual.id} type="number" min="0" max="10" step="1" defaultValue={atual.nps ?? ""} disabled={salvando} onBlur={e => {
                const nps = e.target.value === "" ? null : Number(e.target.value);
                if ((nps === null || (nps >= 0 && nps <= 10)) && nps !== atual.nps) void salvar(() => supabaseBrowser().from("clientes_lustro").update({ nps }).eq("id", atual.id));
              }} />
            </Campo>
            <Campo rotulo="BRIEFING">
              <p className="whitespace-pre-wrap rounded border border-line p-4 text-sm text-muted">
                {atual.briefing || "Nenhum briefing informado."}
              </p>
            </Campo>
            <h3 className="label-secao">Entregas do cliente</h3>
            {tarefas.dados
              .filter((t) => t.cliente_id === atual.id)
              .map((t) => (
                <div
                  key={t.id}
                  className="flex justify-between border-b border-line py-2 text-sm"
                >
                  <span>{t.titulo}</span>
                  <span className="text-muted">
                    {ESTADOS.find((s) => s.id === t.status)?.nome}
                  </span>
                </div>
              ))}
            {!tarefas.dados.some((t) => t.cliente_id === atual.id) && (
              <p className="text-sm text-muted">
                Nenhuma tarefa cadastrada para este cliente.
              </p>
            )}
          </div>
        )}
      </Dialogo>
    </Estado>
  );
}
