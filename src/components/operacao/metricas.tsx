
import { usePeriodo } from "@/lib/usar-periodo";
import { dinheiro, noPeriodo, percentual, resumir } from "@/lib/operacao";
import { useEmpresaId, useEmpresas } from "@/lib/empresa";
import {
  TODAS_AS_EMPRESAS,
  escolherFunil,
  filtrarLeadsBase,
  funisDaEmpresa,
  lerFunilSalvo,
  lerOcultarTestes,
} from "@/lib/crm/pipeline";
import { Cabecalho, Cards, Estado, Tabela, useTabela } from "./base";

const ORDEM_VINCULOS = ["lead_id", "etiqueta_id"];

export function Metricas({ compacto = false }: { compacto?: boolean }) {
  const leads = useTabela("leads_lustro"),
    reunioes = useTabela("reunioes_lustro"),
    etapas = useTabela("etapas_lustro"),
    closers = useTabela("closers_lustro"),
    midia = useTabela("investimento_midia_lustro"),
    etiquetas = useTabela("etiquetas_lustro"),
    vinculos = useTabela("lead_etiquetas_lustro", ORDEM_VINCULOS),
    funis = useTabela("funis_lustro");
  const { periodo: p } = usePeriodo();
  const empresaId = useEmpresaId();
  const { lista } = useEmpresas();
  const empresa = lista.find((item) => item.id === empresaId);
  const funilId = empresa
    ? escolherFunil(empresa, funis.dados, lerFunilSalvo(empresa.id))
    : TODAS_AS_EMPRESAS;
  const funisDisponiveis = empresa ? funisDaEmpresa(funis.dados, empresa) : [];
  const funisSelecionados =
    empresa?.consolidadora && funilId === TODAS_AS_EMPRESAS
      ? funisDisponiveis
      : funisDisponiveis.filter((funil) => funil.id === funilId);
  const funilIds = new Set(funisSelecionados.map((funil) => funil.id));
  const organizacaoFunil =
    funisSelecionados.length === 1 ? funisSelecionados[0]?.organizacao_id : null;
  const etiquetasPorLead = new Map<string, string[]>();
  for (const vinculo of vinculos.dados) {
    etiquetasPorLead.set(vinculo.lead_id, [
      ...(etiquetasPorLead.get(vinculo.lead_id) ?? []),
      vinculo.etiqueta_id,
    ]);
  }
  const ocultarTestes = lerOcultarTestes();
  const ls = filtrarLeadsBase(
    leads.dados.map((lead) => ({
      ...lead,
      etiquetas: etiquetasPorLead.get(lead.id) ?? [],
    })),
    {
      empresaId: empresa ? (empresa.consolidadora ? null : empresa.id) : undefined,
      funilIds: empresa ? funilIds : undefined,
      inicio: p.inicio,
      fim: p.fim,
      ocultarTestes,
      etiquetas: etiquetas.dados,
    },
  );
  const idsLeads = new Set(ls.map((lead) => lead.id));
  const rs = reunioes.dados.filter(
    (reuniao) =>
      reuniao.lead_id &&
      idsLeads.has(reuniao.lead_id) &&
      noPeriodo(reuniao.inicio, p.inicio, p.fim),
  );
  const vendasPeriodo = ls;
  const s = resumir(ls, rs, etapas.dados);
  const closersFiltrados = closers.dados.filter(
    (closer) => !organizacaoFunil || closer.organizacao_id === organizacaoFunil,
  );
  const investimento = midia.dados
    .filter(
      (m) =>
        (!organizacaoFunil || m.organizacao_id === organizacaoFunil) &&
        noPeriodo(m.data, p.inicio, p.fim),
    )
    .reduce((a, m) => a + m.valor, 0);
  const custo = (n: number) =>
    n ? dinheiro(investimento / n) : "Não disponível";
  return (
    <Estado fontes={[leads, reunioes, etapas, closers, midia, etiquetas, vinculos, funis]}>
      {!compacto && (
        <Cabecalho
          titulo="Métricas comerciais"
          descricao={`Período: ${p.rotulo}. ${funisSelecionados.length === 1 ? funisSelecionados[0]?.nome : "Todas as empresas"}. Leads e vendas por recebimento; reuniões por início. Testes ${ocultarTestes ? "ocultos" : "visíveis"}.`}
        />
      )}
      <Cards
        itens={[
          { titulo: "Leads recebidos", valor: s.leads },
          {
            titulo: "Reuniões agendadas",
            valor: s.agendadas,
            detalhe: "Todas as não canceladas no período",
          },
          { titulo: "Vendas fechadas", valor: s.vendas },
          { titulo: "Faturamento fechado", valor: dinheiro(s.faturamento) },
        ]}
      />
      {compacto ? (
        <p className="mb-6 text-xs text-muted">
          Período: {p.rotulo}. {funisSelecionados.length === 1 ? funisSelecionados[0]?.nome : "Todas as empresas"}.
          Leads e vendas por recebimento; testes {ocultarTestes ? "ocultos" : "visíveis"}.
        </p>
      ) : (
        <>
          <Cards
            itens={[
              { titulo: "Realizadas", valor: s.realizadas },
              { titulo: "No show", valor: s.noShow },
              { titulo: "Não fechou", valor: s.perdidos },
              {
                titulo: "Em fechamento",
                valor: ls.filter(
                  (l) =>
                    etapas.dados.find((e) => e.id === l.etapa_id)?.chave ===
                    "reuniao_realizada",
                ).length,
              },
            ]}
          />
          <p className="label-secao mb-3">
            Custos de aquisição / Investimento {dinheiro(investimento)}
          </p>
          <Cards
            itens={[
              {
                titulo: "CPO",
                valor: custo(s.agendadas),
                detalhe: "Investimento / reuniões agendadas",
              },
              {
                titulo: "CPRR",
                valor: custo(s.realizadas),
                detalhe: "Investimento / reuniões realizadas",
              },
              {
                titulo: "CPA",
                valor: custo(s.vendas),
                detalhe: "Investimento / vendas",
              },
              {
                titulo: "Ticket médio",
                valor: s.vendas
                  ? dinheiro(s.faturamento / s.vendas)
                  : "Não disponível",
                detalhe: `${s.vendas} vendas no período`,
              },
            ]}
          />
          <Cards
            itens={[
              {
                titulo: "Lead para agendou",
                valor: percentual(
                  new Set(
                    rs
                      .filter(
                        (r) =>
                          r.status !== "cancelada" &&
                          ls.some((l) => l.id === r.lead_id),
                      )
                      .map((r) => r.lead_id),
                  ).size,
                  ls.length,
                ),
                detalhe:
                  "Leads recebidos no período com reunião no período / leads",
              },
              {
                titulo: "Taxa de show",
                valor: percentual(s.realizadas, s.realizadas + s.noShow),
                detalhe: `${s.realizadas} / ${s.realizadas + s.noShow}`,
              },
              {
                titulo: "Realizada para venda",
                valor: percentual(s.vendas, s.realizadas),
                detalhe: `${s.vendas} / ${s.realizadas}`,
              },
              {
                titulo: "Fechamento",
                valor: percentual(s.vendas, s.vendas + s.perdidos),
                detalhe: `${s.vendas} / ${s.vendas + s.perdidos}`,
              },
            ]}
          />
          <h2 className="label-secao mb-3">Comparativo por closer</h2>
          <Tabela
            colunas={[
              "Closer",
              "Agendadas",
              "Realizadas",
              "No show",
              "Vendas",
              "Não fechou",
              "Show",
              "Conversão",
              "Fechamento",
              "Faturamento",
            ]}
            vazio={!closersFiltrados.length}
          >
            {closersFiltrados.map((c) => {
              const a = resumir(
                vendasPeriodo.filter((l) => l.closer_id === c.id),
                rs.filter((r) => r.closer_id === c.id),
                etapas.dados,
              );
              return (
                <tr key={c.id}>
                  <td>{c.nome}</td>
                  <td>{a.agendadas}</td>
                  <td>{a.realizadas}</td>
                  <td>{a.noShow}</td>
                  <td>{a.vendas}</td>
                  <td>{a.perdidos}</td>
                  <td>{percentual(a.realizadas, a.realizadas + a.noShow)}</td>
                  <td>{percentual(a.vendas, a.realizadas)}</td>
                  <td>{percentual(a.vendas, a.vendas + a.perdidos)}</td>
                  <td>{dinheiro(a.faturamento)}</td>
                </tr>
              );
            })}
          </Tabela>
          <h2 className="label-secao mb-3 mt-8">Desempenho por anúncio</h2>
          <p className="mb-3 text-xs text-muted">
            CPA disponível quando o investimento pertence a uma campanha com
            apenas este anúncio identificado. Campanhas com vários anúncios
            precisam de investimento discriminado por anúncio.
          </p>
          <Tabela
            colunas={[
              "Anúncio",
              "Leads",
              "Reuniões",
              "Vendas",
              "Faturamento",
              "CPA",
            ]}
            vazio={!ls.length}
          >
            {[...new Set(ls.map((l) => l.ad_name || "Sem anúncio"))].map(
              (nome) => {
                const grupo = ls.filter(
                  (l) => (l.ad_name || "Sem anúncio") === nome,
                );
                const ids = new Set(grupo.map((l) => l.id));
                const a = resumir(
                  vendasPeriodo.filter((l) => ids.has(l.id)),
                  rs.filter((r) => r.lead_id && ids.has(r.lead_id)),
                  etapas.dados,
                );
                const campanhas = new Set(
                  grupo.map((l) => l.campaign_name).filter(Boolean),
                );
                const gasto = midia.dados.filter(
                  (m) =>
                    m.campanha &&
                    campanhas.has(m.campanha) &&
                    noPeriodo(m.data, p.inicio, p.fim),
                );
                const atribuivel = campanhas.size > 0 && !leads.dados.some(l =>
                  l.campaign_name && campanhas.has(l.campaign_name) && (l.ad_name || "Sem anúncio") !== nome
                );
                return (
                  <tr key={nome}>
                    <td>{nome}</td>
                    <td>{grupo.length}</td>
                    <td>{a.agendadas}</td>
                    <td>{a.vendas}</td>
                    <td>{dinheiro(a.faturamento)}</td>
                    <td>
                      {atribuivel && gasto.length && a.vendas
                        ? dinheiro(
                            gasto.reduce((s, m) => s + m.valor, 0) / a.vendas,
                          )
                        : "Não disponível"}
                    </td>
                  </tr>
                );
              },
            )}
          </Tabela>
        </>
      )}
    </Estado>
  );
}
