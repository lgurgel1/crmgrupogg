

import { useState } from "react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { LeadCompleto } from "@/lib/crm/tipos";
import { Dialogo } from "@/components/ui/dialogo";
import { Botao } from "@/components/ui/botao";
import { AreaTexto } from "@/components/ui/campo";

export function DialogoNota({
  lead,
  aoFechar,
  aoSalvar,
}: {
  lead: LeadCompleto | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  // o pai troca a key a cada lead, entao o estado ja nasce limpo
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (!lead || !texto.trim()) return;
    setSalvando(true);

    const { error } = await supabaseBrowser().from("interacoes_lustro").insert({
      lead_id: lead.id,
      tipo: "nota",
      descricao: texto.trim(),
    });

    setSalvando(false);

    if (error) {
      toast.error("Não foi possível salvar a nota.", { description: error.message });
      return;
    }

    toast.success("Nota registrada.");
    aoSalvar();
    aoFechar();
  }

  return (
    <Dialogo
      aberto={Boolean(lead)}
      aoFechar={aoFechar}
      titulo="Adicionar nota"
      descricao={lead ? `A nota entra no histórico de ${lead.nome}.` : undefined}
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Botao>
          <Botao
            variante="primario"
            onClick={salvar}
            disabled={salvando || !texto.trim()}
          >
            {salvando ? "Salvando" : "Salvar nota"}
          </Botao>
        </>
      }
    >
      <AreaTexto
        rows={5}
        autoFocus
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="O que aconteceu com este lead"
      />
    </Dialogo>
  );
}
