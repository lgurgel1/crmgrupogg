import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Casca } from "@/components/layout/casca";
import { Botao } from "@/components/ui/botao";
import { COOKIE_BARRA } from "@/lib/preferencias";
import { carregarEmpresas, useEmpresaId } from "@/lib/empresa";

// A sessao fica no navegador, entao o painel inteiro roda no cliente.
export const Route = createFileRoute("/_app")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({
        to: "/login",
        search: location.pathname !== "/" ? { proximo: location.href } : {},
      });
    }
    // define a empresa antes dos loaders, para eles ja virem filtrados
    const empresas = await carregarEmpresas();
    return { email: data.session.user.email ?? "sem email", empresas };
  },
  component: LayoutApp,
  errorComponent: ErroOperacao,
});

function LayoutApp() {
  const { email, empresas } = Route.useRouteContext();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const empresaId = useEmpresaId();
  const empresa = empresas.find((e) => e.id === empresaId);
  const primeira = useRef(true);

  // troca de empresa: refaz as leituras da tela atual
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    void router.invalidate();
  }, [empresaId, router]);
  const recolhida = typeof document !== "undefined" && document.cookie.includes(`${COOKIE_BARRA}=1`);

  // sai do painel quando a sessao acaba em outra aba
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT") navigate({ to: "/login" });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  return (
    <div style={{ ["--red" as string]: empresa?.cor }}>
      <Casca email={email} recolhidaInicial={recolhida} empresas={empresas}>
        <div key={empresaId ?? "nenhuma"} className="anim-tela">
          <Outlet />
        </div>
      </Casca>
    </div>
  );
}

function ErroOperacao({ reset }: { reset: () => void }) {
  const [, setN] = useState(0);
  return (
    <div className="mx-auto max-w-lg px-6 py-20 text-center">
      <p className="label-secao">Grupo GG</p>
      <h1 className="mt-4 font-display text-2xl">Não foi possível abrir esta tela</h1>
      <p className="my-4 text-sm text-muted">
        Tente novamente. Se o problema continuar, confira sua conexão e entre novamente na sua conta.
      </p>
      <Botao variante="primario" onClick={() => { setN((n) => n + 1); reset(); }}>
        Tentar novamente
      </Botao>
    </div>
  );
}
