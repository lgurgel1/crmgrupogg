import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, AreaTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { Escolha, erroMensagem } from "./base";

type Tarefa = Tables<"tarefas_lustro">;
type Cliente = Pick<Tables<"clientes_lustro">, "id" | "nome" | "organizacao_id">;

export const ESTADOS_TAREFA = [
  { id: "a_fazer", nome: "A fazer" },
  { id: "fazendo", nome: "Fazendo" },
  { id: "revisao", nome: "Revisão" },
  { id: "concluida", nome: "Concluída" },
];
const PRIORIDADES = [
  { id: "alta", nome: "Alta" },
  { id: "media", nome: "Média" },
  { id: "baixa", nome: "Baixa" },
];
const RESPONSAVEIS = ["Guilherme", "Lucas", "Luis", "Ricardo", "Karina"];

/**
 * Cria ou edita uma tarefa. A empresa da tarefa é sempre a do cliente; sem
 * cliente, na visão do grupo, é preciso escolher a empresa (senão ela some
 * quando você filtra por VoaTech ou Lustro).
 */
export function TarefaDialogo({
  aberto,
  tarefa,
  clientes,
  empresas,
  consolidada,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  tarefa: Tarefa | null;
  clientes: Cliente[];
  empresas: { id: string; nome: string }[];
  consolidada: boolean;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  return (
    <Dialogo aberto={aberto} aoFechar={aoFechar} titulo={tarefa ? "Editar tarefa" : "Nova tarefa"} largura={560}>
      {aberto ? (
        <Formulario key={tarefa?.id ?? "nova"} tarefa={tarefa} clientes={clientes} empresas={empresas} consolidada={consolidada} aoSalvar={aoSalvar} />
      ) : null}
    </Dialogo>
  );
}

function Formulario({
  tarefa,
  clientes,
  empresas,
  consolidada,
  aoSalvar,
}: {
  tarefa: Tarefa | null;
  clientes: Cliente[];
  empresas: { id: string; nome: string }[];
  consolidada: boolean;
  aoSalvar: () => void;
}) {
  const [titulo, setTitulo] = useState(tarefa?.titulo ?? "");
  const [descricao, setDescricao] = useState(tarefa?.descricao ?? "");
  const [cliente, setCliente] = useState(tarefa?.cliente_id ?? "");
  const [empresa, setEmpresa] = useState(tarefa?.organizacao_id ?? "");
  const [prazo, setPrazo] = useState(tarefa?.prazo ?? "");
  const [prioridade, setPrioridade] = useState(tarefa?.prioridade ?? "media");
  const [responsavel, setResponsavel] = useState(tarefa?.responsavel ?? "");
  const [status, setStatus] = useState(tarefa?.status ?? "a_fazer");
  const [salvando, setSalvando] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const precisaEmpresa = consolidada && !cliente;

  async function executar(acao: () => PromiseLike<{ error: unknown }>, mensagem: string) {
    setSalvando(true);
    try {
      const { error } = await acao();
      if (error) throw error;
      toast.success(mensagem);
      aoSalvar();
    } catch (e) {
      toast.error(erroMensagem(e));
    } finally {
      setSalvando(false);
    }
  }

  function salvar() {
    if (!titulo.trim()) { toast.error("Informe o título da tarefa."); return; }
    if (precisaEmpresa && !empresa) { toast.error("Escolha a empresa da tarefa ou um cliente."); return; }
    const dados = {
      titulo: titulo.trim(),
      descricao: descricao.trim() || null,
      cliente_id: cliente || null,
      prazo: prazo || null,
      prioridade,
      responsavel: responsavel.trim() || null,
      status,
      ...(precisaEmpresa && empresa ? { organizacao_id: empresa } : {}),
    };
    const db = supabaseBrowser();
    void executar(
      () => (tarefa ? db.from("tarefas_lustro").update(dados).eq("id", tarefa.id) : db.from("tarefas_lustro").insert(dados)),
      tarefa ? "Tarefa atualizada." : "Tarefa criada.",
    );
  }

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <fieldset disabled={salvando} className="space-y-4">
        <Campo rotulo="TÍTULO">
          <Entrada required autoFocus={!tarefa} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Fazer CRM do cliente" />
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="CLIENTE">
            <Escolha valor={cliente} aoMudar={setCliente} opcoes={clientes} todos="Sem cliente" />
          </Campo>
          {precisaEmpresa ? (
            <Campo rotulo="EMPRESA">
              <Escolha valor={empresa} aoMudar={setEmpresa} opcoes={empresas} todos="Escolha a empresa" />
            </Campo>
          ) : (
            <Campo rotulo="STATUS">
              <Escolha valor={status} aoMudar={setStatus} opcoes={ESTADOS_TAREFA} />
            </Campo>
          )}
        </div>
        {precisaEmpresa ? (
          <Campo rotulo="STATUS">
            <Escolha valor={status} aoMudar={setStatus} opcoes={ESTADOS_TAREFA} />
          </Campo>
        ) : null}
        <Campo rotulo="DESCRIÇÃO">
          <AreaTexto rows={4} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="O que precisa ser feito, links, observações..." />
        </Campo>
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo rotulo="RESPONSÁVEL">
            <Entrada list="responsaveis-tarefa" value={responsavel} onChange={(e) => setResponsavel(e.target.value)} placeholder="Quem faz" />
            <datalist id="responsaveis-tarefa">{RESPONSAVEIS.map((r) => <option key={r} value={r} />)}</datalist>
          </Campo>
          <Campo rotulo="PRAZO">
            <Entrada type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
          </Campo>
          <Campo rotulo="PRIORIDADE">
            <Escolha valor={prioridade} aoMudar={setPrioridade} opcoes={PRIORIDADES} />
          </Campo>
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {tarefa ? (
          confirmarExclusao ? (
            <span className="flex items-center gap-2 text-[12px] text-muted">
              Apagar esta tarefa?
              <Botao type="button" tamanho="sm" variante="perigo" disabled={salvando} onClick={() => void executar(() => supabaseBrowser().from("tarefas_lustro").delete().eq("id", tarefa.id), "Tarefa apagada.")}>Apagar</Botao>
              <Botao type="button" tamanho="sm" variante="fantasma" onClick={() => setConfirmarExclusao(false)}>Cancelar</Botao>
            </span>
          ) : (
            <Botao type="button" tamanho="sm" variante="fantasma" onClick={() => setConfirmarExclusao(true)}><Trash2 />Apagar tarefa</Botao>
          )
        ) : <span />}
        <Botao type="submit" variante="primario" disabled={salvando}>{salvando ? "Salvando..." : tarefa ? "Salvar alterações" : "Criar tarefa"}</Botao>
      </div>
    </form>
  );
}
