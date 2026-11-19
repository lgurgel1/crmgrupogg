import { useState } from "react";
import { format, subMonths } from "date-fns";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro, exportar, hoje } from "@/lib/operacao";
import { useEmpresas } from "@/lib/empresa";
import { rateioFecha, totalDespesas } from "@/lib/financeiro-gg";
import { Botao } from "@/components/ui/botao";
import { AreaTexto, Campo, Entrada } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { Selecao } from "@/components/ui/selecao";
import { Cabecalho, Cards, Estado, Tabela, useSalvar, useTabela } from "@/components/operacao/base";
import { Bloco, PontoEmpresa, Selo, useIntervalo } from "./comum";

const CATEGORIAS = {
  fixa: ["Software", "CRM", "Ferramentas", "Contabilidade", "Salários", "Pró-labore", "Escritório", "Internet", "Assinaturas", "Prestadores recorrentes", "Outras"],
  variavel: ["Filmmaker", "Freelancer", "Captação audiovisual", "Anúncios", "Viagens", "Equipamentos", "Comissões", "Alimentação", "Impostos", "Serviços pontuais", "Outros"],
};
const vazio = { organizacao_id: "", natureza: "fixa", categoria: "Software", descricao: "", valor: "", data: hoje(), recorrente: false, responsavel: "", forma_pagamento: "", cliente_id: "", observacoes: "" };
const num = (v: string) => Number((v || "0").replace(",", ".")) || 0;

