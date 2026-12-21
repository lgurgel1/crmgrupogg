

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { CalendarClock, Loader2, Phone, PhoneOff, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { corDaCategoria, rotuloDisposicao } from "@/lib/funil";
import type {
  Closer,
  Etapa,
  Etiqueta,
  Faixa,
  LeadCompleto,
  Ligacao,
  Regra,
} from "@/lib/crm/tipos";
import { composicaoPontuacao } from "@/lib/crm/pontuacao";
import type { TablesUpdate } from "@/types/database";
import { Botao } from "@/components/ui/botao";
import { Selo } from "@/components/ui/selo";
import { AreaTexto, Entrada } from "@/components/ui/campo";
import { dataBr, dataHoraBr } from "@/lib/operacao";
import { CampoAutosave } from "@/components/crm/campo-autosave";
import { PlaybookDaEtapa } from "@/components/playbook/playbook-da-etapa";
import { QualificacaoLigacao } from "@/components/ligacao/qualificacao-ligacao";
import { abrirResultadoLigacao, abrirSeletorRetorno } from "@/lib/fluxo-ligacao";
import { ETAPAS_COM_RETORNO, partesFortaleza, textoRetornoCurto, valorInicialRetorno } from "@/lib/retorno";
import {
  arrobaInstagram,
  chaveBusca,
  cn,
  formatarMoeda,
  formatarTelefone,
  lerNumero,
  linkInstagram,
  linkWhatsApp,
} from "@/lib/utils";

const CAMPOS_UTM = [
  ["utm_source", "source"],
  ["utm_medium", "medium"],
  ["utm_campaign", "campaign"],
  ["utm_content", "content"],
  ["utm_term", "term"],
  ["campaign_name", "campaign_name"],
  ["adset_name", "adset_name"],
  ["ad_name", "ad_name"],
] as const;

export function PainelLead({
  lead,
  etapas,
  closers,
  faixas,
  etiquetas,
  regras,
  aoFechar,
  aoAtualizar,
  aoRecarregar,
  aoExcluir,
}: {
  lead: LeadCompleto | null;
  etapas: Etapa[];
  closers: Closer[];
  faixas: Faixa[];
  etiquetas: Etiqueta[];
  regras: Regra[];
  aoFechar: () => void;
  aoAtualizar: (id: string, patch: TablesUpdate<"leads_lustro">) => Promise<void>;
  aoRecarregar: (id: string) => Promise<void>;
  aoExcluir: (id: string) => Promise<void>;
}) {
  // o pai troca a key a cada lead, entao o estado ja nasce no comeco
  const [aba, setAba] = useState("detalhes");
  const [editando, setEditando] = useState(false);
  const [ligacoes, setLigacoes] = useState<Ligacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [descricaoLigacao, setDescricaoLigacao] = useState("");
  const [registrando, setRegistrando] = useState(false);
  const [novaEtiqueta, setNovaEtiqueta] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  const leadId = lead?.id ?? null;

  useEffect(() => {
    if (!leadId) return;
    let ativo = true;
    supabaseBrowser()
      .from("ligacoes_lustro")
      .select("*")
      .eq("lead_id", leadId)
      .order("criado_em", { ascending: false })
      .then(({ data }) => {
        if (!ativo) return;
        setLigacoes(data ?? []);
        setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [leadId]);

  const etapa = useMemo(
    () => etapas.find((e) => e.id === lead?.etapa_id),
    [etapas, lead],
  );

  const respostas = useMemo(() => {
    const r = lead?.respostas;
    if (r && typeof r === "object" && !Array.isArray(r)) {
      return Object.entries(r as Record<string, unknown>);
    }
    return [];
  }, [lead]);

  const mapaEtiquetas = useMemo(
    () => new Map(etiquetas.map((e) => [e.id, e])),
    [etiquetas],
  );

  if (!lead) return null;

  const cor = corDaCategoria(lead.categoria, faixas);
  const disposicao = rotuloDisposicao(lead.disposicao);
  const composicao = composicaoPontuacao(lead, regras);

  const termoEtiqueta = chaveBusca(novaEtiqueta);
  const sugestoes = termoEtiqueta
    ? etiquetas
        .filter(
          (e) =>
            !lead.etiquetas.includes(e.id) &&
            chaveBusca(e.nome).includes(termoEtiqueta),
        )
        .slice(0, 6)
    : [];
  const retornoAtual = lead.acoes_cadencia?.find((a) => a.tipo_acao === "retorno") ?? null;
  const podeRetorno = Boolean(etapa && ETAPAS_COM_RETORNO.includes(etapa.chave));
  const whats = linkWhatsApp(lead.telefone);
  const insta = linkInstagram(lead.instagram);

  async function salvar(patch: TablesUpdate<"leads_lustro">) {
    if (!lead) return;
    await aoAtualizar(lead.id, patch);
  }

  async function registrarLigacao(atendeu: boolean) {
    if (!lead) return;
    setRegistrando(true);

    // atendida passa pela cadência (registra a ligação e move a etapa); depois o resultado é obrigatório
    const { error } = atendeu
      ? await supabaseBrowser().rpc("cadencia_registrar_ligacao", {
          p_lead_id: lead.id,
          p_atendeu: true,
          ...(descricaoLigacao.trim() ? { p_descricao: descricaoLigacao.trim() } : {}),
        })
      : await supabaseBrowser().from("ligacoes_lustro").insert({
          lead_id: lead.id,
          atendeu,
          descricao: descricaoLigacao.trim() || null,
          closer_id: lead.closer_id,
        });

    if (error) {
      setRegistrando(false);
      toast.error("Não foi possível registrar a ligação.", {
        description: error.message,
      });
      return;
    }

    const { data } = await supabaseBrowser()
      .from("ligacoes_lustro")
      .select("*")
      .eq("lead_id", lead.id)
      .order("criado_em", { ascending: false });

    setLigacoes(data ?? []);
    setDescricaoLigacao("");
    setRegistrando(false);
    await aoRecarregar(lead.id);
    if (atendeu) abrirResultadoLigacao(lead.id);
    else toast.success("Tentativa registrada.");
  }

  async function removerRetorno() {
    if (!lead) return;
    const { error } = await supabaseBrowser().rpc("cadencia_finalizar_acompanhamento", { p_lead_id: lead.id });
    if (error) { toast.error("Não foi possível remover o retorno.", { description: error.message }); return; }
    toast.success("Retorno removido.");
    await aoRecarregar(lead.id);
  }

  async function aplicarEtiqueta(etiquetaId: string) {
    if (!lead) return;

    const { error } = await supabaseBrowser()
      .from("lead_etiquetas_lustro")
      .insert({ lead_id: lead.id, etiqueta_id: etiquetaId });

    if (error && !error.message.includes("duplicate")) {
      toast.error("Não foi possível aplicar a etiqueta.", {
        description: error.message,
      });
      return;
    }

    setNovaEtiqueta("");
    await aoRecarregar(lead.id);
  }

  async function adicionarEtiqueta() {
    if (!lead) return;
    const nome = novaEtiqueta.trim();
    if (!nome) return;

    const existente = etiquetas.find(
      (e) => e.nome.toLowerCase() === nome.toLowerCase(),
    );

    if (existente) {
      await aplicarEtiqueta(existente.id);
      return;
    }

    const { data, error } = await supabaseBrowser()
      .from("etiquetas_lustro")
      .insert({ nome })
      .select("id")
      .single();

    if (error || !data) {
      toast.error("Não foi possível criar a etiqueta.", {
        description: error?.message,
      });
      return;
    }

    await aplicarEtiqueta(data.id);
  }

  async function removerEtiqueta(etiquetaId: string) {
    if (!lead) return;
    await supabaseBrowser()
      .from("lead_etiquetas_lustro")
      .delete()
      .eq("lead_id", lead.id)
      .eq("etiqueta_id", etiquetaId);
    await aoRecarregar(lead.id);
  }

  return (
    <Dialog.Root open onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-fade fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-0 right-0 bottom-0 z-50 flex w-[min(520px,100vw)] flex-col border-l border-line bg-bg shadow-[-24px_0_60px_rgba(0,0,0,0.6)] data-[state=open]:animate-[lustro-entrada-direita_200ms_ease-out]"
        >
          {/* cabecalho */}
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="font-display truncate text-[19px] font-medium">
                {lead.nome}
              </Dialog.Title>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Selo cor={cor}>
                  {lead.categoria ? `Categoria ${lead.categoria}` : "Sem categoria"}
                </Selo>
                <Selo cor={lead.qualificado ? "#22C55E" : "#5C5C64"}>
                  {lead.qualificado ? "Qualificado" : "Não qualificado"}
                </Selo>
                {/* so troca o rotulo quando a pergunta de fato nao foi feita.
                    resposta gravada continua aparecendo como ela e */}
                <Selo cor={disposicao.cor}>
                  {!composicao.disposicaoSeAplica &&
                  lead.disposicao === "nao_informado"
                    ? "Disposição não se aplica"
                    : disposicao.rotulo}
                </Selo>
              </div>

              {/* composicao da nota, lida das regras que estao no banco */}
              <p className="num mt-2 text-[11px] text-dim">
                Faturamento{" "}
                <span className="font-bold text-muted">{composicao.faturamento}</span>
                {composicao.disposicaoSeAplica ? (
                  <>
                    {" + Disposição "}
                    <span className="font-bold text-muted">
                      {composicao.disposicao}
                    </span>
                  </>
                ) : (
                  ", disposição não se aplica"
                )}
                {" = "}
                <span className="font-bold text-text">{composicao.total}</span>
                {composicao.total === 1 ? " ponto" : " pontos"}
              </p>
              {!composicao.disposicaoSeAplica ? (
                <p className="mt-1 text-[11px] text-dim">
                  O formulário não faz a pergunta de disposição para quem marca
                  esta faixa de faturamento.
                </p>
              ) : null}
              {!composicao.confere ? (
                <p className="mt-1 text-[11px] text-warn">
                  As regras mudaram depois que este lead foi pontuado. Pelas
                  regras de hoje daria {composicao.soma}.
                </p>
              ) : null}
            </div>
            <Dialog.Close
              aria-label="Fechar"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-[5px] text-dim transition-colors duration-150 hover:bg-bg-soft hover:text-text"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>

          {/* faixa de destaque */}
          <div className="space-y-3 px-5 pt-4">
            {retornoAtual?.proxima_acao_em ? (
              <div className="flex items-center gap-3 rounded-[8px] border border-red/40 bg-red/5 px-4 py-3">
                <CalendarClock className="size-5 shrink-0 text-red" />
                <p className="min-w-0 flex-1 text-[13px] font-semibold">
                  Próximo contato: {(() => { const p = partesFortaleza(retornoAtual.proxima_acao_em); return textoRetornoCurto(p.data, p.hora); })()}
                  {retornoAtual.retorno_nota ? <span className="font-normal text-muted"> · {retornoAtual.retorno_nota}</span> : null}
                </p>
                <Botao tamanho="sm" onClick={() => abrirSeletorRetorno(lead.id, valorInicialRetorno(retornoAtual.proxima_acao_em, retornoAtual.retorno_nota))}>Alterar</Botao>
                <Botao tamanho="sm" variante="fantasma" onClick={() => void removerRetorno()}>Remover</Botao>
              </div>
            ) : podeRetorno ? (
              <Botao tamanho="sm" className="w-full" onClick={() => abrirSeletorRetorno(lead.id)}><CalendarClock />Agendar retorno</Botao>
            ) : null}
            <div className="rounded-[8px] border border-[rgba(34,197,94,0.28)] bg-[rgba(34,197,94,0.05)] px-4 py-3">
              <p className="label-secao">Faturamento mensal</p>
              <p className="num font-display mt-1 text-[26px] leading-none font-bold">
                {lead.faturamento_valor !== null
                  ? formatarMoeda(lead.faturamento_valor)
                  : (lead.faturamento_faixa ?? "Não informado")}
              </p>
              {lead.faturamento_valor !== null && lead.faturamento_faixa ? (
                <p className="mt-1.5 text-[11px] text-muted">
                  Faixa declarada: {lead.faturamento_faixa}
                </p>
              ) : null}
            </div>
          </div>

          {/* abas */}
          <Tabs.Root
            value={aba}
            onValueChange={setAba}
            className="flex min-h-0 flex-1 flex-col"
          >
            <Tabs.List className="mt-4 flex shrink-0 gap-1 border-b border-line px-5">
              {[
                ["detalhes", "Detalhes"],
                ["briefing", "Briefing p/ Closer"],
                ["ligacoes", "Histórico de ligação"],
              ].map(([valor, rotulo]) => (
                <Tabs.Trigger
                  key={valor}
                  value={valor}
                  className={cn(
                    "-mb-px border-b-2 px-2.5 pb-2.5 text-[12px] font-semibold transition-colors duration-150",
                    aba === valor
                      ? "border-red text-text"
                      : "border-transparent text-muted hover:text-text",
                  )}
                >
                  {rotulo}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <div className="rolagem-fina min-h-0 flex-1 overflow-y-auto px-5 py-5">
              {/* ---------------- detalhes ---------------- */}
              <Tabs.Content value="detalhes" className="space-y-7 outline-none">
                {editando ? (
                  <div className="space-y-4">
                    <p className="label-secao">Editando o lead</p>
                    <CampoAutosave
                      rotulo="NOME"
                      valor={lead.nome}
                      aoSalvar={(v) => salvar({ nome: v.trim() || lead.nome })}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <CampoAutosave
                        rotulo="TELEFONE"
                        valor={lead.telefone ?? ""}
                        aoSalvar={(v) => salvar({ telefone: v.trim() || null })}
                      />
                      <CampoAutosave
                        rotulo="EMAIL"
                        tipo="email"
                        valor={lead.email ?? ""}
                        aoSalvar={(v) => salvar({ email: v.trim() || null })}
                      />
                      <CampoAutosave
                        rotulo="INSTAGRAM"
                        valor={lead.instagram ?? ""}
                        aoSalvar={(v) => salvar({ instagram: v.trim() || null })}
                      />
                      <CampoAutosave
                        rotulo="EMPRESA"
                        valor={lead.empresa ?? ""}
                        aoSalvar={(v) => salvar({ empresa: v.trim() || null })}
                      />
                      <CampoAutosave
                        rotulo="RESPONSÁVEL (QUEM ESTÁ TRATANDO)"
                        tipo="select"
                        valor={lead.closer_id ?? ""}
                        opcoes={[
                          { valor: "", rotulo: "Sem responsável" },
                          ...closers.map((c) => ({ valor: c.id, rotulo: c.nome })),
                        ]}
                        aoSalvar={(v) => salvar({ closer_id: v || null })}
                      />
                      <CampoAutosave
                        rotulo="VALOR DA NEGOCIAÇÃO"
                        valor={
                          lead.valor_negociacao !== null
                            ? String(lead.valor_negociacao)
                            : ""
                        }
                        aoSalvar={(v) =>
                          salvar({ valor_negociacao: v.trim() ? lerNumero(v) : null })
                        }
                      />
                      <CampoAutosave
                        rotulo="PRÓXIMO CONTATO"
                        tipo="date"
                        valor={lead.proximo_contato_em ?? ""}
                        aoSalvar={(v) => salvar({ proximo_contato_em: v || null })}
                      />
                      <CampoAutosave
                        rotulo="SEGMENTO"
                        valor={lead.segmento ?? ""}
                        aoSalvar={(v) => salvar({ segmento: v.trim() || null })}
                      />
                    </div>
                    <CampoAutosave
                      rotulo="OBSERVAÇÕES"
                      tipo="textarea"
                      valor={lead.observacoes ?? ""}
                      aoSalvar={(v) => salvar({ observacoes: v.trim() || null })}
                    />
                    <p className="text-[11px] text-dim">
                      Cada campo salva sozinho, 800ms depois da última tecla.
                    </p>
                  </div>
                ) : (
                  <div>
                    <Linha
                      rotulo="Instagram"
                      valor={arrobaInstagram(lead.instagram) || "não informado"}
                      href={insta}
                    />
                    <Linha
                      rotulo="Telefone"
                      valor={formatarTelefone(lead.telefone) || "não informado"}
                      href={whats}
                    />
                    <Linha rotulo="Email" valor={lead.email ?? "não informado"} />
                    <Linha
                      rotulo="Anúncio de origem"
                      valor={lead.ad_name ?? "não informado"}
                    />
                    <Linha rotulo="Estágio atual" valor={etapa?.nome ?? "sem etapa"} />
                    <Linha
                      rotulo="Origem"
                      valor={lead.origem ?? lead.utm_source ?? "não informada"}
                    />
                    <Linha
                      rotulo="Recebido em"
                      valor={dataHoraBr(lead.recebido_em)}
                    />
                    <Linha
                      rotulo="Responsável"
                      valor={
                        closers.find((c) => c.id === lead.closer_id)?.nome ??
                        "sem responsável"
                      }
                    />
                    <Linha
                      rotulo="Valor da negociação"
                      valor={
                        lead.valor_negociacao !== null
                          ? formatarMoeda(lead.valor_negociacao, true)
                          : "não definido"
                      }
                    />
                    {lead.motivo_perda ? (
                      <Linha rotulo="Motivo da perda" valor={lead.motivo_perda} />
                    ) : null}
                    {lead.proximo_contato_em ? (
                      <Linha
                        rotulo="Próximo contato"
                        valor={dataBr(lead.proximo_contato_em)}
                      />
                    ) : null}
                    {lead.observacoes ? (
                      <Linha rotulo="Observações" valor={lead.observacoes} />
                    ) : null}
                  </div>
                )}

                <QualificacaoLigacao leadId={lead.id} bant={lead.bant} briefing={lead.briefing_closer} />

                <PlaybookDaEtapa organizacaoId={lead.organizacao_id} etapaChave={etapa?.chave} lead={{ nome: lead.nome, empresa: lead.empresa, segmento: lead.segmento }} />

                {/* respostas do formulario */}
                <div>
                  <p className="label-secao mb-2.5">Respostas do formulário</p>
                  {respostas.length === 0 ? (
                    <p className="text-[12px] text-muted">
                      Este lead não veio de formulário, então não há respostas
                      guardadas.
                    </p>
                  ) : (
                    <div className="overflow-hidden rounded-[8px] border border-line">
                      <table className="w-full text-left text-[12px]">
                        <tbody>
                          {respostas.map(([pergunta, resposta], i) => (
                            <tr
                              key={pergunta}
                              className={i > 0 ? "border-t border-line-soft" : ""}
                            >
                              <th className="w-[46%] px-3 py-2 align-top font-normal text-muted">
                                {pergunta}
                              </th>
                              <td className="px-3 py-2 align-top break-words text-text">
                                {resposta === null || resposta === undefined
                                  ? ""
                                  : typeof resposta === "object"
                                    ? JSON.stringify(resposta)
                                    : String(resposta)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* etiquetas */}
                <div>
                  <p className="label-secao mb-2.5">Etiquetas</p>
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {lead.etiquetas.length === 0 ? (
                      <span className="text-[12px] text-muted">
                        Nenhuma etiqueta ainda.
                      </span>
                    ) : null}
                    {lead.etiquetas.map((id) => {
                      const e = mapaEtiquetas.get(id);
                      if (!e) return null;
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-[5px] px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            color: e.cor,
                            background: `color-mix(in srgb, ${e.cor} 12%, transparent)`,
                            border: `1px solid color-mix(in srgb, ${e.cor} 32%, transparent)`,
                          }}
                        >
                          {e.nome}
                          <button
                            type="button"
                            aria-label={`Remover ${e.nome}`}
                            onClick={() => removerEtiqueta(id)}
                            className="opacity-60 transition-opacity hover:opacity-100"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Entrada
                        value={novaEtiqueta}
                        onChange={(e) => setNovaEtiqueta(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            adicionarEtiqueta();
                          }
                          if (e.key === "Escape") setNovaEtiqueta("");
                        }}
                        placeholder="Nova etiqueta"
                        className="h-8 text-[12px]"
                      />
                      {/* sugestoes no tema, em vez de datalist, que quem
                          desenha e o navegador */}
                      {sugestoes.length > 0 ? (
                        <div className="rolagem-fina absolute top-full right-0 left-0 z-10 mt-1 max-h-[168px] overflow-y-auto rounded-[8px] border border-line bg-bg-card p-1 shadow-[0_16px_36px_rgba(0,0,0,0.5)]">
                          {sugestoes.map((e) => (
                            <button
                              key={e.id}
                              type="button"
                              onClick={() => aplicarEtiqueta(e.id)}
                              className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-[12px] text-muted transition-colors duration-150 hover:bg-bg-soft hover:text-text"
                            >
                              <span
                                className="size-2 shrink-0 rounded-full"
                                style={{ background: e.cor }}
                              />
                              {e.nome}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <Botao
                      tamanho="sm"
                      onClick={adicionarEtiqueta}
                      disabled={!novaEtiqueta.trim()}
                    >
                      <Plus />
                      Aplicar
                    </Botao>
                  </div>
                </div>

                {/* tentativas de ligacao */}
                <div>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <p className="label-secao">Tentativas de ligação</p>
                    <p className="num text-[12px] text-muted">
                      <span className="font-bold text-text">
                        {lead.ligacoes_atendidas}
                      </span>
                      {" atendidas de "}
                      <span className="font-bold text-text">
                        {lead.ligacoes_total}
                      </span>
                      {" tentativas"}
                    </p>
                  </div>
                  <AreaTexto
                    rows={2}
                    value={descricaoLigacao}
                    onChange={(e) => setDescricaoLigacao(e.target.value)}
                    placeholder="Descrição da ligação, opcional"
                    className="text-[12px]"
                  />
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Botao
                      variante="sucesso"
                      tamanho="sm"
                      disabled={registrando}
                      onClick={() => registrarLigacao(true)}
                    >
                      <Phone />
                      Atendeu
                    </Botao>
                    <Botao
                      variante="perigo"
                      tamanho="sm"
                      disabled={registrando}
                      onClick={() => registrarLigacao(false)}
                    >
                      <PhoneOff />
                      Não atendeu
                    </Botao>
                  </div>
                </div>

                {/* utm */}
                <div>
                  <p className="label-secao mb-2.5">UTM e origem completa</p>
                  <div className="rounded-[8px] border border-line bg-[#08080a] p-3 font-mono text-[11px] leading-relaxed">
                    {CAMPOS_UTM.map(([campo, rotulo]) => (
                      <div key={campo} className="flex gap-2">
                        <span className="w-[108px] shrink-0 text-dim">{rotulo}</span>
                        <span className="break-all text-muted">
                          {(lead[campo] as string | null) ?? "null"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Tabs.Content>

              {/* ---------------- briefing ---------------- */}
              <Tabs.Content value="briefing" className="outline-none">
                <p className="mb-3 text-[12px] leading-relaxed text-muted">
                  Resumo que o pré atendimento deixa para quem vai conduzir a
                  reunião. Salva sozinho.
                </p>
                <CampoAutosave
                  rotulo="BRIEFING"
                  tipo="textarea"
                  linhas={16}
                  valor={lead.briefing_closer ?? ""}
                  placeholder="Contexto do negócio, dor principal, o que já tentou, quem decide, objeções esperadas"
                  aoSalvar={(v) => salvar({ briefing_closer: v.trim() || null })}
                />
              </Tabs.Content>

              {/* ---------------- ligacoes ---------------- */}
              <Tabs.Content value="ligacoes" className="outline-none">
                {carregando ? (
                  <p className="flex items-center gap-2 text-[12px] text-muted">
                    <Loader2 className="size-3.5 animate-spin" />
                    carregando
                  </p>
                ) : ligacoes.length === 0 ? (
                  <p className="text-[12px] leading-relaxed text-muted">
                    Nenhuma ligação registrada. Use os botões Atendeu e Não
                    atendeu na aba Detalhes para começar o histórico.
                  </p>
                ) : (
                  <ol className="space-y-2.5">
                    {ligacoes.map((l) => (
                      <li
                        key={l.id}
                        className="rounded-[8px] border border-line bg-bg-soft px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 text-[12px] font-semibold"
                            style={{ color: l.atendeu ? "var(--ok)" : "var(--red)" }}
                          >
                            {l.atendeu ? (
                              <Phone className="size-3.5" />
                            ) : (
                              <PhoneOff className="size-3.5" />
                            )}
                            {l.atendeu ? "Atendeu" : "Não atendeu"}
                          </span>
                          <span className="num text-[11px] text-dim">
                            {dataHoraBr(l.criado_em)}
                          </span>
                        </div>
                        {l.descricao ? (
                          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                            {l.descricao}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </Tabs.Content>
            </div>
          </Tabs.Root>

          {/* rodape */}
          <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3.5">
            {confirmando ? (
              <>
                <p className="text-[12px] text-muted">Excluir este lead de vez?</p>
                <div className="flex gap-2">
                  <Botao
                    variante="fantasma"
                    tamanho="sm"
                    onClick={() => setConfirmando(false)}
                  >
                    Cancelar
                  </Botao>
                  <Botao
                    variante="primario"
                    tamanho="sm"
                    onClick={() => aoExcluir(lead.id)}
                  >
                    Excluir mesmo
                  </Botao>
                </div>
              </>
            ) : (
              <>
                <Botao
                  variante="perigo"
                  tamanho="sm"
                  onClick={() => setConfirmando(true)}
                >
                  <Trash2 />
                  Excluir
                </Botao>
                <Botao
                  variante={editando ? "primario" : "secundario"}
                  tamanho="sm"
                  onClick={() => setEditando((e) => !e)}
                >
                  {editando ? "Concluir edição" : "Editar"}
                </Botao>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Linha({
  rotulo,
  valor,
  href,
}: {
  rotulo: string;
  valor: string;
  href?: string | null;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-line-soft py-2 last:border-0">
      <span className="w-[136px] shrink-0 text-[12px] text-dim">{rotulo}</span>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[12px] break-words text-text underline decoration-line underline-offset-2 transition-colors hover:decoration-red"
        >
          {valor}
        </a>
      ) : (
        <span className="text-[12px] break-words text-text">{valor}</span>
      )}
    </div>
  );
}
