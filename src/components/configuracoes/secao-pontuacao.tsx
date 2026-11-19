

import { useMemo, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Faixa, Regra } from "@/lib/crm/tipos";
import {
  TETO_FATURAMENTO_COM_DISPOSICAO,
  pontuacaoMaxima,
} from "@/lib/crm/pontuacao";
import { Entrada, Rotulo } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

type Estado = "parado" | "salvando" | "salvo";

const CAMPOS: { campo: string; titulo: string; nota: string }[] = [
  {
    campo: "faturamento",
    titulo: "Faturamento mensal",
    nota: "O texto precisa bater caractere por caractere com a opção do formulário do Respondi. Se não bater, o lead pontua zero e ninguém percebe.",
  },
  {
    campo: "disposicao",
    titulo: "Disposição a investir",
    nota: "Só entra na conta quando o faturamento vale 2 pontos ou menos. Nas faixas de cima o formulário nem faz a pergunta, então ela não soma nem desconta. Quem responde Não nunca fica qualificado.",
  },
];

export function SecaoPontuacao({
  regrasIniciais,
  faixasIniciais,
}: {
  regrasIniciais: Regra[];
  faixasIniciais: Faixa[];
}) {
  const [regras, setRegras] = useState(regrasIniciais);
  const [faixas, setFaixas] = useState(faixasIniciais);

  // respeita o condicional: a disposicao so soma nas faixas de baixo
  const maximo = useMemo(() => pontuacaoMaxima(regras), [regras]);

  const buracos = useMemo(() => verificarFaixas(faixas, maximo), [faixas, maximo]);

  function trocarRegra(id: string, patch: Partial<Regra>) {
    setRegras((atuais) =>
      atuais.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
  }

  function trocarFaixa(id: string, patch: Partial<Faixa>) {
    setFaixas((atuais) =>
      atuais.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    );
  }

  return (
    <section>
      <div className="mb-4 flex items-center gap-4">
        <p className="label-secao shrink-0">Pontuação</p>
        <div className="h-px flex-1 bg-line" />
      </div>

      <p className="mb-6 max-w-2xl text-[13px] leading-relaxed text-muted">
        A nota do lead sai de dois critérios, faturamento mensal e disposição a
        investir, e a disposição é condicional: o formulário só faz essa
        pergunta para quem marca uma faixa de faturamento de até{" "}
        <span className="num font-bold text-text">
          {TETO_FATURAMENTO_COM_DISPOSICAO}
        </span>{" "}
        pontos. Nas faixas de cima ela não soma nem desconta. Quem calcula é a
        função do banco, na criação manual e no webhook. O que você muda aqui
        vale na hora, sem mexer em código. A nota máxima possível com as regras
        ativas de agora é <span className="num font-bold text-text">{maximo}</span>.
      </p>

      {/* ---------------- regras ---------------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        {CAMPOS.map(({ campo, titulo, nota }) => {
          const doCampo = regras
            .filter((r) => r.campo === campo)
            .sort((a, b) => a.pontos - b.pontos);

          return (
            <div
              key={campo}
              className="rounded-[8px] border border-line bg-bg-soft p-4"
            >
              <h3 className="text-[13px] font-bold">{titulo}</h3>
              <p className="mt-1 mb-4 text-[11px] leading-relaxed text-dim">
                {nota}
              </p>

              <div className="mb-1.5 flex items-center gap-2 px-0.5">
                <Rotulo className="mb-0 flex-1">OPÇÃO DO FORMULÁRIO</Rotulo>
                <Rotulo className="mb-0 w-[54px] text-center">PONTOS</Rotulo>
                <Rotulo className="mb-0 w-[62px] text-center">ATIVA</Rotulo>
              </div>

              <div className="space-y-1.5">
                {doCampo.length === 0 ? (
                  <p className="py-3 text-[12px] text-muted">
                    Nenhuma regra cadastrada para este critério.
                  </p>
                ) : null}
                {doCampo.map((r) => (
                  <LinhaRegra key={r.id} regra={r} aoTrocar={trocarRegra} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* ---------------- faixas ---------------- */}
      <div className="mt-4 rounded-[8px] border border-line bg-bg-soft p-4">
        <h3 className="text-[13px] font-bold">Faixas de categoria</h3>
        <p className="mt-1 mb-4 text-[11px] leading-relaxed text-dim">
          A categoria sai do total de pontos. A cor vale no quadrado do card e
          nos selos do painel lateral.
        </p>

        {buracos ? (
          <p className="mb-3 rounded-[6px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.08)] px-3 py-2 text-[11px] leading-relaxed text-warn">
            {buracos}
          </p>
        ) : null}

        <div className="mb-1.5 flex items-center gap-2 px-0.5">
          <Rotulo className="mb-0 w-[86px]">CATEGORIA</Rotulo>
          <Rotulo className="mb-0 w-[70px] text-center">DE</Rotulo>
          <Rotulo className="mb-0 w-[70px] text-center">ATÉ</Rotulo>
          <Rotulo className="mb-0 flex-1">COR</Rotulo>
        </div>

        <div className="space-y-1.5">
          {[...faixas]
            .sort((a, b) => b.pontos_min - a.pontos_min)
            .map((f) => (
              <LinhaFaixa key={f.id} faixa={f} aoTrocar={trocarFaixa} />
            ))}
        </div>
      </div>
    </section>
  );
}

/** Aponta buraco, sobreposição ou falta de cobertura entre as faixas. */
function verificarFaixas(faixas: Faixa[], maximo: number): string | null {
  const ordenadas = [...faixas].sort((a, b) => a.pontos_min - b.pontos_min);
  if (ordenadas.length === 0) return "Nenhuma faixa cadastrada.";

  for (const f of ordenadas) {
    if (f.pontos_min > f.pontos_max) {
      return `A faixa ${f.categoria} começa em ${f.pontos_min} e termina em ${f.pontos_max}.`;
    }
  }

  if (ordenadas[0].pontos_min > 0) {
    return `Nenhuma faixa cobre de 0 a ${ordenadas[0].pontos_min - 1} pontos. Lead nessa nota cai em D por padrão.`;
  }

  for (let i = 1; i < ordenadas.length; i++) {
    const antes = ordenadas[i - 1];
    const agora = ordenadas[i];
    if (agora.pontos_min <= antes.pontos_max) {
      return `As faixas ${antes.categoria} e ${agora.categoria} se sobrepõem em ${agora.pontos_min} pontos.`;
    }
    if (agora.pontos_min > antes.pontos_max + 1) {
      return `Nenhuma faixa cobre de ${antes.pontos_max + 1} a ${agora.pontos_min - 1} pontos.`;
    }
  }

  const topo = ordenadas[ordenadas.length - 1];
  if (topo.pontos_max < maximo) {
    return `A soma máxima é ${maximo}, mas a faixa mais alta para em ${topo.pontos_max}.`;
  }

  return null;
}

function Sinal({ estado }: { estado: Estado }) {
  if (estado === "salvando") return <Loader2 className="size-3 animate-spin text-dim" />;
  if (estado === "salvo") return <Check className="size-3 text-ok" />;
  return <span className="size-3" />;
}

function LinhaRegra({
  regra,
  aoTrocar,
}: {
  regra: Regra;
  aoTrocar: (id: string, patch: Partial<Regra>) => void;
}) {
  const [valor, setValor] = useState(regra.valor);
  const [pontos, setPontos] = useState(String(regra.pontos));
  const [estado, setEstado] = useState<Estado>("parado");

  async function gravar(patch: Partial<Regra>) {
    setEstado("salvando");
    const { error } = await supabaseBrowser()
      .from("scoring_regras_lustro")
      .update(patch)
      .eq("id", regra.id);

    if (error) {
      setEstado("parado");
      setValor(regra.valor);
      setPontos(String(regra.pontos));
      toast.error("Não foi possível salvar a regra.", {
        description: error.message,
      });
      return;
    }

    aoTrocar(regra.id, patch);
    setEstado("salvo");
    setTimeout(() => setEstado("parado"), 1400);
  }

  return (
    <div className={cn("flex items-center gap-2", !regra.ativo && "opacity-50")}>
      <div className="relative flex-1">
        <Entrada
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => {
            const limpo = valor.trim();
            if (!limpo || limpo === regra.valor) {
              setValor(regra.valor);
              return;
            }
            gravar({ valor: limpo });
          }}
          className="h-8 pr-7 text-[12px]"
        />
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
          <Sinal estado={estado} />
        </span>
      </div>

      <Entrada
        type="number"
        min={0}
        value={pontos}
        onChange={(e) => setPontos(e.target.value)}
        onBlur={() => {
          const n = Number(pontos);
          if (!Number.isFinite(n) || n === regra.pontos) {
            setPontos(String(regra.pontos));
            return;
          }
          gravar({ pontos: n });
        }}
        className="num h-8 w-[54px] px-2 text-center text-[12px]"
      />

      <button
        type="button"
        onClick={() => gravar({ ativo: !regra.ativo })}
        className={cn(
          "h-8 w-[62px] rounded-[6px] border text-[11px] font-semibold transition-colors duration-150",
          regra.ativo
            ? "border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.08)] text-ok"
            : "border-line bg-bg-card text-dim hover:text-text",
        )}
      >
        {regra.ativo ? "ativa" : "inativa"}
      </button>
    </div>
  );
}

