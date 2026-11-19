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
      { title: "Entrar, Grupo GG" },
      { name: "description", content: "Acesso ao Grupo GG." },
      { property: "og:title", content: "Entrar, Grupo GG" },
      { property: "og:description", content: "Acesso ao Grupo GG." },
    ],
  }),
  component: () => (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <FormularioLogin />
    </main>
  ),
});
