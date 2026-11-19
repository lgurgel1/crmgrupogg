
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dinheiro, hoje, noPeriodo, resumir } from "@/lib/operacao";
import { Entrada } from "@/components/ui/campo";
import { Botao } from "@/components/ui/botao";
import { Cabecalho, Escolha, Estado, useSalvar, useTabela } from "./base";
export function Metas({
  area,
}: {
  area: "comercial" | "operacional" | "financeiro";
}) {
  const metas = useTabela("metas_lustro"),
    leads = useTabela("leads_lustro"),
    reunioes = useTabela("reunioes_lustro"),
    etapas = useTabela("etapas_lustro"),
    financeiro = useTabela("financeiro_lustro"),
    clientes = useTabela("clientes_lustro"),
    tarefas = useTabela("tarefas_lustro"),
    closers = useTabela("closers_lustro");
  const [mes, setMes] = useState(() => hoje().slice(0, 7)),
    [closer, setCloser] = useState("");
  const { salvar, salvando } = useSalvar(metas.recarregar);
  const inicio = new Date(`${mes}-01T00:00:00-03:00`),
    fim = new Date(inicio);
  fim.setMonth(fim.getMonth() + 1);
  fim.setMilliseconds(-1);
  const rs = reunioes.dados.filter(
    (r) =>
      noPeriodo(r.inicio, inicio, fim) && (!closer || r.closer_id === closer),
  );
  const resumo = resumir(
    leads.dados.filter(
      (l) =>
        noPeriodo(l.atualizado_em, inicio, fim) &&
        (!closer || l.closer_id === closer),
    ),
    rs,
    etapas.dados,
  );
  const fs = financeiro.dados.filter(
    (f) => !f.cancelado && noPeriodo(f.competencia, inicio, fim),
  );
  const receita = fs
      .filter((f) => f.tipo === "receita")
      .reduce((s, f) => s + f.valor, 0),
    despesa = fs
      .filter((f) => f.tipo === "despesa")
      .reduce((s, f) => s + f.valor, 0);
  const concluidas = tarefas.dados.filter(
    (t) => t.status === "concluida" && noPeriodo(t.concluida_em, inicio, fim),
  );
  const baseClientes = clientes.dados.filter(
    (c) => c.inicio_contrato && c.inicio_contrato <= `${mes}-31`,
  );
  const nps = clientes.dados.filter((c) => c.nps !== null);
  const indicadores =
    area === "comercial"
      ? [
          {
            id: "reunioes_agendadas",
            nome: "Reuniões agendadas",
            valor: resumo.agendadas,
          },
          {
            id: "reunioes_realizadas",
            nome: "Reuniões realizadas",
            valor: resumo.realizadas,
          },
          { id: "vendas", nome: "Vendas fechadas", valor: resumo.vendas },
          {
            id: "faturamento",
            nome: "Faturamento fechado",
            valor: resumo.faturamento,
            moeda: true,
          },
        ]
      : area === "financeiro"
        ? [
            {
              id: "faturamento",
              nome: "Faturamento",
              valor: receita,
              moeda: true,
            },
            {
              id: "despesas",
              nome: "Despesas (limite)",
              valor: despesa,
              moeda: true,
              inverso: true,
            },
            {
              id: "margem",
              nome: "Margem (%)",
              valor: receita ? ((receita - despesa) / receita) * 100 : 0,
            },
            {
              id: "caixa",
              nome: "Caixa realizado no período",
              valor: fs
                .filter((f) => f.pago_em)
                .reduce(
                  (s, f) => s + (f.tipo === "receita" ? f.valor : -f.valor),
                  0,
                ),
              moeda: true,
            },
          ]
        : [
            {
              id: "entregas_no_prazo",
              nome: "Entregas concluídas no prazo",
              valor: concluidas.filter(
                (t) =>
                  t.prazo &&
                  t.concluida_em &&
                  t.concluida_em.slice(0, 10) <= t.prazo,
              ).length,
            },
            {
              id: "nps",
              nome: "NPS médio atual (0 a 10)",
              valor: nps.length
                ? nps.reduce((s, c) => s + (c.nps || 0), 0) / nps.length
                : 0,
            },
            {
              id: "clientes_ativos",
              nome: "Clientes ativos hoje",
              valor: clientes.dados.filter((c) => c.status === "ativo").length,
            },
            {
              id: "retencao",
              nome: "Retenção da base iniciada até o mês (%)",
              valor: baseClientes.length
                ? (baseClientes.filter((c) => c.status !== "encerrado").length /
                    baseClientes.length) *
                  100
                : 0,
            },
          ];
  return (
    <Estado
      fontes={[
        metas,
        leads,
        reunioes,
        etapas,
        financeiro,
        clientes,
        tarefas,
        closers,
      ]}
    >
      <Cabecalho
        titulo={`Metas ${area === "comercial" ? "comerciais" : area === "financeiro" ? "financeiras" : "operacionais"}`}
        descricao="Defina os alvos do mês e acompanhe os resultados a partir dos registros da operação."
      >
        <Entrada
          aria-label="Mês das metas"
          type="month"
          value={mes}
          onChange={(e) => {
            if (e.target.value) setMes(e.target.value);
          }}
        />
        {area === "comercial" && (
          <div className="w-52">
            <Escolha
              valor={closer}
              aoMudar={setCloser}
              opcoes={closers.dados}
              todos="Meta geral"
            />
          </div>
        )}
      </Cabecalho>
      <div className="max-w-4xl space-y-4">
        {indicadores.map((i) => {
          const meta = metas.dados.find(
            (m) =>
              m.area === (area === "financeiro" ? "financeiro_lustro" : area) &&
              m.periodo === `${mes}-01` &&
              m.indicador === i.id &&
              m.closer_id === (area === "comercial" ? closer || null : null),
          );
          const pct = meta?.alvo
            ? Math.max(
                0,
                i.inverso
                  ? i.valor === 0
                    ? 100
                    : (meta.alvo / i.valor) * 100
                  : (i.valor / meta.alvo) * 100,
              )
            : 0;
          return (
            <section
              key={`${mes}-${closer}-${i.id}-${meta?.alvo}`}
              className="rounded-lg border border-line bg-bg-card p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold">{i.nome}</h2>
                  <p className="mt-2 text-sm text-muted">
                    Realizado:{" "}
                    <b className="text-text">
                      {i.moeda
                        ? dinheiro(i.valor)
                        : i.valor.toLocaleString("pt-BR", {
                            maximumFractionDigits: 1,
                          })}
                    </b>
                    {meta && ` / ${pct.toFixed(1)}% do alvo`}
                  </p>
                </div>
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const alvo = Number(
                      new FormData(e.currentTarget).get("alvo"),
                    );
                    if (meta)
                      void salvar(() =>
                        supabaseBrowser()
                          .from("metas_lustro")
                          .update({ alvo })
                          .eq("id", meta.id),
                      );
                    else
                      void salvar(() =>
                        supabaseBrowser()
                          .from("metas_lustro")
                          .insert({
                            area:
                              area === "financeiro"
                                ? "financeiro_lustro"
                                : area,
                            periodo: `${mes}-01`,
                            indicador: i.id,
                            alvo,
                            closer_id:
                              area === "comercial" ? closer || null : null,
                          }),
                      );
                  }}
                >
                  <Entrada
                    aria-label={`Meta de ${i.nome}`}
                    className="w-32"
                    name="alvo"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    defaultValue={meta?.alvo ?? ""}
                  />
                  <Botao tamanho="sm" type="submit" disabled={salvando}>
                    Salvar alvo
                  </Botao>
                </form>
              </div>
              <div
                className="mt-4 h-1.5 overflow-hidden rounded bg-line"
                role="progressbar"
                aria-label={i.nome}
                aria-valuenow={Math.min(100, pct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={pct >= 100 ? "h-full bg-ok" : "h-full bg-red"}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
            </section>
          );
        })}
      </div>
    </Estado>
  );
}
