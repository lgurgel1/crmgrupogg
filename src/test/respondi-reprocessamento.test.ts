// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { getUser: fake.getUser }, rpc: fake.rpc }) }));
import { autorizado } from "@/routes/api/public/webhook/reprocessar";

describe("Respondi: reprocessamento privado", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
  it("token de entrega não autoriza leitura dos eventos", async () => {
    expect(await autorizado(new Request("https://example.test/?token=fixture"))).toBe(false);
    expect(fake.getUser).not.toHaveBeenCalled();
  });
  it.each([false, true])("autoriza apenas o administrador validado no banco (%s)", async (admin) => {
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "fixture-publica");
    fake.getUser.mockResolvedValue({ data: { user: { id: "fixture-user" } } });
    fake.rpc.mockResolvedValue({ data: admin, error: null });
    expect(await autorizado(new Request("https://example.test/", { headers: { Authorization: "Bearer fixture-session" } }))).toBe(admin);
    expect(fake.rpc).toHaveBeenCalledWith("gg_eh_admin", { _user: "fixture-user" });
  });
});