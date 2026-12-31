import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { directorQuery } from "@/director/queries";
import { runDirectorReadiness, exportDirectorJson } from "@/lib/director.functions";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RuleEditor } from "./RuleEditor";
import { DirectorIntelligence } from "./DirectorIntelligence";
import { DirectorProduction } from "./DirectorProduction";
const sections = ["overview", "games", "rules", "insights", "settings", "intelligence", "production"];
const route = getRouteApi("/admin/game-director");
export function DirectorDashboard() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const page = Math.min(100000, Math.max(1, Math.floor(search.page) || 1));
  const section = sections.includes(search.section) ? search.section : "overview";
  const { data } = useSuspenseQuery(directorQuery(page));
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ key: string; text: string } | null>(null);
  const [exported, setExported] = useState("");
  const [operation, setOperation] = useState("");
  const check = useServerFn(runDirectorReadiness);
  const exportJson = useServerFn(exportDirectorJson);
  const readiness = useMutation({
    mutationFn: () => check(),
    onSuccess: async () => {
      setOperation("Automation readiness recorded: BLOCKED. Manual Production remains separate. No AI requests were made.");
      await queryClient.invalidateQueries({ queryKey: ["director"] });
    },
    onError: () => setOperation("Readiness check failed. Check administrator access."),
  });
  const exporting = useMutation({
    mutationFn: (id: string | null) => exportJson({ data: { id } }),
    onSuccess: async (text) => {
      setExported(text);
      setOperation("JSON export prepared and audited.");
      await queryClient.invalidateQueries({ queryKey: ["director"] });
    },
    onError: () => setOperation("Export failed. No JSON was exported."),
  });
  const manualGames=data.manualPublishingGameIds??[];
  const gameIds = data.games.map((game) => game.id);
  const total =
    section === "rules"
      ? data.counts.rules
      : section === "insights"
        ? Math.max(data.counts.audit, data.counts.runs)
        : 0;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm text-muted-foreground">minitrivia · Internal administration</p>
          <h1 className="text-3xl font-semibold">AI Game Director V0.3 Preview</h1>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary">STANDBY</Badge>
          <Button
            variant="outline"
            onClick={async () => {
              await queryClient.cancelQueries();
              queryClient.clear();
              await supabase.auth.signOut();
              await navigate({ to: "/admin/login", replace: true });
            }}
          >
            Sign out
          </Button>
        </div>
      </header>
      <p className="text-sm text-muted-foreground">
        Manual Production is available for connected games. Advisory test availability is shown in Director Intelligence. Automated generation, scheduling and publishing remain disabled; public daily content requires explicit owner approval.
      </p>
      <Tabs
        value={section}
        onValueChange={(value) =>
          void navigate({
            to: ".",
            search: (previous) => ({ ...previous, section: value, page: 1 }),
          })
        }
      >
        <TabsList className="h-auto flex-wrap justify-start">
          {sections.map((value) => (
            <TabsTrigger key={value} value={value}>
              {value === "intelligence"
                ? "Director Intelligence"
                : value[0]!.toUpperCase() + value.slice(1)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="production"><DirectorProduction /></TabsContent>
        <TabsContent value="overview" className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Registered games", data.games.length],
              ["Manual Production adapters", manualGames.length],
              ["Games awaiting an adapter", data.games.length-manualGames.length],
              ["Draft rule versions", data.totals.draftCount],
              ["AI requests", data.totals.aiRequestCount],
              ["AI cost (USD)", data.totals.aiCostUsd],
            ].map(([label, count]) => (
              <Card key={label}>
                <CardHeader>
                  <CardTitle className="text-sm">{label}</CardTitle>
                </CardHeader>
                <CardContent className="text-3xl">{count}</CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Operational boundaries</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p>AI generation: DISABLED · Budget: $0</p>
              <p>Automatic scheduling and publishing: DISABLED.</p>
              <p>Manual Production validates connected games and requires human approval. Legacy readiness checks below describe automation only.</p>
            </CardContent>
          </Card>
          <h2 className="text-lg font-semibold">Most recent administrative operations</h2>
          {data.audit.length === 0 ? (
            <p>No administrative operations recorded.</p>
          ) : (
            <ul className="space-y-2">
              {data.audit.slice(0, 5).map((item) => (
                <li key={item.id}>
                  {item.operation} · {item.created_at}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="games" className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Game</TableHead>
                <TableHead>Category / current world</TableHead>
                <TableHead>Director integration</TableHead>
                <TableHead>Rules</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.games.map((game) => (
                <TableRow key={game.id}>
                  <TableCell>
                    <strong>{game.name}</strong>
                    <p className="text-xs">{game.id}</p>
                  </TableCell>
                  <TableCell>
                    {game.category} / {game.world}
                  </TableCell>
                  <TableCell>
                    {manualGames.includes(game.id)?"MANUAL PRODUCTION":"ADAPTER PENDING"}<p className="text-xs">Existing gameplay available · Automation disabled</p>
                  </TableCell>
                  <TableCell>
                    {data.totals.draftGameIds.includes(game.id) ? "DRAFT only" : "UNCONFIGURED"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {data.games.map((game) => (
            <Card key={game.id}>
              <CardHeader>
                <CardTitle>{game.name} · Automation readiness</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
                {Object.entries(game.capabilities).map(([name, status]) => (
                  <p key={name}>
                    {name}: {status}
                  </p>
                ))}
                <p>{manualGames.includes(game.id)?"Manual content validation and publishing available in Production.":"Manual Production adapter pending."}</p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="rules" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Create or import a rule draft</CardTitle>
            </CardHeader>
            <CardContent>
              {data.games.map((game) => (
                <Button
                  key={game.id}
                  className="mb-3 mr-2"
                  variant="outline"
                  onClick={() =>
                    setEditing({
                      key: game.id,
                      text: JSON.stringify(
                        {
                          schemaVersion: 1,
                          kind: "game-rule-draft",
                          gameId: game.id,
                          description: "",
                          rules: {},
                        },
                        null,
                        2,
                      ),
                    })
                  }
                >
                  New: {game.name}
                </Button>
              ))}
              {editing ? (
                <RuleEditor key={editing.key} initialText={editing.text} gameIds={gameIds} />
              ) : (
                <p>
                  Choose a game to prepare an empty draft, or load a version below. No default game
                  rules are supplied.
                </p>
              )}
            </CardContent>
          </Card>
          <h2 className="text-lg font-semibold">Rule version history</h2>
          {data.rules.length === 0 ? (
            <p>No draft rules saved.</p>
          ) : (
            data.rules.map((rule) => (
              <Card key={rule.id}>
                <CardContent className="space-y-3 pt-6">
                  <p>
                    {rule.game_id} · Version {rule.version} · {rule.status}
                  </p>
                  <p className="text-sm">
                    {rule.description || "No description"} · {rule.created_at}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() =>
                        setEditing({
                          key: rule.id,
                          text: JSON.stringify(
                            {
                              schemaVersion: 1,
                              kind: "game-rule-draft",
                              gameId: rule.game_id,
                              description: rule.description,
                              rules: rule.rules,
                            },
                            null,
                            2,
                          ),
                        })
                      }
                    >
                      Edit as new version
                    </Button>
                    <Button
                      variant="outline"
                      disabled={exporting.isPending}
                      onClick={() => exporting.mutate(rule.id)}
                    >
                      Export version {rule.version}
                    </Button>
                    <Button disabled>Approval unavailable</Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
        <TabsContent value="insights" className="space-y-5">
          <p>Player analytics not connected</p>
          <p>Configured games: 0 / {data.games.length}. Drafts do not establish readiness.</p>
          <Button disabled={readiness.isPending} onClick={() => readiness.mutate()}>
            Run readiness check
          </Button>
          {data.readiness.games.map((game) => (
            <Card key={game.gameId}>
              <CardHeader>
                <CardTitle>
                  {game.gameId} · {game.status}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-inside list-disc text-sm">
                  {game.missing.map((missing) => (
                    <li key={missing}>{missing}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
          <h2 className="text-lg font-semibold">Readiness-check history</h2>
          {data.runs.length === 0 ? (
            <p>No readiness checks recorded.</p>
          ) : (
            data.runs.map((run) => (
              <p key={run.id}>
                {run.started_at} · {run.status} · AI requests: {run.ai_request_count}
              </p>
            ))
          )}
          <h2 className="text-lg font-semibold">Audit history</h2>
          {data.audit.length === 0 ? (
            <p>No administrative operations recorded.</p>
          ) : (
            data.audit.map((item) => (
              <p key={item.id}>
                {item.operation} · {item.game_id ?? "Director"} · {item.created_at}
              </p>
            ))
          )}
        </TabsContent>
        <TabsContent value="settings" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Safe Director defaults</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="overflow-auto text-xs">{JSON.stringify(data.config, null, 2)}</pre>
              <p className="my-4 text-sm">
                Optional policies are drafts only. Unsupported activation is rejected by the server
                and database.
              </p>
              <Button
                variant="outline"
                disabled={exporting.isPending}
                onClick={() => exporting.mutate(null)}
              >
                Export settings JSON
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Import draft settings</CardTitle>
            </CardHeader>
            <CardContent>
              <RuleEditor
                kind="settings"
                initialText={JSON.stringify(
                  { schemaVersion: 1, kind: "director-settings-draft", settings: data.config },
                  null,
                  2,
                )}
                gameIds={gameIds}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="intelligence">
          <DirectorIntelligence
            games={data.games.map(({ id, name }) => ({ id, name }))}
            scope={search.scope}
            onScopeChange={(scope) =>
              void navigate({ to: ".", search: (previous) => ({ ...previous, scope }) })
            }
          />
        </TabsContent>
      </Tabs>
      {total > 25 && (
        <nav aria-label="Director history pagination" className="flex items-center gap-4">
          <Button asChild variant="outline" disabled={page <= 1}>
            <Link to="/admin/game-director" search={{ ...search, page: Math.max(1, page - 1) }}>
              Previous page
            </Link>
          </Button>
          <span>Page {page}</span>
          {page * 25 < total && (
            <Button asChild variant="outline">
              <Link to="/admin/game-director" search={{ ...search, page: page + 1 }}>
                Next page
              </Link>
            </Button>
          )}
        </nav>
      )}
      <p role="status" className="text-sm">
        {operation}
      </p>
      {exported && (
        <Card>
          <CardHeader>
            <CardTitle>Authorized JSON export</CardTitle>
          </CardHeader>
          <CardContent>
            <label className="block text-sm">
              Exported JSON
              <Textarea readOnly value={exported} className="mt-2 min-h-48 font-mono text-xs" />
            </label>
            <p className="mt-2 text-sm">
              Copy this JSON to your external rule-design workflow. No credentials or user data are
              included.
            </p>
            <Button className="mt-3" variant="outline" onClick={() => setExported("")}>
              Close export
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
