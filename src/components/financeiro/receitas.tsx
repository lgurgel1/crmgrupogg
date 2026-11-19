import { useMemo, useState } from "react";
import { format, subMonths } from "date-fns";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, dinheiro, exportar, hoje } from "@/lib/operacao";
import { useEmpresas } from "@/lib/empresa";
import { gerarRecebiveis, movimentoMrr, mrrDoMes, resumoRecebiveis, statusRecebivel, tcvFechado } from "@/lib/financeiro-gg";
import { Botao } from "@/components/ui/botao";
import { AreaTexto, Campo, Entrada } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { Selecao } from "@/components/ui/selecao";
import { Cabecalho, Cards, Estado, Tabela, useSalvar, useTabela } from "@/components/operacao/base";
import { Bloco, PontoEmpresa, Selo, useIntervalo } from "./comum";

const vazio = {
  organizacao_id: "", tipo: "mrr", titulo: "", cliente_id: "", valor_mensal: "", valor_total: "", parcelas: "1",
  inicio: hoje(), fim: "", fechado_em: hoje(), dia_vencimento: "10", responsavel_comercial: "", responsavel_conta: "",
  forma_pagamento: "", link_contrato: "", observacoes: "",
};

export function Receitas() {
  const contratos = useTabela("gg_contratos");
  const recebiveis = useTabela("gg_recebiveis");
  const clientes = useTabela("clientes_lustro");
  const { lista: empresas, atual, operacionais } = useEmpresas();
  const p = useIntervalo();
  const [aba, setAba] = useState<"todos" | "mrr" | "tcv">("todos");
  const [aberto, setAberto] = useState(false);
  const [f, setF] = useState(vazio);
  const [receber, setReceber] = useState<{ id: string; valor: string; data: string } | null>(null);
  const recarregar = () => { contratos.recarregar(); recebiveis.recarregar(); };
  const { salvar, salvando } = useSalvar(() => { recarregar(); setAberto(false); setReceber(null); });

  const hojeIso = hoje();
  const mesAtual = hojeIso.slice(0, 7);
  const mov = movimentoMrr(contratos.dados, mesAtual);
  const tcv = tcvFechado(contratos.dados, p.inicio, p.fim);
  const rec = resumoRecebiveis(recebiveis.dados, p.inicio, p.fim, hojeIso);
  const evolucao = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const mes = format(subMonths(new Date(), 11 - i), "yyyy-MM");
    return { mes, MRR: mrrDoMes(contratos.dados, mes) };
  }), [contratos.dados]);

  const empresa = (id: string) => empresas.find((e) => e.id === id);
  const cliente = (id: string | null) => clientes.dados.find((c) => c.id === id);
  const lista = contratos.dados.filter((c) => aba === "todos" || c.tipo === aba).sort((a, b) => b.fechado_em.localeCompare(a.fechado_em));
  const doPeriodo = recebiveis.dados.filter((r) => r.vencimento >= p.inicio && r.vencimento <= p.fim).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  const contrato = (id: string) => contratos.dados.find((c) => c.id === id);
  const n = (v: string) => (v ? Number(v.replace(",", ".")) : null);

  function abrir() {
    setF({ ...vazio, organizacao_id: atual && !atual.consolidadora ? atual.id : operacionais[0]?.id ?? "" });
    setAberto(true);
  }

  async function criar() {
    if (!f.titulo.trim() || !f.organizacao_id) return;
    const dados = {
      organizacao_id: f.organizacao_id, tipo: f.tipo, titulo: f.titulo.trim(), cliente_id: f.cliente_id || null,
      valor_mensal: f.tipo === "mrr" ? n(f.valor_mensal) : null, valor_total: f.tipo === "tcv" ? n(f.valor_total) : null,
      parcelas: f.tipo === "tcv" ? Math.max(1, Number(f.parcelas) || 1) : 1, inicio: f.inicio, fim: f.fim || null,
      fechado_em: f.fechado_em, dia_vencimento: Number(f.dia_vencimento) || 10,
      responsavel_comercial: f.responsavel_comercial || null, responsavel_conta: f.responsavel_conta || null,
      forma_pagamento: f.forma_pagamento || null, link_contrato: f.link_contrato || null, observacoes: f.observacoes || null,
    };
    await salvar(async () => {
      const db = supabaseBrowser();
      const { data, error } = await db.from("gg_contratos").insert(dados).select().single();
      if (error || !data) return { error };
      const parcelas = gerarRecebiveis({ ...data, cancelado_em: null });
      if (!parcelas.length) return { error: null };
      return db.from("gg_recebiveis").insert(parcelas.map((r) => ({ ...r, contrato_id: data.id, organizacao_id: data.organizacao_id })));
    });
  }

  async function cancelar(id: string) {
    if (!confirm("Cancelar este contrato? As cobranças futuras não pagas serão canceladas; o histórico fica guardado.")) return;
    await salvar(async () => {
      const db = supabaseBrowser();
      const r = await db.from("gg_contratos").update({ status: "cancelado", cancelado_em: hojeIso }).eq("id", id);
      if (r.error) return r;
      return db.from("gg_recebiveis").update({ status: "cancelado" }).eq("contrato_id", id).gt("vencimento", hojeIso).eq("valor_recebido", 0);
    });
  }

  async function registrarRecebimento() {
    if (!receber) return;
    const r = recebiveis.dados.find((x) => x.id === receber.id);
    if (!r) return;
    const valor = Number(receber.valor.replace(",", ".")) || 0;
    await salvar(() => supabaseBrowser().from("gg_recebiveis").update({
      valor_recebido: valor, recebido_em: receber.data, status: valor >= r.valor ? "pago" : valor > 0 ? "parcial" : "pendente",
    }).eq("id", r.id));
  }

  return (
    <Estado fontes={[contratos, recebiveis, clientes]}>
      <Cabecalho titulo="Receitas" descricao={`Contratos MRR e TCV, cobranças previstas e o que entrou de fato. Período: ${p.rotulo}.`}>
        <Botao onClick={() => exportar("contratos", lista.map((c) => ({ ...c, empresa: empresa(c.organizacao_id)?.nome })))}>Exportar CSV</Botao>
        <Botao variante="primario" onClick={abrir}>Novo contrato</Botao>
      </Cabecalho>

      <Cards itens={[
        { titulo: "MRR atual", valor: dinheiro(mov.final), detalhe: `${contratos.dados.filter((c) => c.tipo === "mrr" && c.status !== "cancelado").length} contratos recorrentes` },
        { titulo: "TCV fechado", valor: dinheiro(tcv), detalhe: "Valor total, contado uma vez no fechamento" },
        { titulo: "Previsto no período", valor: dinheiro(rec.previsto), detalhe: "Cobranças com vencimento no período" },
        { titulo: "Recebido no período", valor: dinheiro(rec.recebido), detalhe: rec.atrasado ? `${dinheiro(rec.atrasado)} em atraso` : "Nada em atraso" },
      ]} />

      <div className="mb-6 grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <Bloco titulo="Movimentação do MRR neste mês">
          <dl className="space-y-3 text-sm">
            {[["MRR inicial", mov.inicial, ""], ["Novo MRR", mov.novo, "+"], ["MRR cancelado", mov.cancelado, "-"]].map(([r, v, s]) => (
              <div key={r as string} className="flex justify-between"><dt className="text-muted">{r}</dt><dd className="num">{s}{dinheiro(v as number)}</dd></div>
            ))}
            <div className="flex justify-between border-t border-line pt-3 font-semibold"><dt>MRR final</dt><dd className="num">{dinheiro(mov.final)}</dd></div>
          </dl>
        </Bloco>
        <Bloco titulo="Evolução do MRR, 12 meses">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={evolucao}>
                <CartesianGrid stroke="var(--line-soft)" vertical={false} />
                <XAxis dataKey="mes" stroke="var(--dim)" fontSize={11} />
                <YAxis stroke="var(--dim)" fontSize={11} width={70} tickFormatter={(v) => dinheiro(v).replace(",00", "")} />
                <Tooltip formatter={(v: number) => dinheiro(v)} contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--line)", borderRadius: 6 }} />
                <Bar dataKey="MRR" fill="var(--red)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Bloco>
      </div>

      <Bloco titulo="Contratos" acao={
        <div className="flex gap-1">
          {(["todos", "mrr", "tcv"] as const).map((a) => (
            <Botao key={a} tamanho="sm" variante={aba === a ? "primario" : "fantasma"} onClick={() => setAba(a)}>{a === "todos" ? "Todos" : a.toUpperCase()}</Botao>
          ))}
        </div>
      }>
        <Tabela colunas={["Contrato", "Empresa", "Tipo", "Valor", "Vigência", "Status", ""]} vazio={!lista.length}>
          {lista.map((c) => {
            const e = empresa(c.organizacao_id);
            return (
              <tr key={c.id}>
                <td><p className="font-semibold">{c.titulo}</p><p className="text-xs text-muted">{cliente(c.cliente_id)?.nome ?? "Sem cliente vinculado"}</p></td>
                <td><PontoEmpresa cor={e?.cor} nome={e?.nome} /></td>
                <td><Selo status={c.tipo} /></td>
                <td className="num">{c.tipo === "mrr" ? `${dinheiro(c.valor_mensal ?? 0)}/mês` : `${dinheiro(c.valor_total ?? 0)} em ${c.parcelas}x`}</td>
                <td className="text-xs text-muted">{dataBr(c.inicio)} até {c.fim ? dataBr(c.fim) : "sem fim"}</td>
                <td><Selo status={c.status} /></td>
                <td className="text-right">{c.status !== "cancelado" && <Botao tamanho="sm" variante="fantasma" onClick={() => cancelar(c.id)}>Cancelar</Botao>}</td>
              </tr>
            );
          })}
        </Tabela>
      </Bloco>

      <Bloco titulo={`Cobranças com vencimento no período (${doPeriodo.length})`}>
        <Tabela colunas={["Vencimento", "Contrato", "Parcela", "Valor", "Recebido", "Status", ""]} vazio={!doPeriodo.length}>
          {doPeriodo.map((r) => {
            const st = statusRecebivel(r, hojeIso);
            return (
              <tr key={r.id}>
                <td>{dataBr(r.vencimento)}</td>
                <td>{contrato(r.contrato_id)?.titulo}</td>
                <td className="num text-muted">{r.numero}</td>
                <td className="num">{dinheiro(r.valor)}</td>
                <td className="num">{r.valor_recebido ? `${dinheiro(r.valor_recebido)} em ${dataBr(r.recebido_em)}` : "—"}</td>
                <td><Selo status={st} /></td>
                <td className="text-right">{st !== "cancelado" && st !== "pago" && (
                  <Botao tamanho="sm" variante="sucesso" onClick={() => setReceber({ id: r.id, valor: String(r.valor), data: hojeIso })}>Registrar recebimento</Botao>
                )}</td>
              </tr>
            );
          })}
        </Tabela>
      </Bloco>

      <Dialogo aberto={aberto} aoFechar={() => setAberto(false)} titulo="Novo contrato" largura={620}
        descricao="As cobranças são geradas automaticamente: MRR uma por mês, TCV dividido nas parcelas."
        rodape={<><Botao variante="fantasma" onClick={() => setAberto(false)}>Cancelar</Botao><Botao variante="primario" disabled={salvando || !f.titulo.trim() || !f.organizacao_id} onClick={criar}>Salvar contrato</Botao></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Tipo"><Selecao valor={f.tipo} aoMudar={(v) => setF({ ...f, tipo: v })} opcoes={[{ valor: "mrr", rotulo: "MRR, recorrente mensal" }, { valor: "tcv", rotulo: "TCV, valor total" }]} /></Campo>
          <Campo rotulo="Empresa"><Selecao valor={f.organizacao_id} aoMudar={(v) => setF({ ...f, organizacao_id: v })} opcoes={operacionais.map((e) => ({ valor: e.id, rotulo: e.nome, cor: e.cor }))} /></Campo>
          <Campo rotulo="Nome do contrato" className="sm:col-span-2"><Entrada value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder="Ex.: Gestão de tráfego, plano mensal" /></Campo>
          <Campo rotulo="Cliente"><Selecao valor={f.cliente_id} aoMudar={(v) => setF({ ...f, cliente_id: v })} opcoes={[{ valor: "", rotulo: "Sem cliente" }, ...clientes.dados.map((c) => ({ valor: c.id, rotulo: c.empresa || c.nome }))]} /></Campo>
          {f.tipo === "mrr" ? (
            <Campo rotulo="Valor mensal (R$)"><Entrada inputMode="decimal" value={f.valor_mensal} onChange={(e) => setF({ ...f, valor_mensal: e.target.value })} /></Campo>
          ) : (
            <div className="grid grid-cols-[1fr_90px] gap-2">
              <Campo rotulo="Valor total (R$)"><Entrada inputMode="decimal" value={f.valor_total} onChange={(e) => setF({ ...f, valor_total: e.target.value })} /></Campo>
              <Campo rotulo="Parcelas"><Entrada type="number" min={1} value={f.parcelas} onChange={(e) => setF({ ...f, parcelas: e.target.value })} /></Campo>
            </div>
          )}
          <Campo rotulo="Data de fechamento"><Entrada type="date" value={f.fechado_em} onChange={(e) => setF({ ...f, fechado_em: e.target.value })} /></Campo>
          <Campo rotulo="Dia de vencimento"><Entrada type="number" min={1} max={31} value={f.dia_vencimento} onChange={(e) => setF({ ...f, dia_vencimento: e.target.value })} /></Campo>
          <Campo rotulo="Início"><Entrada type="date" value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} /></Campo>
          <Campo rotulo="Término" dica={f.tipo === "mrr" ? "Sem término: gera 12 meses de cobrança" : undefined}><Entrada type="date" value={f.fim} onChange={(e) => setF({ ...f, fim: e.target.value })} /></Campo>
          <Campo rotulo="Responsável comercial"><Entrada value={f.responsavel_comercial} onChange={(e) => setF({ ...f, responsavel_comercial: e.target.value })} /></Campo>
          <Campo rotulo="Responsável pela conta"><Entrada value={f.responsavel_conta} onChange={(e) => setF({ ...f, responsavel_conta: e.target.value })} /></Campo>
          <Campo rotulo="Forma de pagamento"><Entrada value={f.forma_pagamento} onChange={(e) => setF({ ...f, forma_pagamento: e.target.value })} placeholder="Pix, boleto, cartão" /></Campo>
          <Campo rotulo="Link do contrato"><Entrada value={f.link_contrato} onChange={(e) => setF({ ...f, link_contrato: e.target.value })} placeholder="https://" /></Campo>
          <Campo rotulo="Observações" className="sm:col-span-2"><AreaTexto rows={2} value={f.observacoes} onChange={(e) => setF({ ...f, observacoes: e.target.value })} /></Campo>
        </div>
      </Dialogo>

      <Dialogo aberto={!!receber} aoFechar={() => setReceber(null)} titulo="Registrar recebimento"
        rodape={<><Botao variante="fantasma" onClick={() => setReceber(null)}>Cancelar</Botao><Botao variante="primario" disabled={salvando} onClick={registrarRecebimento}>Confirmar</Botao></>}>
        {receber && (
          <div className="grid gap-3">
            <Campo rotulo="Valor recebido (R$)" dica="Menor que a parcela fica como parcialmente pago."><Entrada inputMode="decimal" value={receber.valor} onChange={(e) => setReceber({ ...receber, valor: e.target.value })} /></Campo>
            <Campo rotulo="Data do recebimento"><Entrada type="date" value={receber.data} onChange={(e) => setReceber({ ...receber, data: e.target.value })} /></Campo>
          </div>
        )}
      </Dialogo>
    </Estado>
  );
}
