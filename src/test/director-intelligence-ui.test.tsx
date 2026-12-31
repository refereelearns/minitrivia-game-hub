import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { catalog } from "@/games/catalog";
import { projectRegistry } from "@/director/registry";
import { evaluateReadiness } from "@/director/readiness";
import { buildAdvisoryContext } from "@/director/advisory/context";
import {
  ADVISORY_MODEL,
  ADVISORY_PRICING,
  ADVISORY_PROVIDER_REVIEWED,
  advisoryPrerequisites,
} from "@/director/advisory/config";
import { DirectorIntelligence } from "@/components/director/DirectorIntelligence";

// Mocked server functions and fixture data: this checks the screen's behaviour, not live access.
const server = vi.hoisted(() => ({
  getDirectorAdvisory: vi.fn(),
  askDirectorAdvisor: vi.fn(),
  recordDirectorDecision: vi.fn(),
  getDirector: vi.fn(),
}));
vi.mock("@/lib/director.functions", () => server);
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/content.functions", () => ({ getPublicDailyContent: vi.fn() }));

const games = projectRegistry(catalog);
const policy = {
  advisoryEnabled: false,
  monthlyBudgetUsd: 0,
  proposedMonthlyCapUsd: 10,
  maxConcurrentRequests: 1,
  maxRequestsPerMinute: 3,
};
const fixture = {
  scope: "global",
  constitutionVersion: "director-constitution-v1",
  model: ADVISORY_MODEL,
  policy,
  prerequisites: advisoryPrerequisites({
    policy,
    pricing: ADVISORY_PRICING,
    reviewed: ADVISORY_PROVIDER_REVIEWED,
    credentialConfigured: true,
  }),
  context: buildAdvisoryContext("global", {
    games,
    ruleDrafts: [],
    draftPolicy: {},
    readiness: games.map((game) => evaluateReadiness(game, false)),
    decisions: [],
  }),
  usage: { period: "2026-12", requestCount: 0, committedUsd: 0, settledUsd: 0, unsettledCount: 0 },
  decisions: { current: [], history: [], currentCount: 0, historyCount: 0 },
};
function renderTab() {
  server.getDirectorAdvisory.mockResolvedValue(fixture);
  server.recordDirectorDecision.mockResolvedValue({
    decisionKey: "k",
    version: 1,
    status: "PROPOSED",
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DirectorIntelligence
        games={games.map(({ id, name }) => ({ id, name }))}
        scope="global"
        onScopeChange={() => {}}
      />
    </QueryClientProvider>,
  );
}
describe("Director Intelligence tab (mocked server)", () => {
  it("shows the disabled state, real zero usage and context, and cannot send", async () => {
    renderTab();
    expect(await screen.findByText("DISABLED")).toBeInTheDocument();
    expect(screen.getByText(/0 requests/)).toBeInTheDocument();
    expect(screen.getByText(/Proposed future cap: \$\s*10 \(not activated\)/)).toBeInTheDocument();
    expect(screen.getAllByText("Not met")).toHaveLength(4);
    expect(screen.getByText("catalog:math-decide")).toBeInTheDocument();
    expect(screen.getByText("missing:player-analytics")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Question"), { target: { value: "What next?" } });
    const send = screen.getByRole("button", { name: "Send to advisor" });
    expect(send).toBeDisabled();
    fireEvent.click(send);
    expect(server.askDirectorAdvisor).not.toHaveBeenCalled();
  });
  it("records a decision only after every field and the confirmation are set", async () => {
    renderTab();
    const save = await screen.findByRole("button", { name: "Record decision" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Keep rounds short" } });
    fireEvent.change(screen.getByLabelText("Decision"), { target: { value: "Five rounds." } });
    fireEvent.change(screen.getByLabelText(/^Provenance/), { target: { value: "Owner review" } });
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(save).toBeEnabled();
    fireEvent.click(save);
    await waitFor(() =>
      expect(server.recordDirectorDecision).toHaveBeenCalledWith({
        data: {
          decisionKey: null,
          scope: "global",
          title: "Keep rounds short",
          statement: "Five rounds.",
          status: "PROPOSED",
          provenance: "Owner review",
          confirmed: true,
        },
      }),
    );
    expect(
      await screen.findByText("Decision recorded as version 1 (PROPOSED)."),
    ).toBeInTheDocument();
  });
});
