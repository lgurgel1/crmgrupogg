import { useCallback, useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Instagram,
  Loader2,
  MessageCircle,
  Mic,
  Pause,
  Phone,
  Play,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import {
  lerPassoCadencia,
  minutosAteAmanha8,
  temColchetes,
  trechosEntreColchetes,
  type PassoCadencia,
} from "@/lib/cadencia";
import { dataHoraBr } from "@/lib/operacao";
import { formatarTelefone } from "@/lib/utils";
import { Botao } from "@/components/ui/botao";
import { AreaTexto } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";

type LeadResumo = {
  id: string;
  nome: string;
  empresa: string | null;
  telefone: string | null;
};

export function PainelCadencia({
  leadId,
  aoFechar,
  aoAgendar,
}: {
  leadId: string | null;
  aoFechar: () => void;
  aoAgendar: (leadId: string) => void;
}) {
  const [lead, setLead] = useState<LeadResumo | null>(null);
  const [passo, setPasso] = useState<PassoCadencia | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [observacao, setObservacao] = useState("");
  const [tentouLigar, setTentouLigar] = useState(false);
  const [atendeu, setAtendeu] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [processando, setProcessando] = useState(false);

  const carregar = useCallback(async () => {
    if (!leadId) return;
    setCarregando(true);
    try {
      const db = supabaseBrowser();
      const [respostaPasso, respostaLead] = await Promise.all([
        db.rpc("cadencia_passo_atual", { p_lead_id: leadId }),
        db.from("leads_lustro").select("id,nome,empresa,telefone").eq("id", leadId).single(),
      ]);
      if (respostaPasso.error) throw respostaPasso.error;
      if (respostaLead.error) throw respostaLead.error;
      const atual = lerPassoCadencia(respostaPasso.data);
      setLead(respostaLead.data);
      setPasso(atual);
      setMensagem(atual.mensagem);
      setTentouLigar(false);
      setAtendeu(false);
    } catch (erro) {
      toast.error("Não foi possível abrir o passo.", {
        description: erro instanceof Error ? erro.message : "Tente novamente.",
      });
    } finally {
      setCarregando(false);
    }
  }, [leadId]);

  useEffect(() => {
    if (leadId) void carregar();
  }, [leadId, carregar]);

  async function registrarLigacao(respondeu: boolean) {
    if (!leadId || processando) return;
    setProcessando(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("cadencia_registrar_ligacao", {
        p_lead_id: leadId,
        p_atendeu: respondeu,
        p_descricao: observacao.trim() || undefined,
      });
      if (error) throw error;
      if (respondeu) {
        toast.success("Cadência encerrada, lead em Contatado");
        await carregar();
        setAtendeu(true);
      } else {
        const atual = lerPassoCadencia(data);
        setPasso(atual);
        setMensagem(atual.mensagem);
        setTentouLigar(true);
        toast.success("Ligação não atendida registrada.");
      }
    } catch (erro) {
      toast.error("Não foi possível registrar a ligação.", {
        description: erro instanceof Error ? erro.message : "Tente novamente.",
      });
    } finally {
      setProcessando(false);
    }
  }

  async function concluirPasso() {
    if (!leadId || processando) return;
    setProcessando(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("cadencia_concluir_passo", {
        p_lead_id: leadId,
      });
      if (error) throw error;
      const proximo = lerPassoCadencia(data);
      if (proximo.concluida) {
        toast.success("Cadência finalizada, lead movido para Futuro contato");
      } else {
        toast.success(
          `Próximo passo: ${proximo.titulo}${proximo.proxima_acao_em ? ` em ${dataHoraBr(proximo.proxima_acao_em)}` : ""}`,
        );
      }
      await carregar();
    } catch (erro) {
      toast.error("Não foi possível concluir o passo.", {
        description: erro instanceof Error ? erro.message : "Tente novamente.",
      });
    } finally {
      setProcessando(false);
    }
  }

  async function acaoSimples(acao: "respondeu" | "pausar" | "retomar" | "iniciar") {
    if (!leadId || processando) return;
    setProcessando(true);
    try {
      const db = supabaseBrowser();
      const resultado =
        acao === "respondeu"
          ? await db.rpc("cadencia_marcar_respondeu", { p_lead_id: leadId })
          : acao === "pausar"
            ? await db.rpc("cadencia_pausar", { p_lead_id: leadId })
            : acao === "retomar"
              ? await db.rpc("cadencia_retomar", { p_lead_id: leadId })
              : await db.rpc("cadencia_iniciar", { p_lead_id: leadId });
      if (resultado.error) throw resultado.error;
      toast.success(
        acao === "respondeu"
          ? "Resposta registrada e cadência atualizada."
          : acao === "pausar"
            ? "Cadência pausada."
            : acao === "retomar"
              ? "Cadência retomada."
              : "Cadência iniciada.",
      );
      await carregar();
    } catch (erro) {
      toast.error("Não foi possível atualizar a cadência.", {
        description: erro instanceof Error ? erro.message : "Tente novamente.",
      });
    } finally {
      setProcessando(false);
    }
  }

  async function adiar(minutos: number) {
    if (!leadId || processando || !minutos) return;
    setProcessando(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("cadencia_adiar", {
        p_lead_id: leadId,
        p_minutos: minutos,
      });
      if (error) throw error;
      toast.success(`Próxima ação adiada para ${dataHoraBr(data)}.`);
      await carregar();
    } catch (erro) {
      toast.error("Não foi possível adiar.", {
        description: erro instanceof Error ? erro.message : "Tente novamente.",
      });
    } finally {
      setProcessando(false);
    }
  }

  async function copiar(texto: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success(`${rotulo} copiado.`);
    } catch {
      toast.error("Não foi possível copiar. Selecione o texto manualmente.");
    }
  }

  const ativa = passo?.cadencia_status === "ativa" || passo?.cadencia_status === "pausada";
  const mostrarMensagem = Boolean(passo?.tem_passo && (!passo.exige_ligacao || tentouLigar));
  const pendenteColchetes = temColchetes(mensagem);
  const whatsapp = passo?.whatsapp?.replace(/\D/g, "") || "";
  const instagram = passo?.instagram?.replace(/^@/, "").replace(/\/$/, "") || "";
  const audio = passo?.canal === "whatsapp_audio";
  const video = passo?.canal === "whatsapp_video";
  const canalInstagram = passo?.canal === "instagram";

  function abrirWhatsApp(comMensagem: boolean) {
    if (!whatsapp) return;
    const texto = comMensagem ? `?text=${encodeURIComponent(mensagem)}` : "";
    window.open(`https://wa.me/${whatsapp}${texto}`, "_blank", "noopener,noreferrer");
  }

  return (
    <Dialog.Root open={Boolean(leadId)} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-fade fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px]" />
        <Dialog.Content className="anim-fade fixed inset-0 z-[71] flex flex-col border-line bg-bg-card shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[520px] sm:border-l">
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <p className="label-secao mb-1">Executar passo</p>
              <Dialog.Title className="truncate font-display text-[18px] font-bold">
                {lead?.nome ?? "Follow up"}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12px] text-muted">
                {[lead?.empresa, formatarTelefone(lead?.telefone)].filter(Boolean).join(" · ") || "Dados do lead"}
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Fechar follow up" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-dim hover:bg-bg-soft hover:text-text">
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <div className="rolagem-fina flex-1 overflow-y-auto p-5">
            {carregando ? (
              <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted">
                <Loader2 className="size-4 animate-spin" /> Carregando passo
              </div>
            ) : passo ? (
              <div className="space-y-5">
                {passo.tem_passo ? (
                  <header className="rounded-lg border border-line bg-bg-soft p-4">
                    <p className="text-[11px] font-bold text-red">
                      Dia {passo.dia} · Passo {passo.passo} de {passo.total_passos} · {passo.titulo}
                    </p>
                    {passo.objetivo ? <p className="mt-2 text-[13px] font-semibold">{passo.objetivo}</p> : null}
                    {passo.acao ? <p className="mt-1 text-[12px] leading-relaxed text-muted">{passo.acao}</p> : null}
                  </header>
                ) : null}

                {atendeu ? (
                  <div className="rounded-lg border border-ok/30 bg-ok/5 p-4">
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-ok">
                      <CheckCircle2 className="size-4" /> Lead em Contatado
                    </p>
                    <Botao className="mt-3 w-full" variante="primario" onClick={() => leadId && aoAgendar(leadId)}>
                      <CalendarDays /> Agendar reunião
                    </Botao>
                  </div>
                ) : null}

                {passo.tem_passo && passo.exige_ligacao && !tentouLigar && !atendeu ? (
                  <section className="space-y-3">
                    <Botao
                      variante="primario"
                      className="h-12 w-full text-[14px]"
                      disabled={!whatsapp || processando}
                      onClick={() => abrirWhatsApp(false)}
                    >
                      <Phone /> Ligar no WhatsApp
                    </Botao>
                    {!whatsapp ? <AlertaSemCanal texto="Este lead não tem WhatsApp; os botões de ligação e mensagem estão desabilitados." /> : null}
                    <AreaTexto
                      aria-label="Observação da ligação"
                      rows={2}
                      value={observacao}
                      onChange={(event) => setObservacao(event.target.value)}
                      placeholder="Observação da ligação, opcional"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Botao variante="primario" disabled={processando} onClick={() => void registrarLigacao(true)}>
                        <Check /> Atendeu
                      </Botao>
                      <Botao disabled={processando} onClick={() => void registrarLigacao(false)}>
                        <Phone /> Não atendeu
                      </Botao>
                    </div>
                  </section>
                ) : null}

                {mostrarMensagem ? (
                  <section className="space-y-3">
                    {passo.instrucoes ? (
                      <div className="rounded-lg border border-warn/30 bg-warn/5 p-3 text-[12px] leading-relaxed text-muted">
                        <p className="mb-1 flex items-center gap-2 font-semibold text-warn">
                          {audio ? <Mic className="size-4" /> : video ? <Video className="size-4" /> : <MessageCircle className="size-4" />}
                          {audio ? "Roteiro do áudio" : video ? "Roteiro do vídeo" : "Orientações"}
                        </p>
                        {passo.instrucoes}
                      </div>
                    ) : null}
                    <div>
                      <p className="label-secao mb-2">
                        {audio ? "Roteiro do áudio" : video ? "Mensagem e roteiro do vídeo" : canalInstagram ? "DM do Instagram" : "Mensagem"}
                      </p>
                      <div className="mb-2 rounded-lg border border-line bg-bg-soft p-3 text-[12px] leading-relaxed whitespace-pre-wrap">
                        {trechosEntreColchetes(mensagem).map((trecho, indice) =>
                          trecho.startsWith("[") && trecho.endsWith("]") ? (
                            <mark key={indice} className="rounded bg-warn/20 px-0.5 text-warn">{trecho}</mark>
                          ) : (
                            <span key={indice}>{trecho}</span>
                          ),
                        )}
                      </div>
                      <AreaTexto
                        aria-label="Mensagem editável"
                        rows={7}
                        value={mensagem}
                        onChange={(event) => setMensagem(event.target.value)}
                      />
                    </div>
                    {pendenteColchetes ? (
                      <p className="flex items-center gap-2 text-[11px] font-semibold text-warn">
                        <AlertTriangle className="size-3.5" /> Troque o texto entre colchetes antes de enviar
                      </p>
                    ) : null}
                    {!whatsapp && !canalInstagram ? <AlertaSemCanal texto="Este lead não tem WhatsApp; os botões do canal estão desabilitados." /> : null}

                    {canalInstagram ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-center text-[11px] text-muted">
                          {["Curtir 3 posts", "Comentar em 1", "Mandar DM"].map((item) => (
                            <span key={item} className="rounded-md border border-line bg-bg-soft p-2"><Check className="mx-auto mb-1 size-3.5 text-ok" />{item}</span>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Botao disabled={!instagram} onClick={() => window.open(`https://instagram.com/${instagram}`, "_blank", "noopener,noreferrer")}>
                            <Instagram /> Abrir Instagram
                          </Botao>
                          <Botao onClick={() => void copiar(mensagem, "DM")}><Copy /> Copiar DM</Botao>
                        </div>
                      </div>
                    ) : audio ? (
                      <div className="grid grid-cols-2 gap-2">
                        <Botao onClick={() => void copiar(mensagem, "Roteiro")}><Copy /> Copiar roteiro</Botao>
                        <Botao variante="primario" disabled={!whatsapp} onClick={() => abrirWhatsApp(false)}><MessageCircle /> Abrir conversa</Botao>
                      </div>
                    ) : (
                      <Botao
                        variante="primario"
                        className="w-full"
                        disabled={!whatsapp || pendenteColchetes}
                        onClick={() => abrirWhatsApp(true)}
                      >
                        <MessageCircle /> Abrir WhatsApp com a mensagem
                      </Botao>
                    )}

                    <Botao className="w-full" disabled={processando} onClick={() => void concluirPasso()}>
                      <CheckCircle2 /> Feito, agendar próximo
                    </Botao>
                  </section>
                ) : null}

                {!passo.tem_passo && !atendeu ? (
                  <p className="rounded-lg border border-line bg-bg-soft p-4 text-center text-[12px] text-muted">
                    Não há um passo ativo agora. Você pode iniciar a cadência no rodapé.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="py-16 text-center text-sm text-muted">Não foi possível carregar os dados deste lead.</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
            {ativa ? (
              <>
                <Botao variante="fantasma" disabled={processando} onClick={() => void acaoSimples("respondeu")}>Lead respondeu</Botao>
                <div className="w-[132px]">
                  <Selecao
                    valor=""
                    aoMudar={(valor) => void adiar(Number(valor))}
                    placeholder="Adiar"
                    tamanho="sm"
                    opcoes={[
                      { valor: "15", rotulo: "15 min" },
                      { valor: "60", rotulo: "1 hora" },
                      { valor: "180", rotulo: "3 horas" },
                      { valor: String(minutosAteAmanha8()), rotulo: "Amanhã às 8h" },
                    ]}
                  />
                </div>
                <Botao variante="fantasma" disabled={processando} onClick={() => void acaoSimples(passo?.cadencia_status === "pausada" ? "retomar" : "pausar")}>
                  {passo?.cadencia_status === "pausada" ? <Play /> : <Pause />}
                  {passo?.cadencia_status === "pausada" ? "Retomar" : "Pausar"}
                </Botao>
              </>
            ) : (
              <Botao variante="primario" disabled={processando || !leadId} onClick={() => void acaoSimples("iniciar")}>
                <Play /> Iniciar cadência
              </Botao>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function AlertaSemCanal({ texto }: { texto: string }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-warn/30 bg-warn/5 p-3 text-[11px] leading-relaxed text-warn">
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {texto}
    </p>
  );
}
