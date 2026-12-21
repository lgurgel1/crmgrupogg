import { supabaseBrowser } from "@/lib/supabase/client";

type Resposta = { data: unknown; error: { message: string } | null };

/**
 * Chama uma RPC que ainda não está nos tipos gerados do Supabase.
 * Importante: `rpc` precisa ser chamada como método do cliente (com `this`),
 * senão o supabase-js quebra com "Cannot read properties of undefined (reading 'rest')".
 */
export function chamarRpc(fn: string, args: Record<string, unknown>): Promise<Resposta> {
  const cliente = supabaseBrowser();
  const rpc = cliente.rpc as unknown as (this: typeof cliente, fn: string, args: Record<string, unknown>) => PromiseLike<Resposta>;
  return Promise.resolve(rpc.call(cliente, fn, args));
}
