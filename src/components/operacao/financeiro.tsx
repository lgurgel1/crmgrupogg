
import { useState } from "react";
import { format, subMonths } from "date-fns";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { usePeriodo } from "@/lib/usar-periodo";
import { dataBr, dinheiro, exportar, hoje, noPeriodo } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import {
  Cabecalho,
  Cards,
  Escolha,
  Estado,
  Tabela,
  useSalvar,
  useTabela,
} from "./base";
export function Financeiro() {
  const lancamentos = useTabela("financeiro_lustro"),
    clientes = useTabela("clientes_lustro");
  const { periodo: p } = usePeriodo();
  const [tipo, setTipo] = useState(""),
    [categoria, setCategoria] = useState(""),
    [cancelados, setCancelados] = useState(false),
    [aberto, setAberto] = useState(false);
  const [novoTipo, setNovoTipo] = useState("despesa"),
    [descricao, setDescricao] = useState(""),
    [valor, setValor] = useState(""),
    [competencia, setCompetencia] = useState(hoje),
    [novaCategoria, setNovaCategoria] = useState(""),
    [cliente, setCliente] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    lancamentos.recarregar();
    setAberto(false);
  });
  const base = lancamentos.dados.filter((l) =>
    noPeriodo(l.competencia, p.inicio, p.fim),
  );
  const lista = base.filter(
    (l) =>
      (cancelados || !l.cancelado) &&
      (!tipo || l.tipo === tipo) &&
      (!categoria || l.categoria === categoria),
  );
  const receitas = base
      .filter((l) => !l.cancelado && l.tipo === "receita")
      .reduce((s, l) => s + l.valor, 0),
    despesas = base
      .filter((l) => !l.cancelado && l.tipo === "despesa")
      .reduce((s, l) => s + l.valor, 0);
  const evolucao = Array.from({ length: 12 }, (_, i) => {
    const mes = format(subMonths(new Date(), 11 - i), "yyyy-MM");
    const ls = lancamentos.dados.filter(
      (l) => !l.cancelado && l.competencia.startsWith(mes),
    );
    return {
      mes,
      Receita: ls
        .filter((l) => l.tipo === "receita")
        .reduce((s, l) => s + l.valor, 0),
      Despesa: ls
        .filter((l) => l.tipo === "despesa")
        .reduce((s, l) => s + l.valor, 0),
    };
  });
  const porCliente = clientes.dados
    .map((c) => ({
      nome: c.empresa || c.nome,
      receita: base
        .filter(
          (l) => !l.cancelado && l.tipo === "receita" && l.cliente_id === c.id,
        )
        .reduce((s, l) => s + l.valor, 0),
    }))
    .filter((c) => c.receita > 0);
  const nome = (id: string | null) =>
    clientes.dados.find((c) => c.id === id)?.nome || "Avulso";
  return (
    <Estado fontes={[lancamentos, clientes]}>
      <Cabecalho
        titulo="Financeiro"
        descricao={`Período: ${p.rotulo}. Filtro pela data de competência. Mensalidades são geradas pela passagem de bastão.`}
      >
        <Botao
          onClick={() =>
            exportar(
              "financeiro",
              lista.map((l) => ({ ...l, cliente: nome(l.cliente_id) })),
            )
          }
        >
          Exportar CSV
        </Botao>
        <Botao variante="primario" onClick={() => setAberto(true)}>
          Novo lançamento
        </Botao>
      </Cabecalho>
      <Cards
        itens={[
          { titulo: "Receita", valor: dinheiro(receitas) },
          { titulo: "Despesas", valor: dinheiro(despesas) },
          { titulo: "Resultado", valor: dinheiro(receitas - despesas) },
          {
            titulo: "Receita recorrente mensal",
            valor: dinheiro(
              clientes.dados
                .filter((c) => c.status === "ativo")
                .reduce((s, c) => s + (c.valor_mensal || 0), 0),
            ),
          },
        ]}
      />
      <div className="mb-6 grid gap-4 xl:grid-cols-2">
        <section className="rounded-lg border border-line bg-bg-card p-4">
          <h2 className="label-secao mb-4">Evolução nos últimos 12 meses</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={evolucao}>
                <CartesianGrid stroke="#1e1e22" />
                <XAxis dataKey="mes" stroke="#8a8a92" fontSize={10} />
                <YAxis stroke="#8a8a92" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    background: "#101013",
                    borderColor: "#1e1e22",
                  }}
                />
                <Line dataKey="Receita" stroke="#22c55e" />
                <Line dataKey="Despesa" stroke="#e31e24" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-lg border border-line bg-bg-card p-4">
          <h2 className="label-secao mb-4">Receita por cliente no período</h2>
          <div className="h-64">
            {porCliente.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={porCliente}>
                  <XAxis dataKey="nome" stroke="#8a8a92" fontSize={10} />
                  <YAxis stroke="#8a8a92" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      background: "#101013",
                      borderColor: "#1e1e22",
                    }}
                  />
                  <Bar dataKey="receita" fill="#e31e24" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="pt-20 text-center text-sm text-muted">
                Sem receita vinculada a clientes no período.
              </p>
            )}
          </div>
        </section>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="w-44">
          <Escolha
            valor={tipo}
            aoMudar={setTipo}
            opcoes={[
              { id: "receita", nome: "Receitas" },
              { id: "despesa", nome: "Despesas" },
            ]}
            todos="Todos os tipos"
          />
        </div>
        <div className="w-52">
          <Escolha
            valor={categoria}
            aoMudar={setCategoria}
            opcoes={[
              ...new Set(
                lancamentos.dados
                  .map((l) => l.categoria)
                  .filter((c): c is string => Boolean(c)),
              ),
            ].map((id) => ({ id, nome: id }))}
            todos="Todas as categorias"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={cancelados}
            onChange={(e) => setCancelados(e.target.checked)}
          />
          Mostrar cancelados
        </label>
      </div>
      <Tabela
        colunas={[
          "Competência",
          "Tipo",
          "Categoria",
          "Descrição",
          "Cliente",
          "Valor (R$)",
          "Pago em",
          "Ações",
        ]}
        vazio={!lista.length}
      >
        {lista
          .sort((a, b) => b.competencia.localeCompare(a.competencia))
          .map((l) => (
            <tr
              key={`${l.id}-${l.valor}-${l.pago_em}`}
              className={l.cancelado ? "line-through opacity-50" : ""}
            >
              <td>{dataBr(l.competencia)}</td>
              <td>{l.tipo}</td>
              <td>{l.categoria}</td>
              <td>
                {l.descricao}
                {l.recorrente && (
                  <span className="ml-2 text-xs text-dim">Recorrente</span>
                )}
              </td>
              <td>{nome(l.cliente_id)}</td>
              <td>
                <Entrada
                  aria-label={`Valor de ${l.descricao}`}
                  className="w-28"
                  type="number"
                  min="0.01"
                  step="0.01"
                  disabled={l.cancelado || salvando}
                  defaultValue={l.valor}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (n > 0 && n !== l.valor)
                      void salvar(() =>
                        supabaseBrowser()
                          .from("financeiro_lustro")
                          .update({ valor: n })
                          .eq("id", l.id),
                      );
                    else e.target.value = String(l.valor);
                  }}
                />
              </td>
              <td>
                <Entrada
                  aria-label={`Pagamento de ${l.descricao}`}
                  className="w-36"
                  type="date"
                  defaultValue={l.pago_em?.slice(0, 10) || ""}
                  disabled={l.cancelado || salvando}
                  onBlur={(e) => {
                    if (e.target.value !== (l.pago_em?.slice(0, 10) || ""))
                      void salvar(() =>
                        supabaseBrowser()
                          .from("financeiro_lustro")
                          .update({ pago_em: e.target.value || null })
                          .eq("id", l.id),
                      );
                  }}
                />
              </td>
              <td>
                <Botao
                  tamanho="sm"
                  disabled={salvando}
                  onClick={() =>
                    salvar(() =>
                      supabaseBrowser()
                        .from("financeiro_lustro")
                        .update({ cancelado: !l.cancelado })
                        .eq("id", l.id),
                    )
                  }
                >
                  {l.cancelado ? "Restaurar" : "Cancelar"}
                </Botao>
              </td>
            </tr>
          ))}
      </Tabela>
      <Dialogo
        aberto={aberto}
        aoFechar={() => !salvando && setAberto(false)}
        titulo="Novo lançamento avulso"
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await salvar(() =>
                supabaseBrowser()
                  .from("financeiro_lustro")
                  .insert({
                    tipo: novoTipo,
                    descricao: descricao.trim(),
                    valor: Number(valor),
                    competencia,
                    categoria: novaCategoria.trim() || null,
                    cliente_id: cliente || null,
                    recorrente: false,
                  }),
              )
            ) {
              setDescricao("");
              setValor("");
            }
          }}
        >
          <Campo rotulo="TIPO">
            <Escolha
              valor={novoTipo}
              aoMudar={setNovoTipo}
              opcoes={[
                { id: "receita", nome: "Receita avulsa" },
                { id: "despesa", nome: "Despesa" },
              ]}
            />
          </Campo>
          <Campo rotulo="DESCRIÇÃO">
            <Entrada
              required
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
            />
          </Campo>
          <Campo rotulo="CATEGORIA">
            <Entrada
              required
              value={novaCategoria}
              onChange={(e) => setNovaCategoria(e.target.value)}
            />
          </Campo>
          <Campo rotulo="CLIENTE (OPCIONAL)">
            <Escolha
              valor={cliente}
              aoMudar={setCliente}
              opcoes={clientes.dados}
              todos="Sem cliente"
            />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="VALOR (R$)">
              <Entrada
                required
                type="number"
                step="0.01"
                min="0.01"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </Campo>
            <Campo rotulo="COMPETÊNCIA">
              <Entrada
                required
                type="date"
                value={competencia}
                onChange={(e) => setCompetencia(e.target.value)}
              />
            </Campo>
          </div>
          <Botao variante="primario" type="submit" disabled={salvando}>
            Salvar lançamento
          </Botao>
        </form>
      </Dialogo>
    </Estado>
  );
}
