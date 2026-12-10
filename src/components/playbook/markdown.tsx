import { useMemo, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { extrairTitulos, preencherScript, textoDoScript, type LeadParaScript } from "@/lib/playbook";

type No = { type: string; value?: string; children?: No[]; data?: Record<string, unknown> };

/** Campos entre colchetes, como [NOME], viram etiquetas amarelas. */
function remarkCampos() {
  return (arvore: No) => {
    const visitar = (no: No) => {
      if (!no.children || no.type === "code" || no.type === "inlineCode") return;
      const juntos: No[] = [];
      for (const filho of no.children) {
        const ultimo = juntos[juntos.length - 1];
        if (filho.type === "text" && ultimo?.type === "text") ultimo.value = (ultimo.value ?? "") + (filho.value ?? "");
        else juntos.push(filho.type === "text" ? { ...filho } : filho);
      }
      no.children = juntos.flatMap((filho) => {
        if (filho.type !== "text" || !filho.value) { visitar(filho); return [filho]; }
        const partes = filho.value.split(/(\[[^\]\n]{1,40}\])/g).filter(Boolean);
        return partes.map((parte) =>
          /^\[[^\]\n]+\]$/.test(parte)
            ? { type: "campo", data: { hName: "span", hProperties: { className: "campo-preencher" } }, children: [{ type: "text", value: parte }] }
            : { type: "text", value: parte },
        );
      });
    };
    visitar(arvore);
  };
}

export function Markdown({ md, cor, lead }: { md: string; cor: string; lead?: LeadParaScript }) {
  const idsPorLinha = useMemo(() => new Map(extrairTitulos(md).map((t) => [t.linha, t.id])), [md]);
  const componentes = useMemo<Components>(() => {
    const titulo = (Tag: "h2" | "h3") =>
      function Titulo({ node, children }: { node?: { position?: { start: { line: number } } }; children?: ReactNode }) {
        const id = node?.position ? idsPorLinha.get(node.position.start.line) : undefined;
        return <Tag id={id} className="scroll-mt-6">{children}</Tag>;
      };
    return {
      h2: titulo("h2"),
      h3: titulo("h3"),
      blockquote: ({ node, children }) => {
        const ini = node?.position?.start.offset ?? 0;
        const fim = node?.position?.end.offset ?? 0;
        return <CardScript texto={textoDoScript(md.slice(ini, fim))} cor={cor} lead={lead}>{children}</CardScript>;
      },
      table: ({ children }) => <div className="tabela-playbook rolagem-fina"><table>{children}</table></div>,
      a: ({ href, children }) => <a href={href} target={href?.startsWith("#") ? undefined : "_blank"} rel="noreferrer">{children}</a>,
    };
  }, [md, cor, lead, idsPorLinha]);

  return (
    <div className="playbook-md">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkCampos]} components={componentes}>{md}</ReactMarkdown>
    </div>
  );
}

function CardScript({ texto, cor, lead, children }: { texto: string; cor: string; lead?: LeadParaScript | undefined; children: ReactNode }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(lead ? preencherScript(texto, lead) : texto);
      setCopiado(true);
      if (lead) toast.success("Nome do lead preenchido automaticamente");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  }
  return (
    <div className="script-playbook" style={{ borderLeftColor: cor }}>
      <button type="button" onClick={() => void copiar()} className="script-copiar" aria-label={copiado ? "Copiado" : "Copiar script"}>
        {copiado ? <><Check className="size-3.5" />Copiado ✓</> : <><Copy className="size-3.5" />Copiar</>}
      </button>
      {children}
    </div>
  );
}
