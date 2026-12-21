import { useEffect, useMemo, useState } from "react";
import { Info, Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dinheiro, hoje } from "@/lib/operacao";
import { useEmpresas } from "@/lib/empresa";
import { Link } from "@/lib/navegar";
import { Entrada } from "@/components/ui/campo";
import { Botao } from "@/components/ui/botao";
import { Dialogo } from "@/components/ui/dialogo";
import { Cabecalho, Escolha, Estado, erroMensagem, useTabela } from "./base";
import {
  CATEGORIAS_PADRAO,
  INDICADORES,
  carregarFunil,
  limitesDoMes,
  noIntervalo,
  porCategoria,
  ritmoDoMes,
  semanasDoMes,
  taxa,
  totalizar,
  type IdIndicador,
  type LinhaFunil,
  type Totais,
} from "@/lib/crm/funil-comercial";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
const numero = (n: number, casas = 0) => n.toLocaleString("pt-BR", { maximumFractionDigits: casas, minimumFractionDigits: 0 });
const pctTexto = (n: number | null) => (n == null ? "—" : `${numero(n, 1)}%`);

function formatar(id: IdIndicador, v: number) {
  return INDICADORES.find((i) => i.id === id && "moeda" in i && i.moeda) ? dinheiro(v) : numero(v, v % 1 ? 1 : 0);
}

