import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { usePeriodo } from "@/lib/usar-periodo";
import type { Empresa } from "@/lib/empresa";
import {
  agruparDesempenho,
  filtrarLeadsAnalise,
  formatarDuracao,
  formatarPercentual,
  funilFollowUp,
  ligacoesPorFaixa,
  periodoAnterior,
  respostasPorPasso,
  resumirFollowUp,
  serieDiaria,
  type MetricaLead,
} from "@/lib/analise-follow-up";
import { Bloco } from "@/components/financeiro/comum";
import { Cabecalho, Escolha, Estado, Tabela, useTabela } from "./base";
import { Vazio } from "@/components/ui/vazio";
import { cn } from "@/lib/utils";

async function lerMetricas(empresa: Empresa) {
  const db = supabaseBrowser();
  const linhas: MetricaLead[] = [];
  for (let de = 0; ; de += 1000) {
    let consulta = db.from("vw_metricas_leads").select("*").order("lead_id").range(de, de + 999);
    if (!empresa.consolidadora) consulta = consulta.eq("organizacao_id", empresa.id);
    const { data, error } = await consulta;
    if (error) throw error;
    const lote = (data ?? []) as MetricaLead[];
    linhas.push(...lote);
    if (lote.length < 1000) return linhas;
  }
}

