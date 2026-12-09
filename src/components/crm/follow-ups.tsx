import { useMemo, useState } from "react";
import { Instagram, MessageCircle, Mic, Phone, Video } from "lucide-react";
import type { Empresa } from "@/lib/empresa";
import { divisoesFila, textoProximaAcao, type FilaCadencia } from "@/lib/cadencia";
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

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-7">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-secao mb-2">Comercial / Cadência</p>
          <h1 className="font-display text-[26px] font-bold">Follow ups</h1>
          <p className="mt-2 text-[12px] text-muted">
            Ações da empresa selecionada, atualizadas a cada minuto e em tempo real.
          </p>
        </div>
        <div className="rounded-md bg-red/10 px-2.5 py-1.5 text-[12px] font-semibold text-red">
          {partes.atrasados.length} {partes.atrasados.length === 1 ? "vencido" : "vencidos"}
        </div>
      </header>

      <div className="mb-4 inline-flex rounded-lg border border-line bg-bg-soft p-1" role="tablist" aria-label="Período dos follow ups">
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            onClick={() => setAba(item.id)}
            className={cn(
              "flex h-8 items-center gap-2 rounded-md px-3 text-[12px] transition-colors",
              aba === item.id ? "bg-bg-card font-semibold text-text" : "text-muted hover:text-text",
            )}
          >
            {item.rotulo}
            <span className="num text-[10px] text-dim">{partes[item.id].length}</span>
          </button>
        ))}
      </div>

      {carregando ? (
        <p className="py-16 text-center text-sm text-muted">Carregando follow ups...</p>
      ) : erro ? (
        <Vazio
          titulo="Não foi possível carregar a fila"
          frase={erro}
          acao={<Botao onClick={() => void recarregar(true)}>Tentar novamente</Botao>}
        />
      ) : lista.length === 0 ? (
        <Vazio titulo="Nenhum follow up nesta aba" frase="Quando uma ação entrar neste período, ela aparecerá aqui." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-bg-card">
          {lista.map((item) => (
            <LinhaFollowUp key={item.lead_id} item={item} empresas={empresas} />
          ))}
        </div>
      )}
    </div>
  );
}

function LinhaFollowUp({ item, empresas }: { item: FilaCadencia; empresas: Empresa[] }) {
  if (!item.lead_id) return null;
  const organizacao = empresas.find((empresa) => empresa.id === item.organizacao_id);
  const horario = textoProximaAcao(item.proxima_acao_em);
  const Canal = item.canal === "instagram" ? Instagram : item.canal === "whatsapp_audio" ? Mic : item.canal === "whatsapp_video" ? Video : MessageCircle;
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0">
      <div className="min-w-[180px] flex-1">
        <p className="text-[13px] font-semibold">{item.nome ?? "Lead sem nome"}</p>
        <div className="mt-1"><SeloEmpresa empresa={organizacao} /></div>
      </div>
      <p className="w-[110px] text-[12px] text-muted">
        {item.passo_titulo ?? `${item.cadencia_passo ?? 1}ª ação`}
      </p>
      <div className="flex w-[130px] items-center gap-2 text-[12px] text-muted" title={item.canal ?? "WhatsApp"}>
        <Canal className="size-4 shrink-0" />
        <span className="capitalize">{item.canal === "whatsapp_audio" ? "Áudio" : item.canal === "whatsapp_video" ? "Vídeo" : item.canal ?? "WhatsApp"}</span>
      </div>
      <p className={cn("num min-w-[150px] text-[12px]", item.vencido ? "font-semibold text-red" : "text-muted")}>
        {item.vencido && item.minutos_atraso !== null
          ? `Atrasado ${Math.floor(item.minutos_atraso)} min`
          : horario?.texto ?? "Sem horário"}
      </p>
      <Botao variante="primario" tamanho="sm" onClick={() => abrirPainelCadencia(item.lead_id as string)}>
        <Phone /> Executar
      </Botao>
    </div>
  );
}
