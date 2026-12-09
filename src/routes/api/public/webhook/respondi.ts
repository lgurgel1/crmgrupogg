import { createFileRoute } from "@tanstack/react-router";
import { criarRecebedor, limparPayload } from "@/lib/webhook/receber";
import { processarEvento } from "@/lib/webhook/processar";
import type { JsonNaoNulo } from "@/types/database";

const receber = criarRecebedor({
  token: () => process.env["RESPONDI_WEBHOOK_TOKEN"],
  salvar: async (corpo) => {
    // A autenticação e a validação já ocorreram antes deste acesso privilegiado.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("webhook_eventos_lustro")
      .insert({ origem: "respondi", payload: { corpo: limparPayload(corpo) as JsonNaoNulo }, processado: false })
      .select("id").single();
    if (error || !data) throw new Error("Falha ao registrar entrega.");
    try {
      await processarEvento(supabaseAdmin, data.id, corpo);
    } catch {
      await supabaseAdmin.from("webhook_eventos_lustro")
        .update({ erro: "Entrega autenticada não processada. Confira as respostas e reprocessse." }).eq("id", data.id);
      throw new Error("Falha no processamento.");
    }
  },
});

export const Route = createFileRoute("/api/public/webhook/respondi")({
  server: { handlers: {
    POST: ({ request }) => receber(request),
    GET: ({ request }) => receber(request),
  } },
});