export function MetasComerciais() {
  const [mes, setMes] = useState(() => hoje().slice(0, 7));
  const metas = useTabela("metas_lustro");
  const midia = useTabela("investimento_midia_lustro");
  const faixas = useTabela("scoring_faixas_lustro");
  const { atual, operacionais } = useEmpresas();
  const consolidada = Boolean(atual?.consolidadora);
  const [linhas, setLinhas] = useState<LinhaFunil[] | null>(null);
  const [erroFunil, setErroFunil] = useState("");
  const [versao, setVersao] = useState(0);
  const [editando, setEditando] = useState(false);

  const { inicio, fim, dias } = limitesDoMes(mes);
  useEffect(() => {
    let vivo = true;
    setLinhas(null);
    setErroFunil("");
    carregarFunil(inicio, fim)
      .then((l) => vivo && setLinhas(l))
      .catch((e: unknown) => vivo && setErroFunil(erroMensagem(e)));
    return () => {
      vivo = false;
    };
  }, [inicio, fim, versao]);

  const investimentoEntre = (a: string, b: string) =>
    midia.dados.filter((m) => noIntervalo(m.data, a, b)).reduce((s, m) => s + Number(m.valor), 0);

  const metaDe = (id: IdIndicador) => {
    const doMes = metas.dados.filter(
      (m) => m.area === "comercial" && m.periodo === `${mes}-01` && m.indicador === id && m.closer_id === null,
    );
    return doMes.length ? doMes.reduce((s, m) => s + Number(m.alvo), 0) : null;
  };

  const totais = useMemo(() => (linhas ? totalizar(linhas, investimentoEntre(inicio, fim)) : null), [linhas, midia.dados, inicio, fim]); // eslint-disable-line react-hooks/exhaustive-deps
  const ritmo = ritmoDoMes(mes, hoje());
  const semanas = semanasDoMes(mes);
  const categorias = faixas.dados.length ? [...faixas.dados].sort((a, b) => a.categoria.localeCompare(b.categoria)).map((f) => f.categoria) : CATEGORIAS_PADRAO;

  const fontes = [metas, midia, faixas];
  return (
    <Estado fontes={fontes}>
      <Cabecalho
        titulo="Metas comerciais"
        descricao="Defina as metas do mês e acompanhe o funil com os números reais do CRM: cada lead conta uma vez em cada etapa que alcançou, na data em que chegou nela. Leads na etapa Troll ou com etiqueta Teste ficam de fora."
      >
        <Entrada aria-label="Mês das metas" type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className="w-44" />
        <Botao variante="primario" onClick={() => setEditando(true)}>
          <Pencil /> Definir metas
        </Botao>
      </Cabecalho>

      {consolidada ? (
        <p className="mb-5 flex items-start gap-2 rounded-lg border border-line bg-bg-soft px-4 py-3 text-[12px] text-muted">
          <Info className="mt-0.5 size-4 shrink-0" />
          Você está na visão do Grupo GG: os números e as metas somam todas as empresas. Em "Definir metas" você escolhe de qual empresa é a meta.
        </p>
      ) : null}

      {erroFunil ? (
        <div className="rounded-lg border border-line bg-bg-card p-6 text-sm">
          <p className="text-red">Não foi possível calcular o funil: {erroFunil}</p>
          <Botao className="mt-3" tamanho="sm" onClick={() => setVersao((v) => v + 1)}>Tentar novamente</Botao>
        </div>
      ) : !linhas || !totais ? (
        <p className="py-16 text-center text-sm text-muted" role="status">Calculando o funil do mês...</p>
      ) : (
        <div className="space-y-6">
          <section className="rounded-lg border border-line bg-bg-card p-5">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label-secao">Total do mês</p>
                <h2 className="mt-1 font-display text-[18px] font-bold capitalize">{nomeMes(mes)}</h2>
              </div>
              {ritmo > 0 && ritmo < 100 ? (
                <p className="flex items-center gap-2 text-[12px] text-muted">
                  <span className="inline-block h-3 w-0.5 bg-text" /> Ritmo esperado hoje: {numero(ritmo)}% do mês
                </p>
              ) : null}
            </div>
            <div className="space-y-4">
              {INDICADORES.map((i) => (
                <BarraMeta key={i.id} id={i.id} nome={i.nome} ajuda={i.ajuda} realizado={totais[i.id]} meta={metaDe(i.id)} ritmo={ritmo} />
              ))}
            </div>
            {totais.investimento === 0 ? (
              <p className="mt-4 text-[12px] text-muted">
                Nenhum investimento lançado neste mês. Lance o valor gasto em anúncios em{" "}
                <Link href="/marketing" className="text-red underline-offset-2 hover:underline">Marketing</Link> para ver o custo por lead e por venda.
              </p>
            ) : null}
          </section>

          <FunilDoMes totais={totais} />

          <section className="rounded-lg border border-line bg-bg-card p-5">
            <p className="label-secao">Funil semana a semana</p>
            <p className="mt-1 mb-5 text-[12px] text-muted">A meta de cada semana é a meta do mês dividida pelos dias: semanas de 7 dias recebem 7/{dias} da meta.</p>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {semanas.map((s) => {
                const t = totalizar(linhas.filter((l) => noIntervalo(l.dia, s.inicio, s.fim)), investimentoEntre(s.inicio, s.fim));
                const agora = noIntervalo(hoje(), s.inicio, s.fim);
                return (
                  <div key={s.numero} className={`rounded-lg border p-4 ${agora ? "border-red" : "border-line"} bg-bg-soft`}>
                    <div className="mb-3 flex items-baseline justify-between">
                      <h3 className="font-bold">Semana {s.numero}</h3>
                      <span className="text-[11px] text-muted">{s.rotulo}{agora ? " · atual" : ""}</span>
                    </div>
                    <div className="space-y-2.5">
                      {INDICADORES.map((i) => {
                        const m = metaDe(i.id);
                        return <BarraMeta key={i.id} id={i.id} nome={i.nome} realizado={t[i.id]} meta={m == null ? null : (m * s.dias) / dias} compacta />;
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <LeadsPorCategoria linhasMes={linhas} categorias={categorias} cores={Object.fromEntries(faixas.dados.map((f) => [f.categoria, f.cor]))} />
        </div>
      )}

      <Dialogo aberto={editando} aoFechar={() => setEditando(false)} titulo={`Metas de ${nomeMes(mes)}`} descricao="Deixe em branco o que não tiver meta. As metas semanais são calculadas sozinhas." largura={520}>
        {editando ? (
          <FormMetas
            mes={mes}
            metas={metas.dados}
            empresas={consolidada ? operacionais : []}
            empresaInicial={consolidada ? (operacionais.find((e) => e.slug === "voatech")?.id ?? operacionais[0]?.id ?? "") : (atual?.id ?? "")}
            aoSalvar={() => {
              metas.recarregar();
              setEditando(false);
            }}
          />
        ) : null}
      </Dialogo>
    </Estado>
  );
}

function BarraMeta({ id, nome, ajuda, realizado, meta, ritmo, compacta = false }: { id: IdIndicador; nome: string; ajuda?: string; realizado: number; meta: number | null; ritmo?: number; compacta?: boolean }) {
  const inverso = id === "investimento";
  const pct = meta && meta > 0 ? (realizado / meta) * 100 : null;
  const noRitmo = pct == null ? null : inverso ? pct <= Math.max(ritmo ?? 100, 1) + 5 : ritmo == null ? pct >= 100 : pct >= ritmo;
  const cor = pct == null ? "bg-line-forte" : pct >= 100 && !inverso ? "bg-ok" : noRitmo ? "bg-red" : inverso ? "bg-perigo" : "bg-warn";
  const metaTexto = meta == null ? "sem meta" : `meta ${formatar(id, compacta && id !== "faturamento" && id !== "investimento" ? Math.round(meta * 10) / 10 : meta)}`;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className={compacta ? "text-[12px] text-muted" : "text-[13px] font-semibold"} title={ajuda}>{nome}</span>
        <span className={compacta ? "text-[12px]" : "text-[13px]"}>
          <b className="num">{formatar(id, realizado)}</b>
          <span className="text-muted"> / {metaTexto}{pct != null ? ` · ${numero(pct)}%` : ""}</span>
        </span>
      </div>
      <div className={`relative mt-1.5 overflow-hidden rounded-full bg-line-soft ${compacta ? "h-1.5" : "h-3"}`} role="progressbar" aria-label={nome} aria-valuenow={Math.round(Math.min(100, pct ?? 0))} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-[width] duration-500 ${cor}`} style={{ width: `${Math.min(100, pct ?? (realizado > 0 ? 100 : 0))}%`, opacity: pct == null ? 0.35 : 1 }} />
        {!compacta && ritmo != null && ritmo > 0 && ritmo < 100 && meta ? <span className="absolute top-0 h-full w-0.5 bg-text/80" style={{ left: `${ritmo}%` }} /> : null}
      </div>
      {!compacta && ajuda ? <p className="mt-1 text-[11px] text-dim">{ajuda}</p> : null}
    </div>
  );
}

function FunilDoMes({ totais }: { totais: Totais }) {
  const etapas: { id: IdIndicador; nome: string }[] = [
    { id: "leads", nome: "Leads" },
    { id: "contatos", nome: "Contatados" },
    { id: "reunioes_agendadas", nome: "Reuniões agendadas" },
    { id: "reunioes_realizadas", nome: "Reuniões realizadas" },
    { id: "vendas", nome: "Vendas" },
  ];
  const topo = Math.max(totais.leads, 1);
  const inv = totais.investimento;
  const custo = (n: number) => (inv > 0 && n > 0 ? dinheiro(inv / n) : "—");
  return (
    <section className="rounded-lg border border-line bg-bg-card p-5">
      <p className="label-secao">Funil do mês</p>
      <p className="mt-1 mb-5 text-[12px] text-muted">Quantos leads chegaram em cada etapa e a conversão de uma etapa para a próxima.</p>
      <div className="space-y-2">
        {etapas.map((e, i) => {
          const v = totais[e.id];
          const anterior = i > 0 ? totais[etapas[i - 1].id] : null;
          return (
            <div key={e.id} className="grid grid-cols-[120px_1fr] items-center gap-3 sm:grid-cols-[170px_1fr_110px]">
              <span className="text-[13px] text-muted">{e.nome}</span>
              <div className="h-8 rounded-[5px] bg-bg-soft">
                <div className="flex h-full min-w-[2.5rem] items-center rounded-[5px] bg-red/80 px-2.5 text-[13px] font-bold text-white" style={{ width: `${Math.max((v / topo) * 100, v > 0 ? 6 : 0)}%` }}>
                  {numero(v)}
                </div>
              </div>
              <span className="col-span-2 text-[12px] text-muted sm:col-span-1 sm:text-right">
                {anterior == null ? "100%" : `${pctTexto(taxa(v, anterior))} da etapa anterior`}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-5 grid gap-3 border-t border-line-soft pt-4 text-[13px] sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Lead → venda" valor={pctTexto(taxa(totais.vendas, totais.leads))} />
        <Indicador titulo="Ticket médio" valor={totais.vendas ? dinheiro(totais.faturamento / totais.vendas) : "—"} />
        <Indicador titulo="Custo por lead" valor={custo(totais.leads)} />
        <Indicador titulo="Custo por venda (CAC)" valor={custo(totais.vendas)} />
      </div>
    </section>
  );
}

function Indicador({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-dim">{titulo}</p>
      <p className="num mt-1 font-display text-[18px] font-bold">{valor}</p>
    </div>
  );
}

function LeadsPorCategoria({ linhasMes, categorias, cores }: { linhasMes: LinhaFunil[]; categorias: string[]; cores: Record<string, string> }) {
  const [visao, setVisao] = useState<"mes" | "base">("mes");
  const [base, setBase] = useState<LinhaFunil[] | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    if (visao !== "base" || base) return;
    carregarFunil("2000-01-01", hoje()).then(setBase).catch((e: unknown) => setErro(erroMensagem(e)));
  }, [visao, base]);
  const linhas = visao === "mes" ? linhasMes : base;
  const lista = linhas ? porCategoria(linhas, categorias) : [];
  const total = lista.reduce((s, c) => s + c.leads, 0);
  const maior = Math.max(1, ...lista.map((c) => c.leads));
  return (
    <section className="rounded-lg border border-line bg-bg-card p-5">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-secao">Leads por categoria</p>
          <p className="mt-1 text-[12px] text-muted">Quantos leads de cada categoria entraram e até onde cada categoria chegou no funil.</p>
        </div>
        <div className="flex rounded-[6px] border border-line p-0.5 text-[12px]" role="group" aria-label="Período da contagem">
          {(["mes", "base"] as const).map((v) => (
            <button key={v} type="button" onClick={() => setVisao(v)} className={`rounded-[5px] px-3 py-1.5 font-semibold transition-colors ${visao === v ? "bg-red text-white" : "text-muted hover:text-text"}`}>
              {v === "mes" ? "Leads do mês" : "Toda a base"}
            </button>
          ))}
        </div>
      </div>
      {erro ? <p className="text-sm text-red">{erro}</p> : !linhas ? <p className="py-6 text-center text-sm text-muted">Carregando a base...</p> : total === 0 ? <p className="py-6 text-center text-sm text-muted">Nenhum lead neste período.</p> : (
        <>
          <div className="mb-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {lista.map((c) => (
              <div key={c.categoria} className="rounded-lg border border-line bg-bg-soft p-3 text-center">
                <span className="mx-auto mb-2 grid size-7 place-items-center rounded-[5px] text-[13px] font-bold text-white" style={{ background: cores[c.categoria] ?? "var(--line-forte)" }}>
                  {c.categoria === "sem" ? "?" : c.categoria}
                </span>
                <p className="num font-display text-[22px] font-bold">{c.leads}</p>
                <p className="text-[11px] text-muted">{pctTexto(taxa(c.leads, total))} dos leads</p>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-[11px] text-muted">
                <tr>
                  <th className="py-2 font-semibold">Categoria</th>
                  <th className="py-2 font-semibold">Leads</th>
                  <th className="py-2 text-right font-semibold">Contatados</th>
                  <th className="py-2 text-right font-semibold">Reuniões agendadas</th>
                  <th className="py-2 text-right font-semibold">Reuniões realizadas</th>
                  <th className="py-2 text-right font-semibold">Vendas</th>
                  <th className="py-2 text-right font-semibold">Lead → venda</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {lista.map((c) => (
                  <tr key={c.categoria}>
                    <td className="py-2.5 font-semibold">{c.categoria === "sem" ? "Sem categoria" : `Categoria ${c.categoria}`}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-line-soft">
                          <div className="h-full rounded-full" style={{ width: `${(c.leads / maior) * 100}%`, background: cores[c.categoria] ?? "var(--line-forte)" }} />
                        </div>
                        <b className="num">{c.leads}</b>
                      </div>
                    </td>
                    <td className="num py-2.5 text-right">{c.contatos}</td>
                    <td className="num py-2.5 text-right">{c.reunioes_agendadas}</td>
                    <td className="num py-2.5 text-right">{c.reunioes_realizadas}</td>
                    <td className="num py-2.5 text-right">{c.vendas}</td>
                    <td className="num py-2.5 text-right">{pctTexto(taxa(c.vendas, c.leads))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-dim">
            {visao === "mes"
              ? "Leads: entraram no mês. As outras colunas contam quem chegou em cada etapa durante o mês, mesmo que tenha entrado antes."
              : "Toda a base: todos os leads já recebidos e até onde cada um chegou."}
          </p>
        </>
      )}
    </section>
  );
}

type MetaSalva = { id: string; alvo: number } | null;
type LinhaMeta = { id: string; area: string; periodo: string; indicador: string; alvo: number; closer_id: string | null; organizacao_id: string | null };

function FormMetas({ mes, metas, empresas, empresaInicial, aoSalvar }: { mes: string; metas: LinhaMeta[]; empresas: { id: string; nome: string }[]; empresaInicial: string; aoSalvar: () => void }) {
  const [empresa, setEmpresa] = useState(empresaInicial);
  const atuaisDa = (org: string): Record<string, MetaSalva> =>
    Object.fromEntries(
      INDICADORES.map((i) => [
        i.id,
        metas.find((m) => m.area === "comercial" && m.periodo === `${mes}-01` && m.indicador === i.id && m.closer_id === null && (!empresas.length || m.organizacao_id === org)) ?? null,
      ]),
    );
  const atuais = atuaisDa(empresa);
  const valoresDe = (a: Record<string, MetaSalva>) => Object.fromEntries(INDICADORES.map((i) => [i.id, a[i.id] ? String(a[i.id]?.alvo) : ""]));
  const [valores, setValores] = useState<Record<string, string>>(() => valoresDe(atuais));
  const [salvando, setSalvando] = useState(false);
  async function salvar() {
    setSalvando(true);
    const db = supabaseBrowser();
    try {
      for (const i of INDICADORES) {
        const bruto = valores[i.id]?.trim() ?? "";
        const atual = atuais[i.id];
        if (bruto === "") {
          if (atual) {
            const { error } = await db.from("metas_lustro").delete().eq("id", atual.id);
            if (error) throw error;
          }
          continue;
        }
        const alvo = Number(bruto.replace(",", "."));
        if (!Number.isFinite(alvo) || alvo < 0) throw new Error(`Meta inválida em ${i.nome}.`);
        if (atual) {
          if (Number(atual.alvo) === alvo) continue;
          const { error } = await db.from("metas_lustro").update({ alvo }).eq("id", atual.id);
          if (error) throw error;
        } else {
          const { error } = await db.from("metas_lustro").insert({ area: "comercial", periodo: `${mes}-01`, indicador: i.id, alvo, closer_id: null, ...(empresas.length ? { organizacao_id: empresa } : {}) });
          if (error) throw error;
        }
      }
      toast.success("Metas salvas.");
      aoSalvar();
    } catch (e) {
      toast.error(erroMensagem(e));
    } finally {
      setSalvando(false);
    }
  }
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void salvar(); }}>
      {empresas.length ? (
        <label className="mb-2 grid grid-cols-[1fr_200px] items-center gap-3 border-b border-line-soft pb-4">
          <span className="text-[13px] font-semibold">Empresa</span>
          <Escolha valor={empresa} aoMudar={(id) => { setEmpresa(id); setValores(valoresDe(atuaisDa(id))); }} opcoes={empresas} />
        </label>
      ) : null}
      {INDICADORES.map((i) => (
        <label key={i.id} className="grid grid-cols-[1fr_150px] items-center gap-3">
          <span>
            <span className="block text-[13px] font-semibold">{i.nome}{"moeda" in i && i.moeda ? " (R$)" : ""}</span>
            <span className="block text-[11px] text-dim">{i.id === "investimento" ? "Quanto pretende investir no mês." : i.ajuda}</span>
          </span>
          <Entrada aria-label={`Meta de ${i.nome}`} type="number" inputMode="decimal" min="0" step={"moeda" in i && i.moeda ? "0.01" : "1"} value={valores[i.id] ?? ""} onChange={(e) => setValores((v) => ({ ...v, [i.id]: e.target.value }))} placeholder="Sem meta" />
        </label>
      ))}
      <div className="flex justify-end pt-2">
        <Botao type="submit" variante="primario" disabled={salvando}>{salvando ? "Salvando..." : "Salvar metas"}</Botao>
      </div>
    </form>
  );
}
