import { Check } from "lucide-react";
import { DIFICULDADES, FAIXAS_FATURAMENTO, ONDE_INVESTE, itensBlindar, type Bant } from "@/lib/modo-ligacao";
import { AreaTexto, Entrada } from "@/components/ui/campo";
import { Botao } from "@/components/ui/botao";
import { cn } from "@/lib/utils";

type Definir = (patch: Partial<Bant>) => void;

export function Chips<T extends string | boolean>({ rotulo, opcoes, valor, aoMudar }: {
  rotulo: string;
  opcoes: { valor: T; rotulo: string }[];
  valor: T | undefined;
  aoMudar: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[12px] font-semibold">{rotulo}</legend>
      <div className="flex flex-wrap gap-1.5">
        {opcoes.map((o) => (
          <button
            key={String(o.valor)}
            type="button"
            aria-pressed={valor === o.valor}
            onClick={() => aoMudar(o.valor)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[12px] transition-colors",
              valor === o.valor ? "border-red bg-red/15 text-text font-semibold" : "border-line bg-bg-soft text-muted hover:text-text",
            )}
          >
            {o.rotulo}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const simNao = [{ valor: true, rotulo: "Sim" }, { valor: false, rotulo: "Não" }];
const texto = (lista: string[]) => lista.map((v) => ({ valor: v, rotulo: v }));
const numero = (v: string) => (v.trim() === "" ? undefined : Number(v.replace(/\./g, "").replace(",", ".")) || 0);

function CampoTexto({ rotulo, valor, aoMudar, tipo = "texto", prefixo }: {
  rotulo: string; valor: string | number | undefined; aoMudar: (v: string) => void; tipo?: "texto" | "numero" | "longo"; prefixo?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-semibold">{rotulo}</span>
      {tipo === "longo" ? (
        <AreaTexto rows={3} value={valor ?? ""} onChange={(e) => aoMudar(e.target.value)} />
      ) : (
        <div className="flex items-center gap-2">
          {prefixo ? <span className="text-[12px] text-muted">{prefixo}</span> : null}
          <Entrada inputMode={tipo === "numero" ? "decimal" : undefined} value={valor ?? ""} onChange={(e) => aoMudar(e.target.value)} />
        </div>
      )}
    </label>
  );
}

function Checagem({ rotulo, marcado, desabilitado, aoMudar }: { rotulo: string; marcado: boolean; desabilitado?: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className={cn("flex items-center gap-2.5 rounded-lg border border-line bg-bg-soft px-3 py-2.5 text-[13px]", desabilitado && "opacity-50")}>
      <input type="checkbox" className="size-4 accent-[var(--red)]" checked={marcado} disabled={desabilitado} onChange={(e) => aoMudar(e.target.checked)} />
      {rotulo}
    </label>
  );
}

export function CamposEtapa({ chave, bant, definir, reuniaoTexto, aoAgendar, aoHesitou, aoAgoraNao, aoAbrirComparecimento }: {
  chave: string;
  bant: Bant;
  definir: Definir;
  reuniaoTexto: string | null;
  aoAgendar: () => void;
  aoHesitou: () => void;
  aoAgoraNao: () => void;
  aoAbrirComparecimento: () => void;
}) {
  switch (chave) {
    case "abertura":
    case "interesse":
      return (
        <div className="space-y-4">
          <Chips rotulo="Pode falar agora?" opcoes={[{ valor: true, rotulo: "Sim" }, { valor: false, rotulo: "Agora não" }]} valor={bant.pode_falar}
            aoMudar={(v) => { definir({ pode_falar: v }); if (!v) aoAgoraNao(); }} />
          {chave === "interesse" ? <Chips rotulo="Já conhecia a Voatec?" opcoes={simNao} valor={bant.conhecia} aoMudar={(v) => definir({ conhecia: v })} /> : null}
        </div>
      );
    case "need":
      return (
        <div className="space-y-4">
          <Chips rotulo="Maior dificuldade" opcoes={texto(DIFICULDADES)} valor={bant.dificuldade} aoMudar={(v) => definir({ dificuldade: v })} />
          {bant.dificuldade === "Outra" ? <CampoTexto rotulo="Qual dificuldade?" valor={bant.dificuldade_outra} aoMudar={(v) => definir({ dificuldade_outra: v })} /> : null}
          <div className="grid grid-cols-2 gap-3">
            <CampoTexto rotulo="Vendas por mês" tipo="numero" valor={bant.vendas_mes} aoMudar={(v) => definir({ vendas_mes: numero(v) })} />
            <CampoTexto rotulo="Ticket médio" tipo="numero" prefixo="R$" valor={bant.ticket_medio} aoMudar={(v) => definir({ ticket_medio: numero(v) })} />
          </div>
          <CampoTexto rotulo="Impacto se continuar assim" tipo="longo" valor={bant.impacto} aoMudar={(v) => definir({ impacto: v })} />
        </div>
      );
    case "timing":
      return (
        <div className="space-y-4">
          <Chips rotulo="É prioridade agora?" opcoes={[{ valor: "agora" as const, rotulo: "Agora" }, { valor: "mais_pra_frente" as const, rotulo: "Mais pra frente" }]} valor={bant.prioridade} aoMudar={(v) => definir({ prioridade: v })} />
          {bant.prioridade === "mais_pra_frente" ? <CampoTexto rotulo="O que faria virar prioridade" tipo="longo" valor={bant.gatilho_prioridade} aoMudar={(v) => definir({ gatilho_prioridade: v })} /> : null}
        </div>
      );
    case "budget":
      return (
        <div className="space-y-4">
          <Chips rotulo="Faturamento mensal" opcoes={texto(FAIXAS_FATURAMENTO)} valor={bant.faturamento} aoMudar={(v) => definir({ faturamento: v })} />
          <CampoTexto rotulo="Investe hoje em marketing (R$/mês)" tipo="numero" prefixo="R$" valor={bant.invest_marketing} aoMudar={(v) => definir({ invest_marketing: numero(v) })} />
          <fieldset>
            <legend className="mb-1.5 text-[12px] font-semibold">Onde investe</legend>
            <div className="flex flex-wrap gap-1.5">
              {ONDE_INVESTE.map((o) => {
                const lista = bant.onde_investe ?? [];
                const ativo = lista.includes(o);
                return (
                  <button key={o} type="button" aria-pressed={ativo}
                    onClick={() => definir({ onde_investe: o === "Não investe" ? (ativo ? [] : [o]) : ativo ? lista.filter((x) => x !== o) : [...lista.filter((x) => x !== "Não investe"), o] })}
                    className={cn("rounded-full border px-3 py-1.5 text-[12px]", ativo ? "border-red bg-red/15 font-semibold text-text" : "border-line bg-bg-soft text-muted hover:text-text")}>
                    {o}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      );
    case "authority":
      return (
        <div className="space-y-4">
          <Chips rotulo="Quem decide" opcoes={[{ valor: "so_ele" as const, rotulo: "Só ele" }, { valor: "com_socio" as const, rotulo: "Com sócio" }, { valor: "outro" as const, rotulo: "Outra pessoa" }]} valor={bant.decisor} aoMudar={(v) => definir({ decisor: v })} />
          {bant.decisor === "com_socio" ? (
            <>
              <CampoTexto rotulo="Nome do sócio" valor={bant.socio_nome} aoMudar={(v) => definir({ socio_nome: v })} />
              <Chips rotulo="Sócio vai participar da reunião?" opcoes={simNao} valor={bant.socio_participa} aoMudar={(v) => definir({ socio_participa: v })} />
            </>
          ) : null}
        </div>
      );
    case "posicionamento":
      return <Chips rotulo="O investimento é viável?" opcoes={[{ valor: "sim" as const, rotulo: "Sim" }, { valor: "talvez" as const, rotulo: "Talvez" }, { valor: "nao" as const, rotulo: "Não" }]} valor={bant.invest_viavel} aoMudar={(v) => definir({ invest_viavel: v })} />;
    case "direcionamento":
      return <Chips rotulo="Faturamento acima do mínimo?" opcoes={simNao} valor={bant.acima_minimo} aoMudar={(v) => definir({ acima_minimo: v })} />;
    case "transicao":
      return (
        <div className="space-y-3">
          <Botao variante="primario" className="h-12 w-full text-[14px]" onClick={aoAgendar}>{reuniaoTexto ? "Trocar horário" : "Agendar reunião"}</Botao>
          {reuniaoTexto ? <p className="flex items-center gap-2 rounded-lg border border-ok/30 bg-ok/5 p-3 text-[13px] font-semibold text-ok"><Check className="size-4" />{reuniaoTexto}</p> : null}
        </div>
      );
    case "blindar": {
      const feitos = itensBlindar(bant);
      return (
        <div className="space-y-3">
          <p className="text-[12px] font-semibold">Respostas do lead ({feitos}/3)</p>
          <Checagem rotulo="Confirmou que posso contar com ele" marcado={bant.blindar_confirmou === true} aoMudar={(v) => definir(v ? { blindar_confirmou: true } : { blindar_confirmou: false, blindar_nao_falta: false, blindar_repetiu: false })} />
          <Checagem rotulo="Disse que não vai faltar" marcado={bant.blindar_nao_falta === true} desabilitado={!bant.blindar_confirmou} aoMudar={(v) => definir(v ? { blindar_nao_falta: true } : { blindar_nao_falta: false, blindar_repetiu: false })} />
          <Checagem rotulo="Repetiu o dia e o horário" marcado={bant.blindar_repetiu === true} desabilitado={!bant.blindar_nao_falta} aoMudar={(v) => definir({ blindar_repetiu: v })} />
          {reuniaoTexto ? <p className="text-[12px] text-muted">{reuniaoTexto}</p> : null}
          <Botao className="w-full" onClick={aoHesitou}>Ele hesitou: trocar horário</Botao>
        </div>
      );
    }
    case "confirmacao":
      return (
        <div className="space-y-4">
          <Chips rotulo="WhatsApp confirmado?" opcoes={[{ valor: true, rotulo: "Sim" }, { valor: false, rotulo: "Outro número" }]} valor={bant.whatsapp_confirmado} aoMudar={(v) => definir({ whatsapp_confirmado: v })} />
          {bant.whatsapp_confirmado === false ? <CampoTexto rotulo="Número do WhatsApp" valor={bant.whatsapp_outro} aoMudar={(v) => definir({ whatsapp_outro: v })} /> : null}
          <Checagem rotulo="Grupo do WhatsApp enviado" marcado={bant.grupo_enviado === true} aoMudar={(v) => definir({ grupo_enviado: v })} />
          <button type="button" onClick={aoAbrirComparecimento} className="text-[12px] text-red underline">Abrir "Como ter 85% de comparecimento"</button>
        </div>
      );
    default:
      return <p className="text-[12px] text-muted">Esta etapa não tem campos para preencher.</p>;
  }
}
