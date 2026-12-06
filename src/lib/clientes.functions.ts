import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clienteSchema } from "@/lib/cliente-schema";

export const cadastrarCliente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => clienteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("gg_cadastrar_cliente", { p_dados: data });
    if (error || !id) throw new Error("Não foi possível cadastrar: confira a empresa e se o lead já virou cliente.");
    return { id };
  });