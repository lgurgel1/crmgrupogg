import { describe, expect, it } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { definirEmpresa } from "@/lib/empresa";

// A empresa escolhida precisa ir em todo pedido ao banco, que filtra por ela.
describe("seletor de empresa", () => {
  it("envia a empresa escolhida no header x-gg-org", () => {
    definirEmpresa("11111111-1111-1111-1111-111111111111");
    const headers = (supabase as unknown as { rest: { headers: Headers } }).rest.headers;
    expect(headers.get("x-gg-org")).toBe("11111111-1111-1111-1111-111111111111");
  });
});
