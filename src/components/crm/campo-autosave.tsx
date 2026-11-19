

import { useEffect, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { AreaTexto, Entrada, Rotulo } from "@/components/ui/campo";
import { Selecao } from "@/components/ui/selecao";

const ATRASO = 800;

type Estado = "parado" | "salvando" | "salvo" | "erro";

function useDebounce(
  valorExterno: string,
  aoSalvar: (valor: string) => Promise<void> | void,
) {
  const [valor, setValor] = useState(valorExterno);
  const [visto, setVisto] = useState(valorExterno);
  const [estado, setEstado] = useState<Estado>("parado");
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendente = useRef<(() => Promise<void>) | null>(null);
  const montado = useRef(true);

  // valor vindo de fora sobrescreve so quando muda de verdade,
  // ajustado durante o render em vez de dentro de um efeito
  if (valorExterno !== visto) {
    setVisto(valorExterno);
    setValor(valorExterno);
  }

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      if (relogio.current) clearTimeout(relogio.current);
      // Fechar o painel antes dos 800ms também deve preservar a edição.
      const salvar = pendente.current;
      pendente.current = null;
      if (salvar) void salvar();
    };
  }, []);

  function alterar(novo: string) {
    setValor(novo);
    if (relogio.current) clearTimeout(relogio.current);
    if (novo === visto) {
      pendente.current = null;
      setEstado("parado");
      return;
    }
    const executar = async () => {
      pendente.current = null;
      if (montado.current) setEstado("salvando");
      try {
        await aoSalvar(novo);
        if (montado.current) { setVisto(novo); setEstado("salvo"); }
      } catch {
        if (montado.current) setEstado("erro");
      }
    };
    pendente.current = executar;
    relogio.current = setTimeout(executar, ATRASO);
  }

  return { valor, estado, alterar };
}

function Sinal({ estado }: { estado: Estado }) {
  if (estado === "erro") return <span className="text-[10px] text-red" role="alert">Falha ao salvar. Edite para tentar novamente.</span>;
  if (estado === "salvando") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-dim">
        <Loader2 className="size-3 animate-spin" />
        salvando
      </span>
    );
  }
  if (estado === "salvo") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-ok">
        <Check className="size-3" />
        salvo
      </span>
    );
  }
  return null;
}

export function CampoAutosave({
  rotulo,
  valor,
  aoSalvar,
  tipo = "text",
  placeholder,
  linhas,
  opcoes,
}: {
  rotulo: string;
  valor: string;
  aoSalvar: (valor: string) => Promise<void> | void;
  tipo?: "text" | "email" | "date" | "textarea" | "select";
  placeholder?: string;
  linhas?: number;
  opcoes?: { valor: string; rotulo: string }[];
}) {
  const { valor: atual, estado, alterar } = useDebounce(valor, aoSalvar);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Rotulo className="mb-0">{rotulo}</Rotulo>
        <Sinal estado={estado} />
      </div>

      {tipo === "textarea" ? (
        <AreaTexto
          rows={linhas ?? 4}
          value={atual}
          placeholder={placeholder}
          onChange={(e) => alterar(e.target.value)}
        />
      ) : tipo === "select" ? (
        <Selecao valor={atual} aoMudar={alterar} opcoes={opcoes ?? []} />
      ) : (
        <Entrada
          type={tipo}
          value={atual}
          placeholder={placeholder}
          onChange={(e) => alterar(e.target.value)}
        />
      )}
    </div>
  );
}
