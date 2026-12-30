import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { assertAdministrator } from "@/director/authorization";
import { requireDirectorAdministrator } from "@/director/server/authorization.server";
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
function client(userId: string | null, admin: boolean, error: unknown = null) {
  return {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: userId ? { id: userId } : null }, error: null })),
    },
    rpc: vi.fn(async () => ({ data: admin, error })),
  } as unknown as SupabaseClient<Database>;
}
describe("Director server authorization (mocked identity / role responses)", () => {
  beforeEach(() => vi.clearAllMocks());
  it("denies unauthenticated callers", () =>
    expect(() => assertAdministrator(null, false)).toThrow("Authentication"));
  it("denies authenticated non-administrators", async () =>
    await expect(
      requireDirectorAdministrator(client("ordinary-user", false), "ordinary-user"),
    ).rejects.toThrow("Administrator"));
  it("allows an explicitly provisioned administrator", async () =>
    await expect(requireDirectorAdministrator(client("admin", true), "admin")).resolves.toBe(
      "admin",
    ));
  it("denies a role lookup failure", async () =>
    await expect(
      requireDirectorAdministrator(client("admin", true, new Error("offline")), "admin"),
    ).rejects.toThrow("Administrator"));
  it("denies deleted users and identity mismatch before reading roles", async () => {
    const revoked = client(null, true);
    await expect(requireDirectorAdministrator(revoked, "admin")).rejects.toThrow("Authentication");
    expect(revoked.rpc).not.toHaveBeenCalled();
    await expect(requireDirectorAdministrator(client("other", true), "admin")).rejects.toThrow(
      "Authentication",
    );
  });
});
