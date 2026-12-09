import { useState } from "react";
import { addDays, format } from "date-fns";
import { MOTIVOS_PERDA, type ChaveExigente } from "@/lib/funil";
import type { Closer, Etapa, LeadCompleto } from "@/lib/crm/tipos";
import { Dialogo } from "@/components/ui/dialogo";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";

export type DadosTransicao =
  | { tipo: "reuniao_agendada"; data: string; hora: string; closerId: string; duracao: number }
  | { tipo: "perdido"; motivo: string }
  | { tipo: "futuro_contato"; data: string }
  | { tipo: "ganho" };

const TITULOS: Record<ChaveExigente, { titulo: string; descricao: string }> = {
  reuniao_agendada: { titulo: "Agendar reunião", descricao: "A reunião entra na agenda do closer e o lead vai para Reunião agendada." },
  ganho: { titulo: "Marcar como ganho", descricao: "Confirme o fechamento antes de mover o lead." },
  perdido: { titulo: "Marcar como perdido", descricao: "O motivo é obrigatório e fica no histórico do lead." },
  futuro_contato: { titulo: "Guardar para futuro contato", descricao: "Se quiser, escolha uma data para retomar o contato." },
};

export function DialogoTransicao({
  aberto,
  chave,
  lead,
  quantidade = 1,
  etapa,
  closers,
  salvando,
  aoConfirmar,
  aoCancelar,
  aoIrParaBastao,
}: {
  aberto: boolean;
  chave: ChaveExigente | null;
  lead: LeadCompleto | null;
  quantidade?: number;
  etapa: Etapa | null;
  closers: Closer[];
  salvando: boolean;
  aoConfirmar: (dados: DadosTransicao) => void;
  aoCancelar: () => void;
  aoIrParaBastao: () => void;
}) {
  const [data, setData] = useState(() => format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [hora, setHora] = useState("10:00");
  const [duracao, setDuracao] = useState(60);
  const [closerId, setCloserId] = useState(() => lead?.closer_id ?? closers[0]?.id ?? "");
  const [motivo, setMotivo] = useState("");
  const [proximo, setProximo] = useState("");

  if (!chave || !etapa || (!lead && quantidade === 1)) return null;
  const texto = TITULOS[chave];
  const varios = quantidade > 1;

  function confirmar() {
    if (chave === "reuniao_agendada") aoConfirmar({ tipo: chave, data, hora, closerId, duracao });
    else if (chave === "perdido" && motivo.trim()) aoConfirmar({ tipo: chave, motivo: motivo.trim() });
    else if (chave === "futuro_contato") aoConfirmar({ tipo: chave, data: proximo });
    else if (chave === "ganho") aoConfirmar({ tipo: "ganho" });
  }

  const podeConfirmar = chave === "reuniao_agendada"
    ? Boolean(data && hora && closerId)
    : chave === "perdido"
      ? Boolean(motivo.trim())
      : true;

  return (
    <Dialogo
      aberto={aberto}
      aoFechar={() => { if (!salvando) aoCancelar(); }}
      titulo={texto.titulo}
      descricao={texto.descricao}
      rodape={
        chave === "ganho" && !varios ? (
          <><Botao variante="fantasma" onClick={aoCancelar}>Cancelar</Botao><Botao variante="primario" onClick={aoIrParaBastao}>Ir para a passagem de bastão</Botao></>
        ) : (
          <><Botao variante="fantasma" onClick={aoCancelar} disabled={salvando}>Cancelar</Botao><Botao variante="primario" onClick={confirmar} disabled={salvando || !podeConfirmar}>{salvando ? "Salvando" : chave === "ganho" ? "Confirmar ganho" : "Confirmar"}</Botao></>
        )
      }
    >
      <p className="mb-4 text-[12px] text-muted">
        {varios ? <><span className="font-semibold text-text">{quantidade} leads</span> selecionados</> : <>Lead: <span className="font-semibold text-text">{lead?.nome}</span></>}
      </p>

      {chave === "reuniao_agendada" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="DATA"><Entrada type="date" value={data} onChange={(event) => setData(event.target.value)} /></Campo>
            <Campo rotulo="HORA"><Entrada type="time" value={hora} onChange={(event) => setHora(event.target.value)} /></Campo>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="CLOSER">
              <Selecao valor={closerId} aoMudar={setCloserId} placeholder="Nenhum closer cadastrado" desabilitado={closers.length === 0} opcoes={closers.map((closer) => ({ valor: closer.id, rotulo: closer.nome, cor: closer.cor }))} />
            </Campo>
            <Campo rotulo="DURAÇÃO">
              <Selecao valor={String(duracao)} aoMudar={(valor) => setDuracao(Number(valor))} opcoes={[{ valor: "30", rotulo: "30 minutos" }, { valor: "45", rotulo: "45 minutos" }, { valor: "60", rotulo: "1 hora" }, { valor: "90", rotulo: "1 hora e 30" }]} />
            </Campo>
          </div>
          {closers.length === 0 ? <p className="text-[11px] text-warn">Cadastre um closer em Configurações para conseguir agendar.</p> : null}
        </div>
      ) : null}

      {chave === "perdido" ? (
        <Campo rotulo="MOTIVO DA PERDA" dica="Escolha um atalho ou escreva outro motivo.">
          <div className="mb-3 flex flex-wrap gap-2">
            {MOTIVOS_PERDA.map((item) => <Botao key={item} tamanho="sm" variante={motivo === item ? "primario" : "secundario"} onClick={() => setMotivo(item)}>{item}</Botao>)}
          </div>
          <Entrada aria-label="Motivo da perda" value={motivo} onChange={(event) => setMotivo(event.target.value)} placeholder="Descreva o motivo" autoFocus />
        </Campo>
      ) : null}

      {chave === "futuro_contato" ? <Campo rotulo="RETOMAR EM, OPCIONAL"><Entrada type="date" value={proximo} onChange={(event) => setProximo(event.target.value)} /></Campo> : null}

      {chave === "ganho" ? <p className="text-[13px] leading-relaxed text-muted">{varios ? "Os leads selecionados serão movidos para Ganho. O cadastro de cliente e contrato deve ser concluído depois, individualmente." : "Ao seguir, o lead vai para a passagem de bastão. Ele só entra em Ganho quando você confirmar o fechamento lá."}</p> : null}
    </Dialogo>
  );
}
