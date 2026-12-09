import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Empresa } from "@/lib/empresa";
import type { FilaCadencia } from "@/lib/cadencia";
import { abrirPainelCadencia } from "@/lib/painel-cadencia";

export function usarFilaCadencia(empresa: Empresa | undefined) {
  const [fila, setFila] = useState<FilaCadencia[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async (inicial = false) => {
    if (!empresa) return;
    if (inicial) setCarregando(true);
    let consulta = supabaseBrowser()
      .from("vw_cadencia_fila")
      .select("*")
      .eq("eh_teste", false)
      .order("proxima_acao_em", { ascending: true });
    if (!empresa.consolidadora) {
      consulta = consulta.eq("organizacao_id", empresa.id);
    }
    const { data, error } = await consulta;
    if (error) {
      setErro(error.message);
    } else {
      setFila(data ?? []);
      setErro("");
    }
    if (inicial) setCarregando(false);
  }, [empresa]);

  useEffect(() => {
    if (!empresa) return;
    void carregar(true);
    const intervalo = window.setInterval(() => void carregar(), 60_000);
    const db = supabaseBrowser();
    const canal = db
      .channel(`cadencia-fila-${empresa.id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leads_lustro" },
        () => void carregar(),
      )
      .subscribe();
    return () => {
      window.clearInterval(intervalo);
      void db.removeChannel(canal);
    };
  }, [empresa, carregar]);

  return { fila, carregando, erro, recarregar: carregar };
}

export function usarNotificacoesCadencia(fila: FilaCadencia[], carregando: boolean) {
  const anteriores = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "default") return;
    try {
      if (localStorage.getItem("gg:notificacao-cadencia-pedida")) return;
      localStorage.setItem("gg:notificacao-cadencia-pedida", "1");
    } catch {
      // Sem storage, a permissão nativa ainda evita perguntas repetidas depois da resposta.
    }
    void Notification.requestPermission().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (carregando) return;
    const vencidos = fila.filter((item) => item.vencido === true && item.lead_id);
    const atuais = new Set(vencidos.map((item) => item.lead_id as string));
    const conhecidos = anteriores.current;
    anteriores.current = atuais;
    if (!conhecidos || !("Notification" in window) || Notification.permission !== "granted") return;

    for (const item of vencidos) {
      const leadId = item.lead_id as string;
      if (conhecidos.has(leadId)) continue;
      const notificacao = new Notification(`Ligar para ${item.nome ?? "lead"}: ${item.passo_titulo ?? "Follow up"}`);
      notificacao.onclick = () => {
        window.focus();
        abrirPainelCadencia(leadId);
        notificacao.close();
      };
    }
  }, [fila, carregando]);
}
