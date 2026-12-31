import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { directorAdvisoryQuery } from "@/director/queries";
import { askDirectorAdvisor, recordDirectorDecision } from "@/lib/director.functions";
import {
  advisoryLimits,
  decisionStatuses,
  GLOBAL_SCOPE,
  type AdvisoryResponse,
} from "@/director/advisory/schemas";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
type Exchange = { question: string; note: string; response: AdvisoryResponse | null };
type Status = (typeof decisionStatuses)[number];
const emptyDecision = {
  decisionKey: null as string | null,
  title: "",
  statement: "",
  status: "PROPOSED" as Status,
  provenance: "",
};
function Bullets({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="list-inside list-disc text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
export function DirectorIntelligence({
  games,
  scope,
  onScopeChange,
}: {
  games: { id: string; name: string }[];
  scope: string;
  onScopeChange: (scope: string) => void;
}) {
  const activeScope =
    scope === GLOBAL_SCOPE || games.some((game) => game.id === scope) ? scope : GLOBAL_SCOPE;
  const advisory = useQuery(directorAdvisoryQuery(activeScope));
  const queryClient = useQueryClient();
  const ask = useServerFn(askDirectorAdvisor);
  const record = useServerFn(recordDirectorDecision);
  const [question, setQuestion] = useState("");
  // Session only: the conversation is not stored and is lost on reload.
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [decision, setDecision] = useState(emptyDecision);
  const [confirmed, setConfirmed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const sending = useMutation({
    mutationFn: (text: string) =>
      ask({
        data: {
          requestId: crypto.randomUUID(),
          scope: activeScope,
          question: text,
          confirmed: true,
        },
      }),
    onSuccess: async (outcome, text) => {
      setExchanges((previous) => [
        ...previous,
        outcome.status === "OK"
          ? {
              question: text,
              note: "Advisory response. Recommendations only; nothing was changed." + (outcome.costCredits === undefined ? "" : ` Estimated usage: ${outcome.costCredits.toFixed(5)} credits.`),
              response: outcome.response,
            }
          : {
              question: text,
              note: outcome.reason === "TIMEOUT_OUTCOME_UNKNOWN"
                ? "The model exceeded the response deadline. The estimated cost remains reserved; no automatic retry was made. Further requests are paused until the charge is reviewed."
                : `No advisory response (${outcome.status}: ${outcome.reason}).`,
              response: null,
            },
      ]);
      setQuestion("");
      await queryClient.invalidateQueries({ queryKey: ["director", "advisory"] });
    },
    onError: (_error, text) =>
      setExchanges((previous) => [
        ...previous,
        { question: text, note: "Request failed. Check administrator access.", response: null },
      ]),
  });
  const saving = useMutation({
    mutationFn: () =>
      record({
        data: { ...decision, scope: activeScope, confirmed: true },
      }),
    onSuccess: async (saved) => {
      setFeedback(`Decision recorded as version ${saved.version} (${saved.status}).`);
      setDecision(emptyDecision);
      setConfirmed(false);
      await queryClient.invalidateQueries({ queryKey: ["director"] });
    },
    onError: () => setFeedback("Decision could not be recorded. Nothing was saved."),
  });
  if (advisory.isPending) return <p>Loading Director Intelligence…</p>;
  if (advisory.isError)
    return <p>Director Intelligence is unavailable. Check administrator access and try again.</p>;
  const data = advisory.data;
  const trial = data.creditTrial;
  const ready = trial?.ready === true || data.prerequisites.every((item) => item.met);
  const decisionValid =
    decision.title.trim() !== "" &&
    decision.statement.trim() !== "" &&
    decision.provenance.trim() !== "";
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-3">
            Advisory status <Badge variant="secondary">{ready ? "READY" : "DISABLED"}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Read-only advisor. It can recommend; it cannot change games, rules, settings, budgets or
            rights. Constitution: {data.constitutionVersion}. Model: {data.model.id}.
          </p>
          <p>
            Usage {data.usage.period} (UTC): {data.usage.requestCount} requests · $
            {data.usage.committedUsd} committed · ${data.usage.settledUsd} settled. Active monthly
            budget: ${data.policy.monthlyBudgetUsd}. Proposed future cap: $
            {data.policy.proposedMonthlyCapUsd} (not activated).
          </p>
          {trial && <div className="space-y-1 rounded border p-3">
            <h3 className="font-semibold">One-credit AI test allowance</h3>
            <p>{trial.requestCount} test requests · {(trial.chargedMicros/1_000_000).toFixed(5)} credits charged or reserved · {Math.max(0,trial.capMicros-trial.chargedMicros)/1_000_000} remaining of {trial.capMicros/1_000_000} credits.</p>
            <p>{trial.openCount || trial.unknownCount ? "Further requests paused pending usage reconciliation. Check More → AI → Logs in Lovable for the matching request; do not retry before review." : trial.ready ? "Test chat is available; no monthly renewal. Production AI stays disabled." : "Test chat is unavailable."}</p>
          </div>}
          <h3 className="font-semibold">Standard USD-mode setup (not used by credit trial)</h3>
          <ul className="space-y-2">
            {data.prerequisites.map((item) => (
              <li key={item.id}>
                <Badge variant={item.met ? "secondary" : "outline"}>
                  {item.met ? "Met" : "Not met"}
                </Badge>{" "}
                <strong>{item.label}</strong>
                <p className="text-muted-foreground">{item.detail}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <div className="max-w-sm space-y-2">
        <Label htmlFor="advisory-scope">Scope</Label>
        <Select value={activeScope} onValueChange={onScopeChange}>
          <SelectTrigger id="advisory-scope">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={GLOBAL_SCOPE}>All games (global)</SelectItem>
            {games.map((game) => (
              <SelectItem key={game.id} value={game.id}>
                {game.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Ask the advisor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="advisory-question">Question</Label>
          <Textarea
            id="advisory-question"
            value={question}
            maxLength={advisoryLimits.questionChars}
            onChange={(event) => setQuestion(event.target.value)}
          />
          <Button
            disabled={!ready || sending.isPending || question.trim() === ""}
            onClick={() => sending.mutate(question.trim())}
          >
            Send to advisor
          </Button>
          <p className="text-sm text-muted-foreground">
            {ready
              ? "Nothing is sent until you press Send. Each request uses the context shown below."
              : "Advisory is disabled. No AI request is made until the credit trial or standard prerequisites are available."}{" "}
            The conversation is kept for this session only and is not stored.
          </p>
          {exchanges.map((exchange, index) => (
            <div key={index} className="space-y-2 border-t pt-3">
              <p className="text-sm">
                <strong>You:</strong> {exchange.question}
              </p>
              <p className="text-sm">{exchange.note}</p>
              {exchange.response && (
                <div className="space-y-2">
                  <p>{exchange.response.summary}</p>
                  <Bullets
                    title="Findings"
                    items={exchange.response.findings.map(
                      (item) =>
                        `[${item.classification}] ${item.statement} (${item.evidenceRefs.join(", ") || "no evidence"})`,
                    )}
                  />
                  <Bullets
                    title="Recommendations"
                    items={exchange.response.recommendations.map(
                      (item) =>
                        `[${item.priority}] ${item.title}: ${item.rationale} (${item.evidenceRefs.join(", ") || "no evidence"})`,
                    )}
                  />
                  <Bullets title="Assumptions" items={exchange.response.assumptions} />
                  <Bullets title="Risks" items={exchange.response.risks} />
                  <Bullets title="Open questions" items={exchange.response.openQuestions} />
                  <p className="text-sm">
                    <strong>Next action:</strong> {exchange.response.nextAction}
                  </p>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Context preview and provenance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Exactly this would accompany a question for the selected scope:{" "}
            {data.context.items.length} items, {data.context.totalChars} characters. No identities,
            audit entries, credentials or player data are included.
          </p>
          {data.context.notices.map((notice) => (
            <p key={notice}>Notice: {notice}</p>
          ))}
          {data.context.items.map((item) => (
            <div key={item.ref} className="border-t pt-2">
              <div>
                <Badge variant="outline">{item.label}</Badge> <code>{item.ref}</code>
              </div>
              <p className="text-muted-foreground">{item.provenance}</p>
              <pre className="overflow-auto whitespace-pre-wrap text-xs">{item.content}</pre>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Decision memory</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p>
            Record product decisions you have reviewed yourself. Entries are immutable versions and
            are audited. Only APPROVED decisions reach the advisor. Advisor suggestions are never
            recorded automatically, and no decision activates a rule.
          </p>
          <div className="grid gap-3">
            <p>
              {decision.decisionKey ? "New version of an existing decision" : "New decision"} ·
              Scope: {activeScope}
              {decision.decisionKey && (
                <Button variant="link" onClick={() => setDecision(emptyDecision)}>
                  Start a new decision instead
                </Button>
              )}
            </p>
            <Label htmlFor="decision-title">Title</Label>
            <Input
              id="decision-title"
              maxLength={200}
              value={decision.title}
              onChange={(event) => setDecision({ ...decision, title: event.target.value })}
            />
            <Label htmlFor="decision-statement">Decision</Label>
            <Textarea
              id="decision-statement"
              maxLength={4000}
              value={decision.statement}
              onChange={(event) => setDecision({ ...decision, statement: event.target.value })}
            />
            <Label htmlFor="decision-status">Status</Label>
            <Select
              value={decision.status}
              onValueChange={(value) =>
                setDecision({
                  ...decision,
                  status: decisionStatuses.find((status) => status === value) ?? "PROPOSED",
                })
              }
            >
              <SelectTrigger id="decision-status" className="max-w-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {decisionStatuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Label htmlFor="decision-provenance">
              Provenance (who decided, when, based on what)
            </Label>
            <Input
              id="decision-provenance"
              maxLength={1000}
              value={decision.provenance}
              onChange={(event) => setDecision({ ...decision, provenance: event.target.value })}
            />
            <label className="flex items-center gap-2">
              <Checkbox
                checked={confirmed}
                onCheckedChange={(value) => setConfirmed(value === true)}
              />
              I reviewed this decision and want to record it permanently.
            </label>
            <div>
              <Button
                disabled={!confirmed || !decisionValid || saving.isPending}
                onClick={() => saving.mutate()}
              >
                Record decision
              </Button>
            </div>
            <p role="status">{feedback}</p>
          </div>
          <h3 className="font-semibold">Current decisions ({data.decisions.currentCount})</h3>
          {data.decisions.current.length === 0 ? (
            <p>No decisions recorded.</p>
          ) : (
            data.decisions.current.map((item) => (
              <div key={item.id} className="space-y-1 border-t pt-2">
                <div>
                  <Badge variant="outline">{item.status}</Badge> <strong>{item.title}</strong> ·{" "}
                  {item.scope} · Version {item.version}
                </div>
                <p>{item.statement}</p>
                <p className="text-muted-foreground">Provenance: {item.provenance}</p>
                <Button
                  variant="outline"
                  disabled={item.scope !== activeScope}
                  onClick={() =>
                    setDecision({
                      decisionKey: item.decision_key,
                      title: item.title ?? "",
                      statement: item.statement ?? "",
                      status:
                        decisionStatuses.find((status) => status === item.status) ?? "PROPOSED",
                      provenance: "",
                    })
                  }
                >
                  {item.scope === activeScope ? "Record new version" : "Switch scope to revise"}
                </Button>
              </div>
            ))
          )}
          {data.decisions.currentCount > data.decisions.current.length && (
            <p>Showing the 50 most recent decisions.</p>
          )}
          <h3 className="font-semibold">Version history ({data.decisions.historyCount})</h3>
          {data.decisions.history.length === 0 ? (
            <p>No decision versions recorded.</p>
          ) : (
            data.decisions.history.map((item) => (
              <p key={item.id}>
                {item.created_at} · {item.title} · Version {item.version} · {item.status} ·{" "}
                {item.scope}
              </p>
            ))
          )}
          {data.decisions.historyCount > data.decisions.history.length && (
            <p>Showing the 50 most recent versions.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