export function Despesas() {
  const despesas = useTabela("gg_despesas");
  const rateios = useTabela("gg_rateios");
  const clientes = useTabela("clientes_lustro");
  const { lista: empresas, atual, operacionais, grupo } = useEmpresas();
  const p = useIntervalo();
  const [aba, setAba] = useState<"" | "fixa" | "variavel">("");
  const [aberto, setAberto] = useState(false);
  const [f, setF] = useState(vazio);
  const [partes, setPartes] = useState<Record<string, string>>({});
  const { salvar, salvando } = useSalvar(() => { despesas.recarregar(); rateios.recarregar(); setAberto(false); });

  const empresa = (id: string) => empresas.find((e) => e.id === id);
  const consolidado = !atual || atual.consolidadora;
  const datas = Object.fromEntries(rateios.dados.map((r) => [r.despesa_id, r.data ?? ""]).filter(([, d]) => d));
  const tot = totalDespesas(despesas.dados, rateios.dados, p.inicio, p.fim, { id: atual?.id ?? "", consolidadora: consolidado }, datas);
  const noPeriodo = despesas.dados.filter((d) => d.data >= p.inicio && d.data <= p.fim);
  const lista = noPeriodo.filter((d) => !aba || d.natureza === aba).sort((a, b) => b.data.localeCompare(a.data));
  const rateiosDaEmpresa = consolidado ? [] : rateios.dados.filter((r) => r.organizacao_id === atual?.id && (!r.data || (r.data >= p.inicio && r.data <= p.fim)));
  const ehGrupo = !!grupo && f.organizacao_id === grupo.id;
  const somaPartes = operacionais.map((e) => num(partes[e.id] ?? ""));
  const rateioOk = !ehGrupo || rateioFecha(num(f.valor), somaPartes);

  function abrir() {
    setF({ ...vazio, organizacao_id: atual?.id ?? operacionais[0]?.id ?? "" });
    setPartes({});
    setAberto(true);
  }

  async function criar() {
    if (!f.descricao.trim() || !num(f.valor) || !rateioOk) return;
    await salvar(async () => {
      const db = supabaseBrowser();
      const { data, error } = await db.from("gg_despesas").insert({
        organizacao_id: f.organizacao_id, natureza: f.natureza, categoria: f.categoria, descricao: f.descricao.trim(), valor: num(f.valor),
        data: f.data, recorrente: f.recorrente, responsavel: f.responsavel || null, forma_pagamento: f.forma_pagamento || null,
        cliente_id: f.cliente_id || null, observacoes: f.observacoes || null,
      }).select().single();
      if (error || !data || !ehGrupo) return { error };
      return db.from("gg_rateios").insert(operacionais.map((e) => ({ despesa_id: data.id, organizacao_id: e.id, valor: num(partes[e.id] ?? ""), data: data.data })).filter((r) => r.valor > 0));
    });
  }

  async function pagar(id: string) {
    await salvar(() => supabaseBrowser().from("gg_despesas").update({ status: "pago", pago_em: hoje() }).eq("id", id));
  }

  /** Copia as despesas recorrentes do mês passado para este mês, sem duplicar (origem + data é única). */
  async function replicar() {
    const mes = hoje().slice(0, 7);
    const anterior = format(subMonths(new Date(`${mes}-15T12:00:00`), 1), "yyyy-MM");
    const modelos = despesas.dados.filter((d) => d.recorrente && d.data.startsWith(anterior) && d.status !== "cancelado");
    if (!modelos.length) { alert("Nenhuma despesa recorrente no mês passado para copiar."); return; }
    await salvar(async () => {
      const db = supabaseBrowser();
      for (const d of modelos) {
        const dia = d.data.slice(8, 10);
        const ultimo = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
        const nova = `${mes}-${String(Math.min(Number(dia), ultimo)).padStart(2, "0")}`;
        const origem = d.origem_id ?? d.id;
        if (despesas.dados.some((x) => (x.origem_id === origem || x.id === origem) && x.data === nova)) continue;
        const { data: criada, error } = await db.from("gg_despesas").insert({
          organizacao_id: d.organizacao_id, natureza: d.natureza, categoria: d.categoria, descricao: d.descricao, valor: d.valor, data: nova,
          recorrente: true, origem_id: origem, responsavel: d.responsavel, forma_pagamento: d.forma_pagamento, cliente_id: d.cliente_id,
        }).select().single();
        if (error) { if (error.code === "23505") continue; return { error }; }
        const partesAntigas = rateios.dados.filter((r) => r.despesa_id === d.id);
        if (criada && partesAntigas.length) {
          const r = await db.from("gg_rateios").insert(partesAntigas.map((x) => ({ despesa_id: criada.id, organizacao_id: x.organizacao_id, valor: x.valor, data: nova })));
          if (r.error) return r;
        }
      }
      return { error: null };
    });
  }

  return (
    <Estado fontes={[despesas, rateios, clientes]}>
      <Cabecalho titulo="Despesas" descricao={`Fixas e variáveis${consolidado ? ", cada despesa contada uma vez pelo valor original" : ", com a parte desta empresa nos rateios do grupo"}. Período: ${p.rotulo}.`}>
        <Botao onClick={replicar} disabled={salvando}>Copiar recorrentes do mês passado</Botao>
        <Botao onClick={() => exportar("despesas", lista.map((d) => ({ ...d, empresa: empresa(d.organizacao_id)?.nome })))}>Exportar CSV</Botao>
        <Botao variante="primario" onClick={abrir}>Nova despesa</Botao>
      </Cabecalho>

      <Cards itens={[
        { titulo: "Despesas fixas", valor: dinheiro(tot.fixas) },
        { titulo: "Despesas variáveis", valor: dinheiro(tot.variaveis) },
        { titulo: consolidado ? "Pendentes de pagamento" : "Rateio do grupo", valor: consolidado ? dinheiro(noPeriodo.filter((d) => d.status === "pendente").reduce((s, d) => s + d.valor, 0)) : dinheiro(tot.rateio) },
        { titulo: "Total", valor: dinheiro(tot.total), detalhe: "Fixas + variáveis" + (consolidado ? "" : " + rateio") },
      ]} />

      <Bloco titulo="Lançamentos" acao={
        <div className="flex gap-1">
          {([["", "Todas"], ["fixa", "Fixas"], ["variavel", "Variáveis"]] as const).map(([v, r]) => (
            <Botao key={v} tamanho="sm" variante={aba === v ? "primario" : "fantasma"} onClick={() => setAba(v)}>{r}</Botao>
          ))}
        </div>
      }>
        <Tabela colunas={["Data", "Descrição", "Empresa", "Tipo", "Valor", "Status", ""]} vazio={!lista.length}>
          {lista.map((d) => {
            const e = empresa(d.organizacao_id);
            const rs = rateios.dados.filter((r) => r.despesa_id === d.id);
            return (
              <tr key={d.id}>
                <td>{dataBr(d.data)}</td>
                <td><p className="font-semibold">{d.descricao}</p><p className="text-xs text-muted">{d.categoria}{d.recorrente ? " · recorrente" : ""}</p></td>
                <td><PontoEmpresa cor={e?.cor} nome={e?.nome} />{rs.length > 0 && <p className="mt-1 text-[11px] text-dim">{rs.map((r) => `${empresa(r.organizacao_id)?.nome} ${dinheiro(r.valor)}`).join(" · ")}</p>}</td>
                <td><Selo status={d.natureza} /></td>
                <td className="num">{dinheiro(d.valor)}</td>
                <td><Selo status={d.status} /></td>
                <td className="text-right">{d.status === "pendente" && <Botao tamanho="sm" variante="sucesso" onClick={() => pagar(d.id)}>Marcar como pago</Botao>}</td>
              </tr>
            );
          })}
        </Tabela>
      </Bloco>

      {!consolidado && (
        <Bloco titulo="Parte desta empresa nas despesas do grupo">
          <Tabela colunas={["Data", "Valor rateado"]} vazio={!rateiosDaEmpresa.length}>
            {rateiosDaEmpresa.map((r) => (<tr key={r.id}><td>{dataBr(r.data)}</td><td className="num">{dinheiro(r.valor)}</td></tr>))}
          </Tabela>
        </Bloco>
      )}

      <Dialogo aberto={aberto} aoFechar={() => setAberto(false)} titulo="Nova despesa" largura={600}
        rodape={<><Botao variante="fantasma" onClick={() => setAberto(false)}>Cancelar</Botao><Botao variante="primario" disabled={salvando || !f.descricao.trim() || !num(f.valor) || !rateioOk} onClick={criar}>Salvar despesa</Botao></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Tipo"><Selecao valor={f.natureza} aoMudar={(v) => setF({ ...f, natureza: v, categoria: CATEGORIAS[v as "fixa"][0] })} opcoes={[{ valor: "fixa", rotulo: "Fixa" }, { valor: "variavel", rotulo: "Variável" }]} /></Campo>
          <Campo rotulo="Categoria"><Selecao valor={f.categoria} aoMudar={(v) => setF({ ...f, categoria: v })} opcoes={CATEGORIAS[f.natureza as "fixa"].map((c) => ({ valor: c, rotulo: c }))} /></Campo>
          <Campo rotulo="Descrição" className="sm:col-span-2"><Entrada value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} /></Campo>
          <Campo rotulo="Pertence a"><Selecao valor={f.organizacao_id} aoMudar={(v) => setF({ ...f, organizacao_id: v })} opcoes={empresas.map((e) => ({ valor: e.id, rotulo: e.consolidadora ? `${e.nome} (com rateio)` : e.nome, cor: e.cor }))} /></Campo>
          <Campo rotulo="Valor (R$)"><Entrada inputMode="decimal" value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} /></Campo>
          {ehGrupo && (
            <div className="rounded-md border border-line bg-bg-soft p-3 sm:col-span-2">
              <p className="mb-2 text-[12px] text-muted">Rateio entre as empresas. A soma precisa dar exatamente {dinheiro(num(f.valor))}.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {operacionais.map((e) => (
                  <Campo key={e.id} rotulo={e.nome}><Entrada inputMode="decimal" value={partes[e.id] ?? ""} onChange={(ev) => setPartes({ ...partes, [e.id]: ev.target.value })} /></Campo>
                ))}
              </div>
              {!rateioOk && <p className="mt-2 text-[12px] text-perigo">Faltam {dinheiro(num(f.valor) - somaPartes.reduce((s, v) => s + v, 0))} para fechar o rateio.</p>}
            </div>
          )}
          <Campo rotulo={f.natureza === "fixa" ? "Vencimento" : "Data"}><Entrada type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} /></Campo>
          <Campo rotulo="Repete todo mês?"><Selecao valor={f.recorrente ? "s" : "n"} aoMudar={(v) => setF({ ...f, recorrente: v === "s" })} opcoes={[{ valor: "n", rotulo: "Não" }, { valor: "s", rotulo: "Sim, recorrente" }]} /></Campo>
          <Campo rotulo="Responsável"><Entrada value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })} /></Campo>
          <Campo rotulo="Forma de pagamento"><Entrada value={f.forma_pagamento} onChange={(e) => setF({ ...f, forma_pagamento: e.target.value })} /></Campo>
          {f.natureza === "variavel" && (
            <Campo rotulo="Cliente relacionado" className="sm:col-span-2"><Selecao valor={f.cliente_id} aoMudar={(v) => setF({ ...f, cliente_id: v })} opcoes={[{ valor: "", rotulo: "Nenhum" }, ...clientes.dados.map((c) => ({ valor: c.id, rotulo: c.empresa || c.nome }))]} /></Campo>
          )}
          <Campo rotulo="Observações" className="sm:col-span-2"><AreaTexto rows={2} value={f.observacoes} onChange={(e) => setF({ ...f, observacoes: e.target.value })} /></Campo>
        </div>
      </Dialogo>
    </Estado>
  );
}