function useMetricas(empresa: Empresa) {
  const [dados, setDados] = useState<MetricaLead[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((valor) => valor + 1), []);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro("");
    lerMetricas(empresa)
      .then((linhas) => {
        if (ativo) setDados(linhas);
      })
      .catch((e: unknown) => {
        if (ativo) setErro(e instanceof Error ? e.message : "Falha ao carregar as métricas de follow up.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [empresa, versao]);

  return { dados, erro, carregando, recarregar };
}

function formatarNumero(valor: number) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(valor);
}

function Comparacao({
  atual,
  anterior,
  tipo = "numero",
  disponivel,
}: {
  atual: number | null;
  anterior: number | null;
  tipo?: "numero" | "percentual" | "tempo";
  disponivel: boolean;
}) {
  const formatar = (valor: number) =>
    tipo === "percentual" ? formatarPercentual(valor) : tipo === "tempo" ? formatarDuracao(valor) : formatarNumero(valor);
  let texto: string;
  if (!disponivel) texto = "Sem comparação em Todo o período";
  else if (anterior === null) texto = "Sem base no período anterior";
  else if (atual === null) texto = `Antes: ${formatar(anterior)} · sem resultado atual`;
  else {
    const diferenca = atual - anterior;
    if (Math.abs(diferenca) < 0.0001) texto = `Antes: ${formatar(anterior)} · sem variação`;
    else {
      const sinal = diferenca > 0 ? "+" : "−";
      const delta = tipo === "percentual"
        ? `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(Math.abs(diferenca))} p.p.`
        : formatar(Math.abs(diferenca));
      texto = `Antes: ${formatar(anterior)} · ${sinal}${delta}`;
    }
  }
  return <p className="mt-2 text-[11px] leading-relaxed text-muted">{texto}</p>;
}

function CartaoKpi({
  titulo,
  valor,
  comparacao,
  children,
}: {
  titulo: string;
  valor: ReactNode;
  comparacao: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="min-h-[146px] rounded-lg border border-line bg-bg-card p-5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
      <p className="label-secao">{titulo}</p>
      <div className="num mt-3 font-display text-[25px] font-bold tracking-tight">{valor}</div>
      {children}
      {comparacao}
    </article>
  );
}

function TabelaDesempenho({
  titulo,
  primeiraColuna,
  linhas,
  anuncios = false,
}: {
  titulo: string;
  primeiraColuna: string;
  linhas: ReturnType<typeof agruparDesempenho>;
  anuncios?: boolean;
}) {
  return (
    <Bloco titulo={titulo}>
      <Tabela
        colunas={[primeiraColuna, "Leads", "% contatados", "Reuniões", "Ganhos", "Tempo médio até a ligação"]}
        vazio={!linhas.length}
      >
        {linhas.map((linha) => (
          <tr key={linha.nome}>
            <td className="min-w-[220px]">
              <p className="font-semibold text-text">{linha.nome}</p>
              {anuncios && <p className="mt-1 text-[11px] text-dim">{linha.campanha || "Sem campanha identificada"}</p>}
            </td>
            <td className="num">{linha.leads}</td>
            <td className="num">{formatarPercentual(linha.percentualContatados)}</td>
            <td className="num">{linha.reunioes}</td>
            <td className="num">{linha.ganhos}</td>
            <td className="num whitespace-nowrap">{formatarDuracao(linha.tempoMedio)}</td>
          </tr>
        ))}
      </Tabela>
    </Bloco>
  );
}

const tooltipEstilo = {
  background: "var(--bg-card)",
  border: "1px solid var(--line)",
  borderRadius: 6,
  color: "var(--text)",
};

export function AnaliseFollowUp({ empresa, empresas }: { empresa: Empresa; empresas: Empresa[] }) {
  const metricas = useMetricas(empresa);
  const passos = useTabela("cadencia_passos_lustro");
  const { periodo } = usePeriodo();
  const [empresaFiltro, setEmpresaFiltro] = useState("");
  const [somenteComercial, setSomenteComercial] = useState(false);

  useEffect(() => setEmpresaFiltro(""), [empresa.id]);

  const empresaAnaliseId = empresa.consolidadora ? empresaFiltro || null : empresa.id;
  const anterior = useMemo(() => periodoAnterior(periodo), [periodo]);
  const atuais = useMemo(() => filtrarLeadsAnalise(metricas.dados, {
    inicio: periodo.inicio,
    fim: periodo.fim,
    empresaId: empresaAnaliseId,
    somenteComercial,
  }), [metricas.dados, periodo.inicio, periodo.fim, empresaAnaliseId, somenteComercial]);
  const anteriores = useMemo(() => filtrarLeadsAnalise(metricas.dados, {
    inicio: anterior.inicio,
    fim: anterior.fim,
    empresaId: empresaAnaliseId,
    somenteComercial,
  }), [metricas.dados, anterior.inicio, anterior.fim, empresaAnaliseId, somenteComercial]);
  const resumo = useMemo(() => resumirFollowUp(atuais), [atuais]);
  const resumoAnterior = useMemo(() => resumirFollowUp(anteriores), [anteriores]);
  const temComparacao = anterior.inicio !== null;
  const empresaNome = empresa.consolidadora
    ? empresas.find((item) => item.id === empresaFiltro)?.nome ?? "Todas as empresas"
    : empresa.nome;

  const titulosPassos = useMemo(() => {
    const titulos = new Map<number, string>();
    for (const passo of passos.dados) {
      if (!titulos.has(passo.ordem)) titulos.set(passo.ordem, passo.titulo);
    }
    return titulos;
  }, [passos.dados]);
  const respostas = respostasPorPasso(atuais).map((item) => ({
    ...item,
    nome: `${item.passo} · ${titulosPassos.get(item.passo) ?? `Passo ${item.passo}`}`,
  }));
  const funil = funilFollowUp(resumo);
  const maiorFunil = Math.max(...funil.map((etapa) => etapa.quantidade), 1);
  const diaria = serieDiaria(atuais, periodo);
  const faixas = ligacoesPorFaixa(atuais);

  return (
    <Estado fontes={[metricas, passos]}>
      <Cabecalho
        titulo="Análise de follow up"
        descricao={`Leads recebidos em ${periodo.rotulo.toLowerCase()} · ${empresaNome}. Testes sempre excluídos; reuniões e ganhos consideram o momento atual desses leads.`}
      />

      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-bg-card px-5 py-4">
        <div className="flex min-w-[240px] flex-1 items-center gap-3">
          {empresa.consolidadora && (
            <div className="w-full max-w-[250px]">
              <p className="label-secao mb-2">Empresa da análise</p>
              <Escolha
                valor={empresaFiltro}
                aoMudar={setEmpresaFiltro}
                opcoes={empresas.filter((item) => !item.consolidadora)}
                todos="Todas as empresas"
              />
            </div>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={somenteComercial}
          onClick={() => setSomenteComercial((valor) => !valor)}
          className="flex items-center gap-3 text-left"
        >
          <span className={cn("relative h-5 w-9 rounded-full transition-colors", somenteComercial ? "bg-red" : "bg-line")}>
            <span className={cn("absolute top-0.5 size-4 rounded-full bg-text transition-transform", somenteComercial ? "translate-x-[18px]" : "translate-x-0.5")} />
          </span>
          <span>
            <span className="block text-[12px] font-semibold">Só leads em horário comercial</span>
            <span className="block text-[11px] text-muted">Recebidos entre 8h e 20h em Fortaleza</span>
          </span>
        </button>
      </section>

      {!atuais.length ? (
        <Vazio
          titulo="Nenhum lead neste recorte"
          frase="Não há leads recebidos no período com os filtros escolhidos. Amplie o período, troque a empresa ou desative o filtro de horário comercial."
        />
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CartaoKpi
              titulo="Leads recebidos"
              valor={resumo.leads}
              comparacao={<Comparacao atual={resumo.leads} anterior={resumoAnterior.leads} disponivel={temComparacao} />}
            />
            <CartaoKpi
              titulo="Tempo médio até a 1ª ligação"
              valor={formatarDuracao(resumo.tempoMedio)}
              comparacao={<Comparacao atual={resumo.tempoMedio} anterior={resumoAnterior.tempoMedio} tipo="tempo" disponivel={temComparacao} />}
            >
              <p className="mt-1 text-[12px] text-muted">Mediana: {formatarDuracao(resumo.tempoMediano)}</p>
            </CartaoKpi>
            <CartaoKpi
              titulo="Ligados em até 5 minutos"
              valor={formatarPercentual(resumo.percentualAte5)}
              comparacao={<Comparacao atual={resumo.percentualAte5} anterior={resumoAnterior.percentualAte5} tipo="percentual" disponivel={temComparacao} />}
            >
              <p className="mt-1 text-[12px] text-muted">{resumo.ligadosAte5} de {resumo.leads} leads recebidos</p>
            </CartaoKpi>
            <CartaoKpi
              titulo="Leads nunca ligados"
              valor={<>{resumo.nuncaLigados} <span className="text-[16px] font-medium text-muted">({formatarPercentual(resumo.percentualNuncaLigados)})</span></>}
              comparacao={<Comparacao atual={resumo.nuncaLigados} anterior={resumoAnterior.nuncaLigados} disponivel={temComparacao} />}
            />
            <CartaoKpi
              titulo="Taxa de atendimento das ligações"
              valor={formatarPercentual(resumo.taxaAtendimento)}
              comparacao={<Comparacao atual={resumo.taxaAtendimento} anterior={resumoAnterior.taxaAtendimento} tipo="percentual" disponivel={temComparacao} />}
            >
              <p className="mt-1 text-[12px] text-muted">{resumo.ligacoesAtendidas} atendidas de {resumo.totalLigacoes} ligações</p>
            </CartaoKpi>
            <CartaoKpi
              titulo="Leads contatados"
              valor={formatarPercentual(resumo.percentualContatados)}
              comparacao={<Comparacao atual={resumo.percentualContatados} anterior={resumoAnterior.percentualContatados} tipo="percentual" disponivel={temComparacao} />}
            >
              <p className="mt-1 text-[12px] text-muted">{resumo.contatados} leads com primeiro contato</p>
            </CartaoKpi>
            <CartaoKpi
              titulo="Lead → reunião"
              valor={formatarPercentual(resumo.percentualReuniao)}
              comparacao={<Comparacao atual={resumo.percentualReuniao} anterior={resumoAnterior.percentualReuniao} tipo="percentual" disponivel={temComparacao} />}
            >
              <p className="mt-1 text-[12px] text-muted">{resumo.reunioes} leads com reunião</p>
            </CartaoKpi>
            <article className="min-h-[146px] rounded-lg border border-line bg-bg-card p-5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
              <p className="label-secao">Reunião → realizada → ganho</p>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-muted">Realizada</p>
                  <p className="num font-display text-[22px] font-bold">{formatarPercentual(resumo.percentualRealizada)}</p>
                  <Comparacao atual={resumo.percentualRealizada} anterior={resumoAnterior.percentualRealizada} tipo="percentual" disponivel={temComparacao} />
                </div>
                <div>
                  <p className="text-[10px] text-muted">Ganho</p>
                  <p className="num font-display text-[22px] font-bold">{formatarPercentual(resumo.percentualGanho)}</p>
                  <Comparacao atual={resumo.percentualGanho} anterior={resumoAnterior.percentualGanho} tipo="percentual" disponivel={temComparacao} />
                </div>
              </div>
            </article>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Bloco titulo="Em qual passo os leads respondem">
              <div className="h-[330px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={respostas} layout="vertical" margin={{ left: 8, right: 20 }}>
                    <CartesianGrid stroke="var(--line-soft)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} stroke="var(--dim)" fontSize={11} />
                    <YAxis type="category" dataKey="nome" width={150} stroke="var(--dim)" fontSize={10} tick={{ fill: "var(--muted)" }} />
                    <Tooltip contentStyle={tooltipEstilo} formatter={(valor: number) => [`${valor} leads`, "Respostas"]} />
                    <Bar dataKey="quantidade" fill="var(--red)" radius={[0, 4, 4, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Bloco>

            <Bloco titulo="Funil de follow up e vendas">
              <div className="space-y-4 py-2">
                {funil.map((etapa, indice) => (
                  <div key={etapa.nome} className="grid grid-cols-[120px_1fr_64px] items-center gap-3 max-sm:grid-cols-[92px_1fr_50px]">
                    <div>
                      <p className="text-[12px] font-semibold">{etapa.nome}</p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {indice === 0 ? "Base do funil" : `${formatarPercentual(etapa.conversao)} da etapa anterior`}
                      </p>
                    </div>
                    <div className="h-7 overflow-hidden rounded-[4px] bg-bg-soft">
                      <div
                        className="h-full rounded-[4px] bg-red transition-[width]"
                        style={{ width: `${etapa.quantidade ? Math.max(3, (etapa.quantidade / maiorFunil) * 100) : 0}%`, opacity: 1 - indice * 0.09 }}
                      />
                    </div>
                    <span className="num text-right text-[16px] font-bold">{etapa.quantidade}</span>
                  </div>
                ))}
              </div>
            </Bloco>
          </div>

          <Bloco titulo="Leads por dia e tempo médio até a 1ª ligação">
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={diaria} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid stroke="var(--line-soft)" vertical={false} />
                  <XAxis dataKey="rotulo" stroke="var(--dim)" fontSize={10} interval={Math.max(0, Math.ceil(diaria.length / 12) - 1)} />
                  <YAxis yAxisId="leads" allowDecimals={false} stroke="var(--dim)" fontSize={11} width={32} />
                  <YAxis yAxisId="tempo" orientation="right" stroke="var(--dim)" fontSize={10} width={68} tickFormatter={(valor: number) => formatarDuracao(valor)} />
                  <Tooltip
                    contentStyle={tooltipEstilo}
                    formatter={(valor: number, nome: string) => nome === "Tempo médio" ? [formatarDuracao(valor), nome] : [valor, nome]}
                  />
                  <Line yAxisId="leads" type="monotone" dataKey="leads" name="Leads" stroke="var(--red)" strokeWidth={2} dot={diaria.length <= 62 ? { r: 2, strokeWidth: 0 } : false} activeDot={{ r: 4 }} />
                  <Line yAxisId="tempo" type="monotone" dataKey="tempoMedio" name="Tempo médio" stroke="var(--ok)" strokeWidth={2} dot={diaria.length <= 62 ? { r: 2, strokeWidth: 0 } : false} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex justify-center gap-5 text-[11px] text-muted">
              <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-red" />Leads</span>
              <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-ok" />Tempo médio</span>
            </div>
          </Bloco>

          <Bloco titulo="Tempo até a 1ª ligação por faixa">
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={faixas} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid stroke="var(--line-soft)" vertical={false} />
                  <XAxis dataKey="faixa" stroke="var(--dim)" fontSize={10} interval={0} tick={{ fill: "var(--muted)" }} />
                  <YAxis allowDecimals={false} stroke="var(--dim)" fontSize={11} width={32} />
                  <Tooltip contentStyle={tooltipEstilo} formatter={(valor: number) => [`${valor} leads`, "Quantidade"]} />
                  <Bar dataKey="quantidade" fill="var(--red)" radius={[4, 4, 0, 0]} maxBarSize={70} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Bloco>

          <TabelaDesempenho titulo="Desempenho por anúncio" primeiraColuna="Anúncio / campanha" linhas={agruparDesempenho(atuais, "ad_name")} anuncios />
          <TabelaDesempenho titulo="Desempenho por segmento" primeiraColuna="Segmento" linhas={agruparDesempenho(atuais, "segmento")} />
          <TabelaDesempenho titulo="Desempenho por origem" primeiraColuna="Origem (UTM source)" linhas={agruparDesempenho(atuais, "utm_source")} />
        </>
      )}
    </Estado>
  );
}
