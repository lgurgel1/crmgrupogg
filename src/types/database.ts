// Re-exports the types generated from the connected Supabase project (HUB LUSTRO).
export type { Json, Database, Tables, TablesInsert, TablesUpdate, Enums } from "@/integrations/supabase/types";

import type { Json } from "@/integrations/supabase/types";

/**
 * Colunas json do banco são declaradas como `Json`, que inclui null. As
 * colunas que não aceitam null pedem o valor sem null, e é esse tipo que
 * entra em insert/update.
 */
export type JsonNaoNulo = NonNullable<Json>;
