

import { useState } from "react";
import { addDays, format } from "date-fns";
import { MOTIVOS_PERDA, type ChaveExigente } from "@/lib/funil";
import type { Closer, Etapa, LeadCompleto } from "@/lib/crm/tipos";
import { Dialogo } from "@/components/ui/dialogo";
import { Botao } from "@/components/ui/botao";
import { Campo, AreaTexto, Entrada } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";

export type DadosTransicao =
  | { tipo: "follow_agendamento" | "follow_pos"; data: string; notas: string }
  | {
      tipo: "reuniao_agendada";
      data: string;
      hora: string;
      closerId: string;
      duracao: number;
    }
  | { tipo: "reuniao_realizada"; notas: string }
  | { tipo: "no_show"; notas: string }
  | { tipo: "perdido"; motivo: string }
  | { tipo: "futuro_contato"; data: string };

const TITULOS: Record<ChaveExigente, { titulo: string; descricao: string }> = {
  follow_agendamento: {
    titulo: "Follow-up para agendamento",
    descricao: "Defina quando retomar o contato para marcar a reunião.",
  },
  follow_pos: {
    titulo: "Follow-up pós reunião",
    descricao: "Defina o próximo contato para acompanhar a decisão do lead.",
  },
  reuniao_agendada: {
    titulo: "Agendar reunião",
    descricao: "A reunião entra na agenda do closer e aparece no card do lead.",
  },
  reuniao_realizada: {
    titulo: "Marcar reunião como realizada",
    descricao: "A reunião agendada deste lead passa para realizada.",
  },
  no_show: {
    titulo: "Registrar no show",
    descricao: "A reunião agendada passa para no show e sai do card.",
  },
  ganho: {
    titulo: "Fechamento",
    descricao:
      "O fechamento acontece na passagem de bastão, que move o lead, cria o cliente e lança as receitas de uma vez.",
  },
  perdido: {
    titulo: "Marcar como perdido",
    descricao:
      "Escolha o motivo. Ele alimenta a leitura de perda nas métricas.",
  },
  futuro_contato: {
    titulo: "Guardar para contato futuro",
    descricao: "Defina quando este lead volta para a fila.",
  },
};

