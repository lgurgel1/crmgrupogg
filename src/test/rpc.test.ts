import { describe, expect, it, vi } from "vitest";

const cliente = {
  rest: { ok: true },
  rpc: vi.fn(function (this: { rest?: unknown }, fn: string, args: unknown) {
    // o supabase-js real lê this.rest; sem o this certo, quebra
    if (!this?.rest) throw new TypeError("Cannot read properties of undefined (reading 'rest')");
    return Promise.resolve({ data: { fn, args }, error: null });
  }),
};
vi.mock("@/lib/supabase/client", () => ({ supabaseBrowser: () => cliente }));

import { chamarRpc } from "@/lib/crm/rpc";

describe("chamarRpc", () => {
  it("chama a RPC como método do cliente", async () => {
    const r = await chamarRpc("gg_funil_comercial", { p_inicio: "2026-12-01" });
    expect(r.error).toBeNull();
    expect(r.data).toEqual({ fn: "gg_funil_comercial", args: { p_inicio: "2026-12-01" } });
  });
});
