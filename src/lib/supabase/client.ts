import { supabase } from "@/integrations/supabase/client";

/** Cliente unico do browser, ligado ao Supabase do projeto. */
export function supabaseBrowser() {
  return supabase;
}
