import { describe, expect, it } from "vitest";
// Opt-in live integration checks. Never persist credentials in the repository.
const base = process.env["TEST_DIRECTOR_BASE_URL"];
const key = process.env["TEST_DIRECTOR_PUBLIC_KEY"];
const token = process.env["TEST_DIRECTOR_TOKEN"];
const admin = process.env["TEST_DIRECTOR_ROLE_MODE"] === "admin";
const tables = [
  "game_director_settings",
  "game_director_rule_versions",
  "game_director_audit_log",
  "game_director_runs",
];
async function request(path: string, signedIn: boolean, method = "GET", body?: object) {
  return fetch(`${base}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key!,
      ...(signedIn ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
describe.skipIf(!base || !key || !token)("Director live database isolation", () => {
  it.each(tables)("anonymous callers cannot read %s", async (table) => {
    const response = await request(`${table}?select=id&limit=1`, false);
    expect([401, 403]).toContain(response.status);
  });
  it.each(tables)("checks actual signed-in read isolation for %s", async (table) => {
    const response = await request(`${table}?select=id&limit=1`, true);
    expect(response.status).toBe(200);
    const rows: unknown[] = await response.json();
    expect(rows.length).toBe(admin ? 1 : 0);
  });
  it("even an administrator cannot directly change operational flags", async () => {
    const response = await request("game_director_settings?id=eq.1", true, "PATCH", {
      ai_generation_enabled: true,
    });
    expect([401, 403]).toContain(response.status);
  });
  it("authenticated callers cannot invoke trusted mutation RPCs", async () => {
    const response = await request("rpc/director_save_policy", true, "POST", {
      _actor: "00000000-0000-0000-0000-000000000000",
      _policy: {},
    });
    expect([401, 403, 404]).toContain(response.status);
  });
  it("checks the actual aggregated summary authorization", async () => {
    const response = await request("rpc/director_summary", true, "POST", {});
    if (admin) {
      expect(response.status).toBe(200);
      expect((await response.json())["aiRequestCount"]).toBe(0);
    } else expect(response.status).toBe(400);
  });
});
