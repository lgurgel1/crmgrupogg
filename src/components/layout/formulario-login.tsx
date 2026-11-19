

import { useState } from "react";
import { useRouter, useSearchParams } from "@/lib/navegar";
import { Loader2 } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Marca } from "@/components/layout/marca";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada } from "@/components/ui/campo";

export function FormularioLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const proximo = params.get("proximo") ?? "/";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);

    const { error } = await supabaseBrowser().auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });

    if (error) {
      setEnviando(false);
      setErro(
        error.message === "Invalid login credentials"
          ? "Email ou senha incorretos."
          : "Não foi possível entrar. Tente de novo em instantes.",
      );
      return;
    }

    router.replace(proximo);
    router.refresh();
  }

  return (
    <div className="w-full max-w-[380px]">
      <div className="mb-10 text-center">
        <Marca tamanho={34} />
        <p className="label-secao mt-3">Painel</p>
      </div>

      <form
        onSubmit={enviar}
        className="rounded-[8px] border border-line bg-bg-soft p-7"
      >
        <h1 className="font-display text-[19px] font-medium">Entrar</h1>
        <p className="mt-1 mb-6 text-[13px] text-muted">
          Acesso restrito ao time do Grupo GG.
        </p>

        <div className="space-y-4">
          <Campo rotulo="EMAIL">
            <Entrada
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@empresa.com.br"
            />
          </Campo>

          <Campo rotulo="SENHA">
            <Entrada
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />
          </Campo>
        </div>

        {erro ? (
          <p className="mt-4 rounded-[6px] border border-[color-mix(in_oklab,var(--red)_calc(0.35*100%),transparent)] bg-[color-mix(in_oklab,var(--red)_calc(0.08*100%),transparent)] px-3 py-2 text-[12px] text-red">
            {erro}
          </p>
        ) : null}

        <Botao
          type="submit"
          variante="primario"
          tamanho="lg"
          className="mt-6 w-full"
          disabled={enviando}
        >
          {enviando ? <Loader2 className="animate-spin" /> : null}
          {enviando ? "Entrando" : "Entrar"}
        </Botao>
      </form>

      <p className="mt-6 text-center text-[11px] text-dim">
        Esqueceu a senha? Peça a redefinição a quem administra o painel.
      </p>
    </div>
  );
}
