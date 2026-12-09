import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, CheckCircle2, Instagram, MessageCircle, Mic, Phone, Video } from "lucide-react";
import type { Empresa } from "@/lib/empresa";
import {
  chaveAcaoFila,
  divisoesFila,
  formatarHorarioAcao,
  formatarTempoRelativo,
  rotuloAcaoFila,
  textoDaAcao,
  type FilaCadencia,
  type TipoAcaoFila,
} from "@/lib/cadencia";
import { usarFilaCadencia } from "@/lib/usar-fila-cadencia";
import { abrirPainelCadencia } from "@/lib/painel-cadencia";
import { SeloEmpresa } from "@/components/crm/selo-empresa";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/vazio";
import { cn } from "@/lib/utils";

type Aba = "atrasados" | "hoje" | "proximos";
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "atrasados", rotulo: "Atrasados" },
  { id: "hoje", rotulo: "Hoje" },
  { id: "proximos", rotulo: "Próximos" },
];

export function FollowUps({ empresa, empresas }: { empresa: Empresa; empresas: Empresa[] }) {
  const { fila, carregando, erro, recarregar } = usarFilaCadencia(empresa);
  const [aba, setAba] = useState<Aba>("atrasados");
  const partes = useMemo(() => divisoesFila(fila), [fila]);
  const lista = partes[aba];
  const primeiraProxima = partes.proximos[0];

  useEffect(() => {
    if (!carregando && partes.atrasados.length === 0 && partes.hoje.length === 0 && partes.proximos.length > 0) setAba("proximos");
  }, [carregando, partes.atrasados.length, partes.hoje.length, partes.proximos.length]);

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-7">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-secao mb-2">Comercial / Cadência</p>
          <h1 className="font-display text-[26px] font-bold">Follow ups</h1>
          <p className="mt-2 text-[12px] text-muted">Cadências, retornos e reuniões da empresa selecionada, em uma única fila.</p>
        </div>
        <div className="rounded-md bg-red/10 px-2.5 py-1.5 text-[12px] font-semibold text-red">
          {partes.atrasados.length} {partes.atrasados.length === 1 ? "vencido" : "vencidos"}
        </div>
      </header>

      <div className="mb-4 inline-flex rounded-lg border border-line bg-bg-soft p-1" role="tablist" aria-label="Período dos follow ups">
        {ABAS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={aba === item.id} onClick={() => setAba(item.id)} className={cn("flex h-8 items-center gap-2 rounded-md px-3 text-[12px] transition-colors", aba === item.id ? "bg-bg-card font-semibold text-text" : "text-muted hover:text-text")}>
            {item.rotulo}<span className="num text-[10px] text-dim">{partes[item.id].length}</span>
          </button>
        ))}
      </div>

      {!carregando && !erro && partes.atrasados.length === 0 && partes.hoje.length === 0 && primeiraProxima ? (
        <p className="mb-4 rounded-lg border border-ok/25 bg-ok/5 px-4 py-3 text-[12px] text-ok">
          Nada pendente agora. Próxima ação: {primeiraProxima.nome ?? "lead"} · {primeiraProxima.proxima_acao_em ? formatarHorarioAcao(primeiraProxima.proxima_acao_em) : "sem horário"}
        </p>
      ) : null}

      {carregando ? (
        <p className="py-16 text-center text-sm text-muted">Carregando follow ups...</p>
      ) : erro ? (
        <Vazio titulo="Não foi possível carregar a fila" frase={erro} acao={<Botao onClick={() => void recarregar(true)}>Tentar novamente</Botao>} />
      ) : lista.length === 0 ? (
        <Vazio titulo="Nenhuma ação nesta aba" frase="Quando uma ação entrar neste período, ela aparecerá aqui." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-bg-card">
          {lista.map((item) => <LinhaFollowUp key={chaveAcaoFila(item)} item={item} empresas={empresas} />)}
        </div>
      )}
    </div>
  );
}

function LinhaFollowUp({ item, empresas }: { item: FilaCadencia; empresas: Empresa[] }) {
  if (!item.lead_id) return null;
  const organizacao = empresas.find((empresa) => empresa.id === item.organizacao_id);
  const tipo = (item.tipo_acao ?? "cadencia") as TipoAcaoFila;
  const Icone = tipo === "confirmar_reuniao" ? CalendarDays : tipo === "resultado_reuniao" ? CheckCircle2 : tipo === "retorno" ? Phone
    : item.canal === "instagram" ? Instagram : item.canal === "whatsapp_audio" ? Mic : item.canal === "whatsapp_video" ? Video : MessageCircle;
  const botao = tipo === "confirmar_reuniao" ? "Confirmar" : tipo === "resultado_reuniao" ? "Registrar" : "Executar";
  const horario = item.vencido
    ? `Atrasado ${formatarTempoRelativo(item.minutos_atraso ?? 0)}`
    : item.proxima_acao_em ? formatarHorarioAcao(item.proxima_acao_em) : "Sem horário";

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0">
      <div className="min-w-[180px] flex-1">
        <p className="text-[13px] font-semibold">{item.nome ?? "Lead sem nome"}</p>
        <div className="mt-1"><SeloEmpresa empresa={organizacao} /></div>
      </div>
      <div className="min-w-[220px] flex-[1.4]">
        <p className="text-[12px] font-medium">{rotuloAcaoFila(item)}</p>
        {tipo === "cadencia" ? <p className="mt-1 text-[11px] text-muted">{textoDaAcao(item.canal, item.exige_ligacao)}</p> : null}
      </div>
      <div className="flex w-[130px] items-center gap-2 text-[12px] text-muted"><Icone className="size-4 shrink-0" /><span>{tipo === "cadencia" ? "Cadência" : tipo === "retorno" ? "Retorno" : "Reunião"}</span></div>
      <p className={cn("num min-w-[150px] text-[12px]", item.vencido ? "font-semibold text-red" : "text-muted")}>{horario}</p>
      <Botao variante={item.vencido ? "perigo" : "primario"} tamanho="sm" onClick={() => abrirPainelCadencia(item.lead_id as string, tipo, item.reuniao_id)}>
        {tipo === "resultado_reuniao" ? <Check /> : tipo === "confirmar_reuniao" ? <CalendarDays /> : <Phone />}{botao}
      </Botao>
    </div>
  );
}