function LinhaFaixa({
  faixa,
  aoTrocar,
}: {
  faixa: Faixa;
  aoTrocar: (id: string, patch: Partial<Faixa>) => void;
}) {
  const [min, setMin] = useState(String(faixa.pontos_min));
  const [max, setMax] = useState(String(faixa.pontos_max));
  const [cor, setCor] = useState(faixa.cor);
  const [estado, setEstado] = useState<Estado>("parado");

  async function gravar(patch: Partial<Faixa>) {
    setEstado("salvando");
    const { error } = await supabaseBrowser()
      .from("scoring_faixas_lustro")
      .update(patch)
      .eq("id", faixa.id);

    if (error) {
      setEstado("parado");
      setMin(String(faixa.pontos_min));
      setMax(String(faixa.pontos_max));
      setCor(faixa.cor);
      toast.error("Não foi possível salvar a faixa.", {
        description: error.message,
      });
      return;
    }

    aoTrocar(faixa.id, patch);
    setEstado("salvo");
    setTimeout(() => setEstado("parado"), 1400);
  }

  const corValida = /^#[0-9a-fA-F]{6}$/.test(cor);

  return (
    <div className="flex items-center gap-2">
      <span
        className="inline-flex h-8 w-[86px] items-center gap-2 rounded-[6px] border px-2.5 text-[12px] font-bold"
        style={{
          color: faixa.cor,
          background: `color-mix(in srgb, ${faixa.cor} 12%, transparent)`,
          borderColor: `color-mix(in srgb, ${faixa.cor} 32%, transparent)`,
        }}
      >
        <span
          className="size-2.5 rounded-[3px]"
          style={{ background: faixa.cor }}
        />
        {faixa.categoria}
      </span>

      <Entrada
        type="number"
        min={0}
        value={min}
        onChange={(e) => setMin(e.target.value)}
        onBlur={() => {
          const n = Number(min);
          if (!Number.isFinite(n) || n === faixa.pontos_min) {
            setMin(String(faixa.pontos_min));
            return;
          }
          gravar({ pontos_min: n });
        }}
        className="num h-8 w-[70px] px-2 text-center text-[12px]"
      />

      <Entrada
        type="number"
        min={0}
        value={max}
        onChange={(e) => setMax(e.target.value)}
        onBlur={() => {
          const n = Number(max);
          if (!Number.isFinite(n) || n === faixa.pontos_max) {
            setMax(String(faixa.pontos_max));
            return;
          }
          gravar({ pontos_max: n });
        }}
        className="num h-8 w-[70px] px-2 text-center text-[12px]"
      />

      <div className="relative flex flex-1 items-center gap-2">
        <span
          className="size-5 shrink-0 rounded-[4px] border border-line"
          style={{ background: corValida ? cor : "transparent" }}
        />
        <Entrada
          value={cor}
          spellCheck={false}
          onChange={(e) => setCor(e.target.value)}
          onBlur={() => {
            const limpo = cor.trim().toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(limpo)) {
              setCor(faixa.cor);
              toast.error("A cor precisa estar no formato #RRGGBB.");
              return;
            }
            if (limpo === faixa.cor.toUpperCase()) {
              setCor(faixa.cor);
              return;
            }
            gravar({ cor: limpo });
          }}
          className="h-8 pr-7 font-mono text-[12px]"
        />
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
          <Sinal estado={estado} />
        </span>
      </div>
    </div>
  );
}
