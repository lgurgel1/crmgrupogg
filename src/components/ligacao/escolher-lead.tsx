import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Phone } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Dialogo } from "@/components/ui/dialogo";
import { Entrada } from "@/components/ui/campo";
import { Botao } from "@/components/ui/botao";
import { formatarTelefone } from "@/lib/utils";

type Achado = { id: string; nome: string; telefone: string | null; empresa: string | null };

/** Botão "Usar numa ligação": busca o lead por nome ou telefone e abre o Modo ligação com este roteiro. */
export function UsarNumaLigacao({ roteiro }: { roteiro: string }) {
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState("");
  const [achados, setAchados] = useState<Achado[]>([]);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const t = termo.trim().replace(/[,()%]/g, " ");
    if (t.length < 2) { setAchados([]); return; }
    setBuscando(true);
    const id = setTimeout(async () => {
      const digitos = t.replace(/\D/g, "");
      const filtro = [`nome.ilike.%${t}%`, ...(digitos.length >= 3 ? [`telefone.ilike.%${digitos}%`] : [])].join(",");
      const { data } = await supabaseBrowser().from("leads_lustro").select("id,nome,telefone,empresa").or(filtro).order("recebido_em", { ascending: false }).limit(8);
      setAchados(data ?? []);
      setBuscando(false);
    }, 250);
    return () => clearTimeout(id);
  }, [termo, aberto]);

  return (
    <>
      <Botao variante="primario" tamanho="sm" onClick={() => setAberto(true)}><Phone />Usar numa ligação</Botao>
      <Dialogo aberto={aberto} aoFechar={() => setAberto(false)} titulo="Usar numa ligação" descricao="Busque o lead por nome ou telefone." largura={460}>
        <Entrada autoFocus aria-label="Buscar lead" placeholder="Nome ou telefone" value={termo} onChange={(e) => setTermo(e.target.value)} />
        <div className="mt-3 space-y-1">
          {buscando ? <p className="flex items-center gap-2 text-[12px] text-muted"><Loader2 className="size-3.5 animate-spin" />Buscando</p> : null}
          {!buscando && termo.trim().length >= 2 && achados.length === 0 ? <p className="text-[12px] text-muted">Nenhum lead encontrado.</p> : null}
          {achados.map((a) => (
            <button key={a.id} type="button" onClick={() => void navigate({ to: "/ligacao/$leadId", params: { leadId: a.id }, search: { roteiro } })}
              className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-bg-soft">
              <span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{a.nome}</span>{a.empresa ? <span className="block truncate text-[11px] text-muted">{a.empresa}</span> : null}</span>
              <span className="shrink-0 text-[12px] text-muted">{a.telefone ? formatarTelefone(a.telefone) : ""}</span>
            </button>
          ))}
        </div>
      </Dialogo>
    </>
  );
}
