import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { FormularioLogin } from "@/components/layout/formulario-login";

export const Route = createFileRoute("/login")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) =>
    typeof s.proximo === "string" ? { proximo: s.proximo } : {},
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Entrar, Lustro" },
      { name: "description", content: "Acesso ao painel da Lustro." },
      { property: "og:title", content: "Entrar, Lustro" },
      { property: "og:description", content: "Acesso ao painel da Lustro." },
    ],
  }),
  component: () => (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <FormularioLogin />
    </main>
  ),
});