export function DialogoTransicao({
  aberto,
  chave,
  lead,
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
  etapa: Etapa | null;
  closers: Closer[];
  salvando: boolean;
  aoConfirmar: (dados: DadosTransicao) => void;
  aoCancelar: () => void;
  aoIrParaBastao: () => void;
}) {
  // o pai troca a key a cada transicao, entao os campos ja nascem certos
  const [data, setData] = useState(() =>
    format(addDays(new Date(), 1), "yyyy-MM-dd"),
  );
  const [hora, setHora] = useState("10:00");
  const [duracao, setDuracao] = useState(60);
  const [closerId, setCloserId] = useState(
    () => lead?.closer_id ?? closers[0]?.id ?? "",
  );
  const [motivo, setMotivo] = useState<string>(MOTIVOS_PERDA[0]);
  const [notas, setNotas] = useState("");
  const [proximo, setProximo] = useState(() =>
    format(addDays(new Date(), 7), "yyyy-MM-dd"),
  );

  if (!chave || !lead || !etapa) return null;

  const texto = TITULOS[chave];

  function confirmar() {
    if (chave === "follow_agendamento" || chave === "follow_pos") {
      aoConfirmar({ tipo: chave, data: proximo, notas });
    } else if (chave === "reuniao_agendada") {
      aoConfirmar({ tipo: "reuniao_agendada", data, hora, closerId, duracao });
    } else if (chave === "reuniao_realizada") {
      aoConfirmar({ tipo: "reuniao_realizada", notas });
    } else if (chave === "no_show") {
      aoConfirmar({ tipo: "no_show", notas });
    } else if (chave === "perdido") {
      aoConfirmar({ tipo: "perdido", motivo });
    } else if (chave === "futuro_contato") {
      aoConfirmar({ tipo: "futuro_contato", data: proximo });
    }
  }

  const podeConfirmar =
    chave === "reuniao_agendada"
      ? Boolean(data && hora && closerId)
      : chave === "futuro_contato" ||
          chave === "follow_agendamento" ||
          chave === "follow_pos"
        ? Boolean(proximo)
        : true;

  return (
    <Dialogo
      aberto={aberto}
      aoFechar={() => {
        if (!salvando) aoCancelar();
      }}
      titulo={texto.titulo}
      descricao={texto.descricao}
      rodape={
        chave === "ganho" ? (
          <>
            <Botao variante="fantasma" onClick={aoCancelar}>
              Cancelar
            </Botao>
            <Botao variante="primario" onClick={aoIrParaBastao}>
              Ir para a passagem de bastão
            </Botao>
          </>
        ) : (
          <>
            <Botao variante="fantasma" onClick={aoCancelar} disabled={salvando}>
              Cancelar
            </Botao>
            <Botao
              variante="primario"
              onClick={confirmar}
              disabled={salvando || !podeConfirmar}
            >
              {salvando ? "Salvando" : "Confirmar"}
            </Botao>
          </>
        )
      }
    >
      <p className="mb-4 text-[12px] text-muted">
        Lead: <span className="font-semibold text-text">{lead.nome}</span>
      </p>

      {(chave === "follow_agendamento" || chave === "follow_pos") && (
        <div className="space-y-4">
          <Campo rotulo="PRÓXIMO CONTATO">
            <Entrada
              type="date"
              min={format(new Date(), "yyyy-MM-dd")}
              value={proximo}
              onChange={(e) => setProximo(e.target.value)}
            />
          </Campo>
          <Campo rotulo="PLANO DE CONTATO">
            <AreaTexto
              rows={3}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </Campo>
        </div>
      )}
      {chave === "reuniao_agendada" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="DATA">
              <Entrada
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </Campo>
            <Campo rotulo="HORA">
              <Entrada
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
              />
            </Campo>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="CLOSER">
              <Selecao
                valor={closerId}
                aoMudar={setCloserId}
                placeholder="Nenhum closer cadastrado"
                desabilitado={closers.length === 0}
                opcoes={closers.map((c) => ({
                  valor: c.id,
                  rotulo: c.nome,
                  cor: c.cor,
                }))}
              />
            </Campo>
            <Campo rotulo="DURAÇÃO">
              <Selecao
                valor={String(duracao)}
                aoMudar={(v) => setDuracao(Number(v))}
                opcoes={[
                  { valor: "30", rotulo: "30 minutos" },
                  { valor: "45", rotulo: "45 minutos" },
                  { valor: "60", rotulo: "1 hora" },
                  { valor: "90", rotulo: "1 hora e 30" },
                ]}
              />
            </Campo>
          </div>
          {closers.length === 0 ? (
            <p className="text-[11px] text-warn">
              Cadastre um closer em Configurações para conseguir agendar.
            </p>
          ) : null}
        </div>
      ) : null}

      {chave === "reuniao_realizada" || chave === "no_show" ? (
        <Campo
          rotulo="NOTA, OPCIONAL"
          dica="Fica guardada na reunião e no histórico do lead."
        >
          <AreaTexto
            rows={3}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder={
              chave === "no_show"
                ? "O que aconteceu na hora da reunião"
                : "Como foi a conversa"
            }
          />
        </Campo>
      ) : null}

      {chave === "perdido" ? (
        <Campo rotulo="MOTIVO DA PERDA">
          <Selecao
            valor={motivo}
            aoMudar={setMotivo}
            opcoes={MOTIVOS_PERDA.map((m) => ({ valor: m, rotulo: m }))}
          />
        </Campo>
      ) : null}

      {chave === "futuro_contato" ? (
        <Campo
          rotulo="PRÓXIMO CONTATO"
          dica="A data fica no lead e serve de lembrete para retomar."
        >
          <Entrada
            type="date"
            value={proximo}
            onChange={(e) => setProximo(e.target.value)}
          />
        </Campo>
      ) : null}

      {chave === "ganho" ? (
        <p className="text-[13px] leading-relaxed text-muted">
          Ao seguir, o lead vai para o formulário de passagem de bastão já
          selecionado. Ele só entra em Ganho quando você confirmar o fechamento
          lá.
        </p>
      ) : null}
    </Dialogo>
  );
}
