

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "@/lib/navegar";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { carregarLeads, recarregarLead } from "@/lib/crm/dados";
import { baixarCsv, montarCsv } from "@/lib/crm/csv";
import { exigeDado, type ChaveExigente } from "@/lib/funil";
import { usePeriodo } from "@/lib/usar-periodo";
import { chaveBusca, normalizarTelefone } from "@/lib/utils";
import type { BaseFunil, LeadCompleto } from "@/lib/crm/tipos";
import type { TablesUpdate } from "@/types/database";
import { BarraControles, type Visual } from "@/components/crm/barra-controles";
import { Quadro } from "@/components/crm/quadro";
import { Lista } from "@/components/crm/lista";
import { PainelLead } from "@/components/crm/painel-lead";
import { DialogoNovoLead } from "@/components/crm/dialogo-novo-lead";
import { DialogoNota } from "@/components/crm/dialogo-nota";
import {
  DialogoTransicao,
  type DadosTransicao,
} from "@/components/crm/dialogo-transicao";
import { Vazio } from "@/components/ui/vazio";
import { Botao } from "@/components/ui/botao";

type Transicao = {
  leadId: string;
  etapaDestino: string;
  etapaOrigem: string;
  chave: ChaveExigente;
  jaMoveu: boolean;
};

export function TelaFunil({ base }: { base: BaseFunil }) {
  const router = useRouter();
  const params = useSearchParams();
  const { periodo } = usePeriodo();

  const [funilId, setFunilId] = useState(
    () => base.funis.find((f) => f.padrao)?.id ?? base.funis[0]?.id ?? "",
  );
  const [leads, setLeads] = useState<LeadCompleto[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const [visual, setVisual] = useState<Visual>("kanban");
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [closerFiltro, setCloserFiltro] = useState("");

  const [abertoId, setAbertoId] = useState<string | null>(params.get("lead"));
  const [leadExterno, setLeadExterno] = useState<LeadCompleto | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);
  const [notaId, setNotaId] = useState<string | null>(null);
  const [transicao, setTransicao] = useState<Transicao | null>(null);
  const [salvandoTransicao, setSalvandoTransicao] = useState(false);

  const etapas = useMemo(
    () =>
      base.etapas
        .filter((e) => e.funil_id === funilId)
        .sort((a, b) => a.ordem - b.ordem),
    [base.etapas, funilId],
  );

  const closersAtivos = useMemo(
    () => base.closers.filter((c) => c.ativo),
    [base.closers],
  );

  const inicioMs = periodo.inicio?.getTime() ?? null;
  const fimMs = periodo.fim?.getTime() ?? null;

  // a carga e identificada por uma chave. enquanto a chave carregada nao
  // bate com a atual, a tela esta carregando. evita setState no corpo do efeito
  const chaveCarga = `${funilId}|${inicioMs}|${fimMs}|${tentativa}`;
  const [chaveCarregada, setChaveCarregada] = useState<string | null>(null);
  const carregando = chaveCarregada !== chaveCarga;

  useEffect(() => {
    if (!funilId) return;
    let ativo = true;

    carregarLeads({
      funilId,
      inicio: inicioMs ? new Date(inicioMs) : null,
      fim: fimMs ? new Date(fimMs) : null,
    })
      .then((dados) => {
        if (!ativo) return;
        setLeads(dados);
        setErro(null);
        setChaveCarregada(chaveCarga);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Falha ao carregar os leads.");
        setChaveCarregada(chaveCarga);
      });

    return () => {
      ativo = false;
    };
  }, [funilId, inicioMs, fimMs, chaveCarga]);

  // ---------------- escrita ----------------

  useEffect(() => {
    if (!abertoId) return;
    let ativo = true;
    recarregarLead(abertoId).then(lead => {
      if (ativo) setLeadExterno(lead);
    }).catch(() => toast.error("Não foi possível abrir os detalhes do lead."));
    return () => { ativo = false; };
  }, [abertoId]);

  useEffect(() => {
    const db = supabaseBrowser();
    const canal = db
      .channel(`funil-${funilId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leads_lustro" },
        () => setTentativa((n) => n + 1),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reunioes_lustro" },
        () => setTentativa((n) => n + 1),
      )
      .subscribe();
    return () => {
      void db.removeChannel(canal);
    };
  }, [funilId]);

  const aplicarLocal = useCallback(
    (id: string, patch: Partial<LeadCompleto>) => {
      setLeads((atuais) =>
        atuais.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      );
      setLeadExterno(atual => atual?.id === id ? { ...atual, ...patch } : atual);
    },
    [],
  );

  const atualizarLead = useCallback(
    async (id: string, patch: TablesUpdate<"leads_lustro">) => {
      const anterior = leads.find((l) => l.id === id) ?? (leadExterno?.id === id ? leadExterno : null);
      if (!anterior) return;

      aplicarLocal(id, patch as Partial<LeadCompleto>);

      const { error } = await supabaseBrowser()
        .from("leads_lustro")
        .update(patch)
        .eq("id", id);

      if (error) {
        aplicarLocal(id, anterior);
        toast.error("Não foi possível salvar.", { description: error.message });
        throw error;
      }
    },
    [leads, leadExterno, aplicarLocal],
  );

  const recarregarUm = useCallback(async (id: string) => {
    const atualizado = await recarregarLead(id);
    if (!atualizado) return;
    setLeads((atuais) => atuais.map((l) => (l.id === id ? atualizado : l)));
    setLeadExterno(atual => atual?.id === id ? atualizado : atual);
  }, []);

  const inserirLead = useCallback(async (id: string) => {
    const novo = await recarregarLead(id);
    if (!novo) return;
    setLeads((atuais) => [novo, ...atuais.filter((l) => l.id !== id)]);
  }, []);

  const persistirEtapa = useCallback(
    async (
      leadId: string,
      etapaDestino: string,
      etapaOrigem: string,
      extra: TablesUpdate<"leads_lustro"> = {},
    ) => {
      const { error } = await supabaseBrowser()
        .from("leads_lustro")
        .update({ etapa_id: etapaDestino, ...extra })
        .eq("id", leadId);

      if (error) {
        aplicarLocal(leadId, { etapa_id: etapaOrigem });
        toast.error("O lead voltou para a etapa anterior.", {
          description: error.message,
        });
        throw error;
      }

      await recarregarUm(leadId);
      return true;
    },
    [aplicarLocal, recarregarUm],
  );

  const moverLead = useCallback(
    (leadId: string, etapaDestino: string) => {
      const lead = leads.find((l) => l.id === leadId);
      const destino = etapas.find((e) => e.id === etapaDestino);
      const origem = etapas.find((e) => e.id === lead?.etapa_id);
      if (!lead || !destino || !origem || destino.id === origem.id) return;

      // movimento para tras e livre e nao apaga dado
      const paraTras = destino.ordem < origem.ordem;

      if (
        exigeDado(destino.chave) &&
        (!paraTras ||
          [
            "reuniao_agendada",
            "ganho",
            "follow_agendamento",
            "follow_pos",
          ].includes(destino.chave))
      ) {
        if (destino.chave === "ganho") {
          setTransicao({
            leadId,
            etapaDestino,
            etapaOrigem: origem.id,
            chave: "ganho",
            jaMoveu: false,
          });
          return;
        }
        setTransicao({
          leadId,
          etapaDestino,
          etapaOrigem: origem.id,
          chave: destino.chave,
          jaMoveu: false,
        });
        return;
      }

      aplicarLocal(leadId, { etapa_id: etapaDestino });
      void persistirEtapa(leadId, etapaDestino, origem.id).catch(() => {});
    },
    [leads, etapas, aplicarLocal, persistirEtapa],
  );

  function cancelarTransicao() {
    if (salvandoTransicao) return;
    if (transicao?.jaMoveu) {
      aplicarLocal(transicao.leadId, { etapa_id: transicao.etapaOrigem });
    }
    setTransicao(null);
  }

  async function confirmarTransicao(dados: DadosTransicao) {
    if (!transicao || salvandoTransicao) return;
    const lead = leads.find((l) => l.id === transicao.leadId);
    if (!lead) return;

    setSalvandoTransicao(true);
    const supabase = supabaseBrowser();

    try {
      if (dados.tipo === "reuniao_agendada") {
        const inicio = new Date(`${dados.data}T${dados.hora}:00-03:00`);
        if (!Number.isFinite(inicio.getTime()) || !dados.closerId)
          throw new Error("Informe data, hora e closer válidos.");
        const fim = new Date(inicio.getTime() + dados.duracao * 60_000);

        const { error } = await supabase.rpc("agendar_reuniao_lustro", {
          p_lead_id: lead.id,
          p_closer_id: dados.closerId,
          p_inicio: inicio.toISOString(),
          p_fim: fim.toISOString(),
        });
        if (error) throw error;

        await recarregarUm(lead.id);
        toast.success("Reunião agendada.");
      }

      if (dados.tipo === "reuniao_realizada" || dados.tipo === "no_show") {
        const novoStatus = dados.tipo === "no_show" ? "no_show" : "realizada";

        const { data: reuniao, error: erroBusca } = await supabase
          .from("reunioes_lustro")
          .select("id, notas")
          .eq("lead_id", lead.id)
          .eq("status", "agendada")
          .order("inicio", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (erroBusca) throw erroBusca;
        if (!reuniao)
          throw new Error(
            "Agende uma reunião antes de registrar o resultado deste lead.",
          );
        const { error } = await supabase.rpc("atualizar_reuniao_lustro", {
          p_reuniao_id: reuniao.id,
          p_status: novoStatus,
          p_notas: (dados.notas.trim() || null) as string, // o banco aceita null
        });
        if (error) throw error;
        await recarregarUm(lead.id);
        toast.success(
          novoStatus === "no_show"
            ? "No show registrado."
            : "Reunião realizada.",
        );
      }

      if (dados.tipo === "follow_agendamento" || dados.tipo === "follow_pos") {
        const { error } = await supabase.rpc("registrar_followup_lustro", {
          p_lead_id: lead.id,
          p_etapa_id: transicao.etapaDestino,
          p_data: dados.data,
          p_notas: (dados.notas.trim() || null) as string,
        });
        if (error) throw error;
        await recarregarUm(lead.id);
        toast.success("Follow-up programado.");
      }

      if (dados.tipo === "perdido") {
        await persistirEtapa(
          lead.id,
          transicao.etapaDestino,
          transicao.etapaOrigem,
          {
            motivo_perda: dados.motivo,
          },
        );
        toast.success("Lead marcado como perdido.");
      }

      if (dados.tipo === "futuro_contato") {
        await persistirEtapa(
          lead.id,
          transicao.etapaDestino,
          transicao.etapaOrigem,
          {
            proximo_contato_em: dados.data,
          },
        );
        toast.success("Lead guardado para contato futuro.");
      }

      setTransicao(null);
    } catch (e) {
      if (transicao.jaMoveu) {
        aplicarLocal(transicao.leadId, { etapa_id: transicao.etapaOrigem });
      }
      toast.error("Não foi possível concluir.", {
        description:
          e && typeof e === "object" && "message" in e
            ? String(e.message)
            : "Tente novamente.",
      });
    } finally {
      setSalvandoTransicao(false);
    }
  }

  async function excluirLead(id: string) {
    const anteriores = leads;
    setLeads((atuais) => atuais.filter((l) => l.id !== id));
    setAbertoId(null);

    const { error } = await supabaseBrowser()
      .from("leads_lustro")
      .delete()
      .eq("id", id);

    if (error) {
      setLeads(anteriores);
      toast.error("Não foi possível excluir o lead.", {
        description: error.message,
      });
      return;
    }
    toast.success("Lead excluído.");
  }

  function agendarPeloCard(leadId: string) {
    const lead = leads.find((l) => l.id === leadId);
    const destino = etapas.find((e) => e.chave === "reuniao_agendada");
    if (!lead || !destino) return;
    setTransicao({
      leadId,
      etapaDestino: destino.id,
      etapaOrigem: lead.etapa_id,
      chave: "reuniao_agendada",
      jaMoveu: false,
    });
  }

  // ---------------- filtros ----------------

  const filtrados = useMemo(() => {
    const termo = chaveBusca(busca);
    const digitos = busca.replace(/\D/g, "");

    return leads.filter((l) => {
      if (categoria === "sem" && l.categoria !== null) return false;
      if (categoria && categoria !== "sem" && l.categoria !== categoria)
        return false;

      if (closerFiltro === "sem" && l.closer_id !== null) return false;
      if (
        closerFiltro &&
        closerFiltro !== "sem" &&
        l.closer_id !== closerFiltro
      ) {
        return false;
      }

      if (!termo) return true;

      const casaTexto =
        chaveBusca(l.nome).includes(termo) ||
        chaveBusca(l.email).includes(termo) ||
        chaveBusca(l.empresa).includes(termo);

      const casaTelefone =
        digitos.length >= 4 && normalizarTelefone(l.telefone).includes(digitos);

      return casaTexto || casaTelefone;
    });
  }, [leads, busca, categoria, closerFiltro]);

  const leadAberto = useMemo(
    () =>
      filtrados.find((l) => l.id === abertoId) ??
      leads.find((l) => l.id === abertoId) ??
      (leadExterno?.id === abertoId ? leadExterno : null),
    [filtrados, leads, abertoId, leadExterno],
  );

  const leadNota = useMemo(
    () => leads.find((l) => l.id === notaId) ?? null,
    [leads, notaId],
  );

  const leadTransicao = useMemo(
    () => leads.find((l) => l.id === transicao?.leadId) ?? null,
    [leads, transicao],
  );

  const etapaTransicao = useMemo(
    () => etapas.find((e) => e.id === transicao?.etapaDestino) ?? null,
    [etapas, transicao],
  );

  // ---------------- render ----------------

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <BarraControles
        funis={base.funis}
        funilId={funilId}
        aoTrocarFunil={setFunilId}
        visual={visual}
        aoTrocarVisual={setVisual}
        busca={busca}
        aoBuscar={setBusca}
        categoria={categoria}
        aoFiltrarCategoria={setCategoria}
        faixas={base.faixas}
        closers={closersAtivos}
        closerId={closerFiltro}
        aoFiltrarCloser={setCloserFiltro}
        aoNovoLead={() => setNovoAberto(true)}
        aoExportar={() =>
          baixarCsv(montarCsv(filtrados, base.etapas, base.closers))
        }
        totalFiltrado={filtrados.length}
      />

      <p className="px-6 pb-3 text-[11px] text-dim">
        Filtrando por data de recebimento do lead. Período: {periodo.rotulo}.
      </p>

      {carregando ? (
        <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-muted">
          <Loader2 className="size-4 animate-spin" />
          carregando os leads
        </div>
      ) : erro ? (
        <div className="px-6 pb-6">
          <Vazio
            titulo="Não foi possível carregar o funil"
            frase={erro}
            acao={
              <Botao
                variante="primario"
                tamanho="sm"
                onClick={() => setTentativa((n) => n + 1)}
              >
                Tentar de novo
              </Botao>
            }
          />
        </div>
      ) : leads.length === 0 ? (
        <div className="px-6 pb-6">
          <Vazio
            titulo="Nenhum lead no período"
            frase="Troque o período no seletor acima, ou cadastre um lead manualmente enquanto o webhook do Respondi não está ligado."
            acao={
              <Botao
                variante="primario"
                tamanho="sm"
                onClick={() => setNovoAberto(true)}
              >
                Novo lead
              </Botao>
            }
          />
        </div>
      ) : visual === "kanban" ? (
        <Quadro
          etapas={etapas}
          leads={filtrados}
          faixas={base.faixas}
          regras={base.regras}
          aoMover={moverLead}
          aoAbrir={setAbertoId}
          aoSalvarValor={(id, valor) =>
            void atualizarLead(id, { valor_negociacao: valor }).catch(() => {})
          }
          aoAgendar={agendarPeloCard}
          aoAnotar={setNotaId}
        />
      ) : (
        <Lista
          leads={filtrados}
          etapas={etapas}
          closers={base.closers}
          faixas={base.faixas}
          aoAbrir={setAbertoId}
        />
      )}

      <PainelLead
        key={abertoId ?? "painel-fechado"}
        lead={leadAberto}
        etapas={base.etapas}
        closers={base.closers}
        faixas={base.faixas}
        etiquetas={base.etiquetas}
        regras={base.regras}
        aoFechar={() => setAbertoId(null)}
        aoAtualizar={atualizarLead}
        aoRecarregar={recarregarUm}
        aoExcluir={excluirLead}
      />

      <DialogoNovoLead
        key={novoAberto ? "novo-aberto" : "novo-fechado"}
        aberto={novoAberto}
        aoFechar={() => setNovoAberto(false)}
        funilId={funilId}
        etapas={etapas}
        closers={closersAtivos}
        regras={base.regras}
        aoCriar={async (id) => {
          await inserirLead(id);
          setAbertoId(id);
        }}
      />

      <DialogoNota
        key={notaId ?? "nota-fechada"}
        lead={leadNota}
        aoFechar={() => setNotaId(null)}
        aoSalvar={() => {
          if (notaId) recarregarUm(notaId);
        }}
      />

      <DialogoTransicao
        key={
          transicao
            ? `${transicao.leadId}-${transicao.chave}`
            : "transicao-fechada"
        }
        aberto={Boolean(transicao)}
        chave={transicao?.chave ?? null}
        lead={leadTransicao}
        etapa={etapaTransicao}
        closers={closersAtivos}
        salvando={salvandoTransicao}
        aoConfirmar={confirmarTransicao}
        aoCancelar={cancelarTransicao}
        aoIrParaBastao={() => {
          const id = transicao?.leadId;
          setTransicao(null);
          if (id) router.push(`/propostas/bastao?lead=${id}`);
        }}
      />
    </div>
  );
}
