import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ptBR } from "date-fns/locale";
import { CalendarDays, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import {
  atalhosRetorno, dataValida, hojeFortaleza, horaValida, horariosRetorno, jaPassou, textoRetorno, textoRetornoCurto, type ValorRetorno,
} from "@/lib/retorno";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Botao } from "@/components/ui/botao";
import { AreaTexto, Entrada } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

const HORARIOS = horariosRetorno();
const paraDate = (iso: string) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a ?? 0, (m ?? 1) - 1, d ?? 1); };
const paraIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Campos do retorno: atalhos, data, horário, observação e prévia. */
export function CamposRetorno({ valor, aoMudar }: { valor: ValorRetorno; aoMudar: (v: ValorRetorno) => void }) {
  const [calendario, setCalendario] = useState(false);
  const agora = new Date();
  const completo = dataValida(valor.data) && horaValida(valor.hora);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {atalhosRetorno(agora).map((a) => (
          <button key={a.id} type="button" disabled={a.desabilitado} onClick={() => aoMudar({ ...valor, data: a.data, hora: a.hora })}
            className={cn("rounded-full border px-3 py-1 text-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              valor.data === a.data && valor.hora === a.hora ? "border-red bg-red/15 text-text" : "border-line text-muted hover:text-text")}>
            {a.rotulo}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className="mb-1.5 block text-[12px] font-semibold">Data</span>
          <Popover open={calendario} onOpenChange={setCalendario}>
            <PopoverTrigger asChild>
              <button type="button" aria-label="Data do retorno" className="flex h-9 w-full items-center gap-2 rounded-md border border-line bg-bg-soft px-3 text-left text-[13px]">
                <CalendarDays className="size-4 text-muted" />
                {dataValida(valor.data) ? `${valor.data.slice(8, 10)}/${valor.data.slice(5, 7)}/${valor.data.slice(0, 4)}` : <span className="text-dim">Escolher</span>}
              </button>
            </PopoverTrigger>
            <PopoverContent className="z-[95] w-auto p-0" align="start">
              <Calendar mode="single" locale={ptBR} weekStartsOn={0}
                selected={dataValida(valor.data) ? paraDate(valor.data) : undefined}
                defaultMonth={dataValida(valor.data) ? paraDate(valor.data) : paraDate(hojeFortaleza(agora))}
                disabled={{ before: paraDate(hojeFortaleza(agora)) }}
                onSelect={(d) => { if (d) { aoMudar({ ...valor, data: paraIso(d) }); setCalendario(false); } }} />
            </PopoverContent>
          </Popover>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-semibold">Horário</span>
          <Entrada aria-label="Horário do retorno" list="gg-horarios-retorno" inputMode="numeric" placeholder="HH:MM" maxLength={5}
            value={valor.hora} onChange={(e) => {
              let v = e.target.value.replace(/[^\d:]/g, "");
              if (/^\d{3,4}$/.test(v)) v = `${v.slice(0, 2)}:${v.slice(2)}`;
              aoMudar({ ...valor, hora: v });
            }} />
          <datalist id="gg-horarios-retorno">{HORARIOS.map((h) => <option key={h} value={h} />)}</datalist>
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[12px] font-semibold">Observação (opcional)</span>
        <AreaTexto aria-label="Observação do retorno" rows={2} placeholder="Ex.: Pediu para ligar depois do almoço" value={valor.nota} onChange={(e) => aoMudar({ ...valor, nota: e.target.value })} />
      </label>
      <p className={cn("rounded-lg border p-3 text-[13px] font-semibold", completo ? "border-red/40 bg-red/5 text-text" : "border-line bg-bg-soft text-muted")}>
        {completo ? `Retorno: ${textoRetorno(valor.data, valor.hora)}` : "Escolha a data e o horário do retorno"}
        {completo && jaPassou(valor.data, valor.hora) ? <span className="mt-1 block text-[12px] font-normal text-red">Esse horário já passou.</span> : null}
      </p>
    </div>
  );
}

/** Salva o retorno pela RPC local; devolve true quando gravou. */
export async function salvarRetorno(leadId: string, valor: ValorRetorno) {
  if (!dataValida(valor.data) || !horaValida(valor.hora)) { toast.error("Escolha uma data e um horário válidos."); return false; }
  const nota = valor.nota.trim();
  const { error } = await supabaseBrowser().rpc("cadencia_agendar_retorno_local", {
    p_lead_id: leadId, p_data: valor.data, p_hora: valor.hora, ...(nota ? { p_nota: nota } : {}),
  });
  if (error) { toast.error(error.message || "Não foi possível agendar o retorno."); return false; }
  toast.success(`Retorno agendado para ${textoRetornoCurto(valor.data, valor.hora)}`);
  return true;
}

export function DialogoRetorno({ leadId, inicial, aoFechar, aoSalvo }: {
  leadId: string;
  inicial?: Partial<ValorRetorno> | undefined;
  aoFechar: () => void;
  aoSalvo?: () => void;
}) {
  const [valor, setValor] = useState<ValorRetorno>({ data: inicial?.data ?? "", hora: inicial?.hora ?? "", nota: inicial?.nota ?? "" });
  const [salvando, setSalvando] = useState(false);
  async function salvar() {
    setSalvando(true);
    const ok = await salvarRetorno(leadId, valor);
    setSalvando(false);
    if (ok) { aoSalvo?.(); aoFechar(); }
  }
  return (
    <Janela titulo="Quando ligar de novo?" aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" disabled={salvando || !valor.data || !valor.hora} onClick={() => void salvar()}>{salvando ? <Loader2 className="animate-spin" /> : null}Agendar retorno</Botao></>}>
      <CamposRetorno valor={valor} aoMudar={setValor} />
    </Janela>
  );
}

/** Janela modal acima dos painéis laterais (z 80). */
export function Janela({ titulo, descricao, aoFechar, children, rodape, largura = 480, bloquear }: {
  titulo: string;
  descricao?: string;
  aoFechar: () => void;
  children: React.ReactNode;
  rodape?: React.ReactNode;
  largura?: number;
  bloquear?: boolean;
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-fade fixed inset-0 z-[80] bg-black/65 backdrop-blur-[2px]" />
        <Dialog.Content style={{ maxWidth: largura }} aria-describedby={descricao ? undefined : undefined}
          onPointerDownOutside={(e) => { if (bloquear) { e.preventDefault(); aoFechar(); } }}
          onEscapeKeyDown={(e) => { if (bloquear) { e.preventDefault(); aoFechar(); } }}
          className="anim-fade fixed top-1/2 left-1/2 z-[81] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-[8px] border border-line bg-bg-card shadow-[0_28px_70px_rgba(0,0,0,0.65)]">
          <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
            <div>
              <Dialog.Title className="font-display text-[16px] font-medium">{titulo}</Dialog.Title>
              <Dialog.Description className={descricao ? "mt-1 text-[12px] text-muted" : "sr-only"}>{descricao ?? titulo}</Dialog.Description>
            </div>
            <button type="button" aria-label="Fechar" onClick={aoFechar} className="-mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-[5px] text-dim hover:bg-bg-soft hover:text-text"><X className="size-4" /></button>
          </div>
          <div className="rolagem-fina max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
          {rodape ? <div className="flex items-center justify-end gap-2 border-t border-line-soft px-5 py-3.5">{rodape}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
