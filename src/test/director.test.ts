import { describe, expect, it, vi } from "vitest";
import { catalog } from "@/games/catalog";
import { projectRegistry } from "@/director/registry";
import { defaultSettings } from "@/director/config";
import { parseRuleImport, settingsSchema } from "@/director/schemas";
import { parseSettingsImport } from "@/director/settings-import";
import { evaluateReadiness } from "@/director/readiness";
import { checkDirectorReadiness } from "@/director/orchestrator";
import { disabledProvider } from "@/director/providers/disabled";
import type { DirectorGameAdapter } from "@/director/adapters/types";
import { createRouter } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { routeTree } from "@/routeTree.gen";
const ids = catalog.map((game) => game.id);
const envelope = {
  schemaVersion: 1,
  kind: "game-rule-draft",
  gameId: "math-decide",
  description: "",
  rules: {},
};
describe("Director foundation", () => {
  it("projects the authoritative catalog with stable IDs and no components", () => {
    const games = projectRegistry(catalog);
    expect(games.map((game) => game.id)).toEqual([
      "synonyms",
      "estimate-the-summit",
      "math-decide",
      "guess-the-language",
      "art-auction",
    ]);
    expect(JSON.parse(JSON.stringify(games))).toEqual(games);
    games.forEach((game) => {
      expect(game).not.toHaveProperty("view");
      expect(game.integrationEnabled).toBe(false);
      expect(game.playable).toBe(true);
    });
  });
  it("automatically includes new games as unconfigured", () => {
    const games = projectRegistry([...catalog, { ...catalog[0]!, id: "new-game" }]);
    expect(games.at(-1)?.capabilities.configuration).toBe("UNCONFIGURED");
    expect(games.at(-1)?.integrationEnabled).toBe(false);
  });
  it("uses locked safe defaults and unresolved policies", () => {
    expect(settingsSchema.parse(defaultSettings)).toEqual(defaultSettings);
    expect(defaultSettings.aiBudgetLimitUsd).toBe(0);
    expect(defaultSettings.difficultySystem).toBeNull();
    expect(defaultSettings.worldPolicy).toBeNull();
  });
  it.each(["aiGenerationEnabled", "automaticSchedulingEnabled", "automaticPublishingEnabled"])(
    "rejects unsupported %s activation",
    (key) => {
      expect(() => settingsSchema.parse({ ...defaultSettings, [key]: true })).toThrow();
    },
  );
  it("rejects a positive AI budget and removing human approval", () => {
    expect(() => settingsSchema.parse({ ...defaultSettings, aiBudgetLimitUsd: 1 })).toThrow();
    expect(() =>
      settingsSchema.parse({ ...defaultSettings, humanApprovalRequired: false }),
    ).toThrow();
  });
  it("imports only draft envelopes, without inventing game rules", () => {
    expect(parseRuleImport(JSON.stringify(envelope), ids)).toEqual(envelope);
    expect(() =>
      parseRuleImport(JSON.stringify({ ...envelope, status: "APPROVED" }), ids),
    ).toThrow();
  });
  it("rejects unknown games and malformed JSON", () => {
    expect(() => parseRuleImport(JSON.stringify({ ...envelope, gameId: "unknown" }), ids)).toThrow(
      "Unknown game ID",
    );
    expect(() => parseRuleImport("{", ids)).toThrow("Malformed JSON");
  });
  it.each(["createdBy", "role", "version", "aiGenerationEnabled", "createdAt"])(
    "rejects privileged envelope field %s",
    (key) => {
      expect(() =>
        parseRuleImport(JSON.stringify({ ...envelope, [key]: "injected" }), ids),
      ).toThrow();
    },
  );
  it("bounds payload size, nesting and unsafe keys", () => {
    expect(() => parseRuleImport(" ".repeat(65537), ids)).toThrow("64 KiB");
    let rules: unknown = {};
    for (let i = 0; i < 15; i++) rules = { nested: rules };
    expect(() => parseRuleImport(JSON.stringify({ ...envelope, rules }), ids)).toThrow(
      "structural",
    );
    expect(() =>
      parseRuleImport(
        JSON.stringify(envelope).replace('"rules":{}', '"rules":{"__proto__":{}}'),
        ids,
      ),
    ).toThrow("Unsafe");
  });
  it("round-trips settings and rejects activation imports", () => {
    const settings = {
      schemaVersion: 1,
      kind: "director-settings-draft",
      settings: defaultSettings,
    };
    expect(parseSettingsImport(JSON.stringify(settings))).toEqual(defaultSettings);
    expect(() =>
      parseSettingsImport(
        JSON.stringify({
          ...settings,
          settings: { ...defaultSettings, automaticPublishingEnabled: true },
        }),
      ),
    ).toThrow();
  });
  it("does not infer readiness from a draft or editable capability labels", () => {
    const game = projectRegistry(catalog)[0]!;
    const fake = {
      gameId: game.id,
      capabilities: Object.fromEntries(Object.keys(game.capabilities).map((key) => [key, "READY"])),
    } as unknown as DirectorGameAdapter;
    expect(evaluateReadiness(game, false).missing).toContain("Game rules not configured");
    const result = evaluateReadiness(game, true, fake);
    expect(result.status).toBe("BLOCKED");
    expect(result.missing).toContain("Game-specific rule validator not implemented");
    expect(checkDirectorReadiness([game], [game.id]).stages.generation).toBe("DISABLED");
  });
  it("disabled AI fails without any network request", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(disabledProvider.generate({})).rejects.toThrow("disabled");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
  it("matches the static admin route without changing public routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/admin/game-director").at(-1)?.routeId).toBe("/admin/game-director");
    expect(router.matchRoutes("/admin/login").at(-1)?.routeId).toBe("/admin/login");
    for (const path of [
      "/olympus/synonyms",
      "/olympus/estimate-the-summit",
      "/hades/math-decide",
      "/hades/guess-the-language",
      "/hades/art-auction",
    ])
      expect(router.matchRoutes(path).at(-1)?.routeId).toBe("/$world/$gameId");
  });
});
