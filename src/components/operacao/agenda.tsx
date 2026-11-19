
import { useState } from "react";
import { Link } from "@/lib/navegar";
import { addDays, format, startOfWeek } from "date-fns";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dataBr, hoje, horaBr, percentual } from "@/lib/operacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import {
  Cabecalho,
  Cards,
  Escolha,
  Estado,
  Tabela,
  useSalvar,
  useTabela,
} from "./base";
export function Agenda() {
  const reunioes = useTabela("reunioes_lustro"),
    closers = useTabela("closers_lustro"),
    leads = useTabela("leads_lustro");
  const [semana, setSemana] = useState(() =>
    format(
      startOfWeek(new Date(`${hoje()}T12:00:00`), { weekStartsOn: 1 }),
      "yyyy-MM-dd",
    ),
  );
  const [aba, setAba] = useState("Calendário"),
    [closer, setCloser] = useState(""),
    [status, setStatus] = useState("");
  const [aberto, setAberto] = useState(false),
    [leadId, setLead] = useState(""),
    [dia, setDia] = useState(hoje),
    [hora, setHora] = useState("10:00"),
    [duracao, setDuracao] = useState("60"),
    [responsavel, setResponsavel] = useState("");
  const { salvar, salvando } = useSalvar(() => {
    reunioes.recarregar();
    leads.recarregar();
    setAberto(false);
  });
  const dias = Array.from({ length: 7 }, (_, i) =>
    format(addDays(new Date(`${semana}T12:00:00`), i), "yyyy-MM-dd"),
  );
  const lista = reunioes.dados
    .filter(
      (r) =>
        (!closer || r.closer_id === closer) && (!status || r.status === status),
    )
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const naSemana = lista.filter((r) => {
    const d = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Fortaleza",
    }).format(new Date(r.inicio));
    return dias.includes(d);
  });
  const sts = ["agendada", "realizada", "no_show", "cancelada"];
  const nome = (id: string | null) =>
    closers.dados.find((c) => c.id === id)?.nome || "Sem closer";
  async function alterar(id: string, novo: string) {
    await salvar(() =>
      supabaseBrowser().rpc("atualizar_reuniao_lustro", {
        p_reuniao_id: id,
        p_status: novo,
        p_notas: null as unknown as string, // o banco aceita null
      }),
    );
  }
  return (
    <Estado fontes={[reunioes, closers, leads]}>
      <Cabecalho
        titulo="Agenda comercial"
        descricao="Horários de Fortaleza (UTC-3). Navegue por semana para acompanhar a agenda e o comparecimento."
      >
        <Botao
          onClick={() =>
            toast.info("A integração com o Google Agenda chega em breve.")
          }
        >
          Conectar Google Agenda
        </Botao>
        <Botao variante="primario" onClick={() => setAberto(true)}>
          Agendar
        </Botao>
      </Cabecalho>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {["Calendário", "Lista", "Métricas"].map((a) => (
          <Botao
            key={a}
            variante={aba === a ? "primario" : "secundario"}
            onClick={() => setAba(a)}
          >
            {a}
          </Botao>
        ))}
        <div className="ml-auto w-52">
          <Escolha
            valor={closer}
            aoMudar={setCloser}
            opcoes={closers.dados}
            todos="Todos os closers"
          />
        </div>
        <div className="w-44">
          <Escolha
            valor={status}
            aoMudar={setStatus}
            opcoes={sts.map((id) => ({ id, nome: id.replaceAll("_", " ") }))}
            todos="Todos os status"
          />
        </div>
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Botao
          aria-label="Semana anterior"
          onClick={() =>
            setSemana(
              format(addDays(new Date(`${semana}T12:00:00`), -7), "yyyy-MM-dd"),
            )
          }
        >
          Anterior
        </Botao>
        <Botao
          onClick={() =>
            setSemana(
              format(
                startOfWeek(new Date(`${hoje()}T12:00:00`), {
                  weekStartsOn: 1,
                }),
                "yyyy-MM-dd",
              ),
            )
          }
        >
          Hoje
        </Botao>
        <Botao
          aria-label="Próxima semana"
          onClick={() =>
            setSemana(
              format(addDays(new Date(`${semana}T12:00:00`), 7), "yyyy-MM-dd"),
            )
          }
        >
          Próxima
        </Botao>
        <span className="ml-2 text-sm text-muted">
          {dataBr(dias[0])} a {dataBr(dias[6])}
        </span>
      </div>
      {aba === "Calendário" && (
        <div className="overflow-x-auto rounded-lg border border-line">
          <div className="grid min-w-[1000px] grid-cols-[55px_repeat(7,minmax(0,1fr))]">
            <div />
            {dias.map((d) => (
              <div
                key={d}
                className={`border-b border-l border-line px-2 py-3 text-center text-xs ${d === hoje() ? "text-red" : "text-muted"}`}
              >
                {new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(
                  new Date(`${d}T12:00:00`),
                )}{" "}
                {dataBr(d).slice(0, 5)}
              </div>
            ))}
            <div className="relative h-[780px]">
              {Array.from({ length: 13 }, (_, i) => (
                <span
                  key={i}
                  style={{ top: i * 60 }}
                  className="absolute px-2 text-xs text-dim"
                >
                  {i + 8}:00
                </span>
              ))}
            </div>
            {dias.map((d) => (
              <div
                key={d}
                className="relative h-[780px] border-l border-line"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom,transparent,transparent 59px,var(--line-soft) 59px,var(--line-soft) 60px)",
                }}
              >
                {naSemana
                  .filter(
                    (r) =>
                      new Intl.DateTimeFormat("en-CA", {
                        timeZone: "America/Fortaleza",
                      }).format(new Date(r.inicio)) === d,
                  )
                  .map((r) => {
                    const [h, m] = horaBr(r.inicio).split(":").map(Number);
                    const minutos = h * 60 + m - 480;
                    const altura =
                      (new Date(r.fim).getTime() -
                        new Date(r.inicio).getTime()) /
                      60000;
                    return (
                      <Link
                        key={r.id}
                        href={`/crm?lead=${r.lead_id ?? ""}`}
                        style={{
                          top: Math.max(0, Math.min(740, minutos)),
                          minHeight: Math.min(
                            780 - Math.max(0, minutos),
                            Math.max(40, altura),
                          ),
                          borderLeftColor:
                            closers.dados.find((c) => c.id === r.closer_id)
                              ?.cor || "var(--red)",
                        }}
                        className="absolute inset-x-1 overflow-hidden rounded border border-line border-l-2 bg-bg-card p-2 text-xs shadow"
                      >
                        <b>
                          {horaBr(r.inicio)} {r.titulo}
                        </b>
                        <p className="text-muted">
                          {nome(r.closer_id)} / {r.status.replaceAll("_", " ")}
                        </p>
                      </Link>
                    );
                  })}
              </div>
            ))}
          </div>
          {!naSemana.length && (
            <p className="border-t border-line py-4 text-center text-sm text-muted">
              Não há reuniões nesta semana.
            </p>
          )}
        </div>
      )}
      {aba === "Lista" && (
        <Tabela
          colunas={["Data / hora", "Lead", "Closer", "Status", "Ações"]}
          vazio={!lista.length}
        >
          {lista.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap">
                {dataBr(r.inicio)} {horaBr(r.inicio)}
              </td>
              <td>
                <Link
                  className="hover:text-red"
                  href={`/crm?lead=${r.lead_id ?? ""}`}
                >
                  {r.titulo}
                </Link>
              </td>
              <td>{nome(r.closer_id)}</td>
              <td>{r.status.replaceAll("_", " ")}</td>
              <td>
                <div className="flex gap-2">
                  {r.status === "agendada" && (
                    <>
                      <Botao
                        tamanho="sm"
                        disabled={salvando}
                        onClick={() => alterar(r.id, "realizada")}
                      >
                        Realizada
                      </Botao>
                      <Botao
                        tamanho="sm"
                        disabled={salvando}
                        onClick={() => alterar(r.id, "no_show")}
                      >
                        No show
                      </Botao>
                      <Botao
                        tamanho="sm"
                        variante="perigo"
                        disabled={salvando}
                        onClick={() => alterar(r.id, "cancelada")}
                      >
                        Cancelar
                      </Botao>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Tabela>
      )}
      {aba === "Métricas" && (
        <>
          <Cards
            itens={sts.map((s) => ({
              titulo: s.replaceAll("_", " "),
              valor: naSemana.filter((r) => r.status === s).length,
            }))}
          />
          <Tabela
            colunas={[
              "Closer",
              "Agendadas",
              "Realizadas",
              "No show",
              "Canceladas",
              "Comparecimento",
            ]}
            vazio={!closers.dados.length}
          >
            {closers.dados.map((c) => {
              const rs = naSemana.filter((r) => r.closer_id === c.id);
              const n = (s: string) => rs.filter((r) => r.status === s).length;
              return (
                <tr key={c.id}>
                  <td>{c.nome}</td>
                  {sts.map((s) => (
                    <td key={s}>{n(s)}</td>
                  ))}
                  <td>
                    {percentual(n("realizada"), n("realizada") + n("no_show"))}
                  </td>
                </tr>
              );
            })}
          </Tabela>
        </>
      )}
      <Dialogo
        aberto={aberto}
        aoFechar={() => !salvando && setAberto(false)}
        titulo="Agendar reunião"
        descricao="Selecione o lead, o closer e o horário. O sistema verifica conflitos de agenda."
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const ini = new Date(`${dia}T${hora}:00-03:00`);
            await salvar(() =>
              supabaseBrowser().rpc("agendar_reuniao_lustro", {
                p_lead_id: leadId,
                p_closer_id: responsavel,
                p_inicio: ini.toISOString(),
                p_fim: new Date(
                  ini.getTime() + Number(duracao) * 60000,
                ).toISOString(),
              }),
            );
          }}
        >
          <Campo rotulo="LEAD">
            <Escolha
              valor={leadId}
              aoMudar={setLead}
              opcoes={leads.dados}
              todos="Selecione o lead"
            />
          </Campo>
          <Campo rotulo="CLOSER">
            <Escolha
              valor={responsavel}
              aoMudar={setResponsavel}
              opcoes={closers.dados.filter((c) => c.ativo)}
              todos="Selecione o closer"
            />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="DATA">
              <Entrada
                type="date"
                required
                value={dia}
                onChange={(e) => setDia(e.target.value)}
              />
            </Campo>
            <Campo rotulo="HORA">
              <Entrada
                type="time"
                required
                value={hora}
                onChange={(e) => setHora(e.target.value)}
              />
            </Campo>
          </div>
          <Campo rotulo="DURAÇÃO (MINUTOS)">
            <Entrada
              type="number"
              min="15"
              max="480"
              step="15"
              required
              value={duracao}
              onChange={(e) => setDuracao(e.target.value)}
            />
          </Campo>
          <Botao
            variante="primario"
            type="submit"
            disabled={!leadId || !responsavel || salvando}
          >
            {salvando ? "Agendando..." : "Confirmar agendamento"}
          </Botao>
        </form>
      </Dialogo>
    </Estado>
  );
}
