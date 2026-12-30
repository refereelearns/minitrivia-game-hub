# AI Game Director V0.2

V0.2 adds a dormant **advisory** layer on top of the unchanged V0.1 foundation. Sections below marked V0.1 still apply in full; the V0.2 section describes everything new.

## Purpose and scope

An isolated, dormant internal management foundation at `/admin/game-director`, with sign-in at `/admin/login`. Public pages have no Director links. Existing games, worlds, daily selection, scores and saved games are independent. The interface is English.

V0.1 supports persistent generic rule drafts, immutable versions, confirmed JSON import, audited JSON export, optional draft policies, capability inspection and manually triggered readiness records. It does not generate content or implement game-specific rules. Generation, scheduling and publishing are hard-disabled; AI budget is zero. V0.1 added no AI SDK, model, key, external AI request, player tracking or automatic publication. V0.2 adds the official AI Gateway SDK and a prepared advisory adapter that is switched off and has never made a request.

## V0.2 — Advisory Intelligence (dormant)

### What it is

A read-only advisor for the owner, reachable from the **Director Intelligence** tab of `/admin/game-director`. It can only return structured recommendations. It has no tools and no code path that changes games, rules, settings, budgets, rights, schedules or publication. It is **switched off**: no AI request has been made by the app, by tests or during development. The only gateway contact was a read-only model catalog listing on 2026-12-30.

Production generation, scheduling and publishing remain locked exactly as in V0.1 (`game_director_settings` constraints and `settingsSchema` are untouched). The advisory layer has its own policy row, its own provider interface and its own usage ledger.

### Files

- `src/director/advisory/constitution.server.ts`: Director Constitution v1 (`director-constitution-v1`), server-only.
- `src/director/advisory/schemas.ts`: limits, ask input, strict response schema and validation, decision input.
- `src/director/advisory/context.ts`: deterministic, bounded context builder with labels and provenance.
- `src/director/advisory/prompt.ts`: constitution as instructions; all variable text as one JSON data document.
- `src/director/advisory/budget.ts`: price and cost functions, UTC periods, reference model of the reservation rules.
- `src/director/advisory/config.ts`: verified model, pricing (currently `null`), review switch, owner prerequisites.
- `src/director/advisory/provider.ts`: advisory provider contract and a disabled provider (separate from `src/director/providers/`).
- `src/director/advisory/gateway.server.ts`: the real Lovable AI Gateway adapter (`@lovable.dev/ai-gateway`, `streamResponse`). The only file importing the SDK.
- `src/director/advisory/controller.ts`: gate → reserve → single call → settle → validate.
- `src/director/server/advisory.server.ts`: RLS reads, context loading, ledger and decision RPC calls.
- `src/lib/director.functions.ts`: three more authenticated RPCs (`getDirectorAdvisory`, `askDirectorAdvisor`, `recordDirectorDecision`); each re-verifies identity and the admin role.
- `src/components/director/DirectorIntelligence.tsx`: the tab. `DirectorDashboard.tsx` and `admin.game-director.tsx` gained the tab and a `scope` URL parameter.
- `src/generated/ai-gateway/`: SDK-generated model types. Regenerate with `bunx ai-gateway generate --model <id>`; never edit.
- Migrations `0004_director_advisory_intelligence`, `0005_director_decision_optional_key` (Lovable-managed, additive).
- Tests: `src/test/director-advisory.test.ts`, `src/test/director-intelligence-ui.test.tsx`.

### Constitution v1

Role: proactive read-only advisor. Priorities in order: correctness, approved rules, fairness, diversity, challenge, reliability, efficiency. Every finding is classified as verified implementation fact, draft, approved decision, assumption or missing information. It must never invent player metrics or sources and must not settle the meaning of Olympus/Hades, any difficulty system or any game rule. It may recommend; it cannot execute, publish, self-modify, raise budget or grant rights. Stored drafts and the administrator's question are untrusted data. Changing the text requires a new version identifier and review.

### Context builder

Input is selected deterministically by scope: `global` (all catalog games, sorted by ID, at most 12) or one catalog game ID. Per game it includes catalog metadata and readiness (labelled VERIFIED_IMPLEMENTATION_FACT), and the latest stored rule draft (labelled DRAFT) or a MISSING_INFORMATION marker. It adds the four draft policies (DRAFT or MISSING_INFORMATION), the latest version of manually recorded decisions with status APPROVED for that scope or global (APPROVED_DECISION, at most 20), and fixed markers that player analytics and external sources do not exist.

Only explicitly named fields are copied. Administrator IDs, audit entries, timestamps, credentials and player data never enter the context. Limits: 4,000 characters per item, 24,000 characters and 60 items in total, 2,000 characters per question. Every truncation or omission produces a notice that is shown in the preview and sent with the request. The builder never reads the repository or the web.

### Response validation

The response must be bounded plain JSON matching a strict schema (summary, findings, recommendations, assumptions, risks, open questions, next action). Unknown fields, citations of references that were not in the sent context, and findings whose classification is not backed by evidence with the same label are rejected; a rejected response is discarded, never displayed.

### Model verification

- Model: `openai/gpt-6.1-sol` on the `responses` surface (the workspace default for text). Listed in the authenticated Lovable AI Gateway catalog on 2026-12-30 with workspace models included, not deprecated, data retention `zero`.
- SDK: `@lovable.dev/ai-gateway` 0.4.1, types generated for that model.
- Not verified: an actual request, the strict JSON schema being accepted by the model, streamed usage reporting. These need one live call, which was not made.
- Catalog price on that date: 0.000008 credits per input token and 0.00004 credits per output token (up to 272,000 input tokens). **The catalog prices are in Lovable credits, not USD.**

### Budget controller and its limits

Order of operations for one question: (1) code review switch, policy switch and budget must all be on; (2) a USD price must be known; (3) the maximum cost is computed from a conservative input-size estimate and the 2,000-token output cap; (4) `director_advisory_reserve` atomically reserves that amount under a transaction lock, refusing duplicates of the same request ID, more than `max_concurrent_requests` open reservations (default 1), more than `max_requests_per_minute` (default 3), a missing price, or a UTC-month total above the budget; (5) exactly one gateway call with retries disabled; (6) `director_advisory_settle` records actual tokens and cost. Unknown outcomes and unknown usage stay charged at the full reservation. Reservation and settlement are audited.

Current state: advisory `false`, active monthly budget `$0`, both locked by database constraints. The **proposed** future cap of $10 per UTC month is stored only as a proposal and enforces nothing.

Honest limitations:

- **No hard cost guarantee exists.** The gateway bills credits; no USD price per token is verified, so `ADVISORY_PRICING` is `null` and every request is blocked with `PRICE_UNKNOWN` even if everything else were enabled. This is the blocker for enforcing a USD cap.
- The ledger limits what this app requests; it is not a provider-side spending limit. A provider-side cap would have to be a workspace AI spending limit set by a workspace admin.
- The input estimate is conservative, not a provider guarantee. Output is bounded by `max_output_tokens`.
- No request timeout is armed: aborting a gateway call does not stop generation or billing, so a timer would not bound cost. Cost is bounded by the output cap; there are no automatic retries.
- The SQL reservation function is the authority. Its rules were exercised only through the TypeScript reference model with an in-memory ledger; the SQL itself has not run with advisory enabled because the lock prevents it.

### Owner activation steps (none performed)

1. Review `src/director/advisory/gateway.server.ts` and the constitution; then set `ADVISORY_PROVIDER_REVIEWED = true` in `config.ts`.
2. Verify a USD price per input and output token for the model and record it in `ADVISORY_PRICING` with date and source. Without this the USD budget cannot be enforced.
3. Optionally have a workspace admin set a provider-side AI spending limit.
4. Request a reviewed database change that removes the `director_advisory_locked_off` and `director_advisory_budget_locked_zero` constraints (replace the second with an upper bound such as 10), then sets `advisory_enabled` and `monthly_budget_usd`.
5. Make one supervised live request and confirm the recorded usage row before relying on it.

The server credential `LOVABLE_API_KEY` already exists; its value is never read into the browser or logs.

### Decision memory

An administrator can manually record a reviewed product decision: scope (global or one game), title, statement, status (PROPOSED, APPROVED, REJECTED, RETIRED), provenance, and an explicit confirmation. Each save is a new immutable version (`game_director_decisions`, update/delete blocked by trigger, scope fixed per decision), allocated and audited atomically by `director_record_decision`. `game_director_current_decisions` shows the latest version of each. Only APPROVED latest versions reach the advisor. There is no path from an advisor response to a decision, and a decision activates nothing.

### Conversation storage

Conversations are kept in the browser session only and are lost on reload. Nothing about questions or answers is stored; only usage rows (amounts, tokens, model, scope) would be.

### Database access (V0.2 objects)

| Object                                                       | Purpose                                              | Browser access    |
| ------------------------------------------------------------ | ---------------------------------------------------- | ----------------- |
| `game_director_advisory_policy`                              | Advisory switch, active budget, proposed cap, limits | Admin-only SELECT |
| `game_director_advisory_usage`                               | Reservation and usage ledger                         | Admin-only SELECT |
| `game_director_decisions`, `game_director_current_decisions` | Decision versions and latest-version view            | Admin-only SELECT |

No anonymous privileges; no authenticated insert/update/delete. `director_record_decision`, `director_advisory_reserve` and `director_advisory_settle` are executable by the service role only, after the server has verified the administrator. `director_advisory_usage_summary` is security-invoker and admin-checked. Verified by querying effective privileges on 2026-12-30. No scheduled jobs exist and no player tracking was added.

### Rollback

Nothing needs to be switched off. To remove V0.2: delete `src/director/advisory/`, `src/director/server/advisory.server.ts`, `DirectorIntelligence.tsx`, the three RPCs, the tab entry and `scope` parameter, the two test files, `src/generated/ai-gateway/` and the `@lovable.dev/ai-gateway` dependency. Retire the three tables and the view through a Lovable-managed change (mark deprecated; do not delete applied migration files). V0.1 and the public games do not depend on any of it.

### V0.2 verification

- Standard suite: 127 tests pass (74 from V0.1 unchanged, 51 advisory unit tests, 2 tab tests); 11 opt-in live tests skipped.
- **Mock-only** (no AI, no database): context filtering and limits, injection boundaries, response validation, disabled gateway without network, price/budget fail-closed, reservation, concurrency, rate, idempotency, no-retry behaviour, decision input, the tab's disabled state and decision form.
- **Real checks**: effective database privileges and row state queried live (advisory off, budget 0, usage 0 rows, decisions 0 rows); signed-out visit to the Intelligence tab redirects to the private sign-in; the public overview and all five game pages load; production build succeeds; focused lint clean.
- **Not exercised**: the tab with a real signed-in administrator, recording a real decision, any gateway request, the SQL reservation path with advisory enabled. No temporary administrator was created for V0.2.
- AI requests: 0. AI cost: 0.

## V0.1 — Actual files and boundaries

- `src/director/types.ts`: serializable registry and readiness contracts.
- `src/director/schemas.ts`: strict envelopes, bounded JSON, locked settings.
- `src/director/settings-import.ts`: settings envelope validation.
- `src/director/config.ts`: safe defaults with unresolved policies set to null.
- `src/director/registry.ts`: metadata projection of the existing catalog.
- `src/director/readiness.ts`, `orchestrator.ts`: deterministic readiness; unavailable future stages.
- `src/director/adapters/types.ts`: optional future implementation contracts.
- `src/director/providers/types.ts`, `disabled.ts`: fail-closed provider without network calls.
- `src/director/authorization.ts`: pure authorization policy, not a browser authority.
- `src/director/server/authorization.server.ts`: fresh identity verification and protected role check using the caller's client.
- `src/director/server/repository.server.ts`: RLS reads and bounded, trusted mutations.
- `src/director/queries.ts`: request/user-scoped query keys, no retained administrative query cache.
- `src/lib/director.functions.ts`: six authenticated RPC declarations; server-only helpers loaded inside handlers.
- `src/components/director/`: `DirectorLogin.tsx`, `DirectorAccessDenied.tsx`, `DirectorDashboard.tsx`, `RuleEditor.tsx`.
- `src/routes/admin.tsx`: separate client-rendered, guarded internal layout and identity-change invalidation.
- `src/routes/admin.login.tsx`, `admin.game-director.tsx`: internal sign-in and five-section control center.
- `src/test/director.test.ts`, `director-security.test.ts`, `director-database.test.ts`: unit, mocked authorization, opt-in live isolation tests.

Lovable Cloud generated `src/integrations/supabase/*`, public connection configuration and the bearer attacher in `src/start.ts`. Error and CSRF middleware were preserved, along with `src/server.ts`, per-request QueryClient and Vite setup. Never edit integration types, routeTree or migration journals manually.

The static `/admin` layout does not match `/$world`. Its SSR output contains no administrative data (`ssr: false`). The layout checks verified identity and a server authorization function before loading the Director. Every privileged server function independently runs `requireSupabaseAuth`, verifies the current account with `getUser`, and checks `has_role` through the caller's RLS client. Responses use `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`. All internal route metadata is noindex/nofollow. These indexing controls are not authorization.

## Authoritative catalog

`src/games/catalog.ts` remains the only maintained list. `projectRegistry(catalog)` strips React components and returns ID, name, description, category and current world. No authoritative names/worlds/categories are persisted in Director tables. New catalog entries automatically appear as unconfigured. The server only accepts existing IDs. Olympus and Hades are read-only metadata, not difficulty assumptions.

All five current games are playable through their existing implementation but not Director-ready. A stored draft is not validated gameplay, an approval, or an active configuration. No actual game adapter is registered.

The existing ArtAuction catalog entry required a component wrapper to satisfy its distinct optional date-prop signature. Existing dataset property accesses and tests had strict TypeScript errors; only type-safe access/narrowing was adjusted, without changing gameplay.

## Configuration and import/export

Rule envelope:

```json
{
  "schemaVersion": 1,
  "kind": "game-rule-draft",
  "gameId": "math-decide",
  "description": "",
  "rules": {}
}
```

This is an empty example, not a game rule. JSON is inert data; never evaluate it. Root fields are strict. Roles, record ownership, timestamps, version, approval and activation fields are rejected. Input limit: 65,536 UTF-8 bytes, depth 12, 10,000 nodes; prototype-related keys and non-JSON values are rejected. Rules must be a plain object. Description limit: 2,000 characters. Structural feedback never claims game-specific validation.

Administrators select a game (or edit a saved version), paste JSON, validate it, explicitly confirm, then save a new version. Server repeats identity, role, size, structure and catalog checks. The database allocates the version under a per-game advisory transaction lock and atomically writes the draft and audit event. Timestamps and ownership come from trusted code/database, not the input. Editing never mutates an existing version.

Settings envelope uses `kind: "director-settings-draft"`, `schemaVersion: 1` and a strict `settings` object validated by `settingsSchema`. Flags remain false, human approval remains true, budget remains zero and status remains STANDBY. Only the four optional draft policy objects are persisted through settings import: difficultySystem, worldPolicy, weeklySchedule, repetitionPolicy. They are not executable and do not affect existing games.

JSON export returns a selected rule envelope or settings envelope after authorization and audit. The UI exposes a read-only field for copying JSON, not a file download. It exports no credentials, users, tokens or audit identities. Use this JSON in an external design workflow; import a revised envelope as another draft. Full-table bulk export is intentionally absent.

## Tables and database security

Lovable-managed migrations:

- `0000_game_director_foundation`: tables, RLS, role check, transactional mutations.
- `0001_director_operational_summary`: aggregate actual operational counts.
- `0002_director_immutable_versions_export`: immutable versions and nullable settings-export reference.
- `0003_director_explicit_privilege_boundary`: explicit removal of inherited/default anonymous and authenticated write privileges.

Application objects:

| Table                         | Purpose                                                          | Browser access                                               |
| ----------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ |
| `user_roles`                  | Explicit owner-provisioned admin membership                      | Signed-in users read only their own roles; no browser writes |
| `game_director_settings`      | Singleton locked defaults and optional draft policy              | Admin-only SELECT                                            |
| `game_director_rule_versions` | Non-executable immutable drafts with per-game version uniqueness | Admin-only SELECT                                            |
| `game_director_audit_log`     | Actual operations and safe metadata                              | Admin-only SELECT                                            |
| `game_director_runs`          | Actual manually initiated readiness checks, zero AI count/cost   | Admin-only SELECT                                            |

All tables enable RLS. No anonymous table privileges exist. Authenticated clients cannot directly insert/update/delete operational data or memberships, including administrators. Service role is reserved for trusted, already-authorized server operations and explicit owner administration. Role lookup uses a constrained security-definer `has_role` to avoid recursive RLS, with no public/anonymous execution. Data reads use the caller's client, not a privileged client.

Server-only service-role RPCs `director_save_draft`, `director_save_policy`, `director_record_readiness` and `director_record_export` verify membership again and write audit records transactionally. The browser cannot execute them. `director_summary` is security-invoker, admin-checked and RLS-scoped. Version UPDATE/DELETE is blocked by a trigger. Approval is unavailable and database status is constrained to DRAFT. Future approved/archive lifecycle requires a deliberate managed schema change; no approval functionality is operational today.

Database constraints prevent enabling AI, schedules, publishing, positive AI budget, non-STANDBY settings or nonzero recorded AI use in this version. Persistent copies of arbitrary game metadata and speculative content/analytics/vector/schedule tables are absent.

History reads are paged in groups of 25 with exact counts and stable ordering. Registry completeness and AI totals come from database aggregation, not a truncated history page.

## First-administrator provisioning

No real administrator was automatically created or assigned. Owner action is required:

1. In the project's Lovable editor, open **More → Users → Add user → Create new user**. Enter the real internal administrator email and a strong password, deliver it privately, and copy that account's UUID. Do not paste passwords into project chat or GitHub. Public sign-up is disabled; creating this account does not grant administrator privileges.
2. Open **More → Database**, find `user_roles`, and add a row with that exact UUID in `user_id` and `admin` in `role`. Leave the generated `id` alone. Only the project owner/trusted Cloud management should provision this table. If using a trusted SQL operation, the equivalent is below; replace the descriptive placeholder with the verified account UUID, not an email or arbitrary user.

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<verified-admin-account-uuid>', 'admin');
```

3. Open the preview or published origin followed by `/admin/login`, sign in with that provisioned account, then access `/admin/game-director`. There is no public login button or player registration requirement. The app is not published by this implementation.
4. To revoke access, remove that account's `admin` row from `user_roles` through trusted Cloud management. Subsequent protected operations independently recheck membership and fail. Delete the user separately through More → Users if the account itself should no longer exist. Do not edit `auth.users` directly.

```sql
DELETE FROM public.user_roles
WHERE user_id = '<verified-admin-account-uuid>' AND role = 'admin';
```

The internal login does not include self-service registration or password recovery. The owner manages these accounts through Cloud Users. Email/password is enabled, public signup and anonymous accounts disabled, confirmation defaults retained. No social provider, workspace-wide privilege or first-visitor admin grant was added.

## Readiness and future adapters

Readiness reports missing configuration, actual implementation methods, approval, disabled provider and unavailable scheduling/publishing. It does not trust editable capability labels. V0.1 always blocks production, including games with draft rules. A manual check stores real results and a linked audit event; it never modifies public data or calls AI.

To add an adapter in GitHub: implement the small contracts in `src/director/adapters/types.ts`, resolve an existing stable catalog ID, add focused validators/tests, and explicitly wire the implementation into the readiness/server orchestration path. A READY label alone is insufficient. Future executable mechanics are reviewed TypeScript code, never imported scripts. Production readiness and lifecycle restrictions must be deliberately updated together with server and database controls.

Future stages remain NOT_IMPLEMENTED (historical analysis, planning, validation, difficulty, repetition, human review) or DISABLED (generation, publishing). The disabled provider throws before any network access. Future AI calls must use Lovable AI Gateway with its current approved SDK guidance and server-only credentials; choose no model/key until separately authorized. Do not transmit player data to external AI services.

Future weekly workflows should invoke an authenticated, explicitly implemented Director backend entry using Lovable's current managed scheduling guidance. No day/time, task count, difficulty progression, schedule or cron is selected here. Existing Berlin/UTC date logic stays independent.

Future memory extension points: content/version history, fingerprints, structural/semantic repetition, historical planning, difficulty calibration and aggregate gameplay analytics. Add persistent tables only when a real implemented workflow needs them. There is no vector store or player analytics integration.

## GitHub maintenance, disabling and rollback

Add a game through the existing catalog, not a second registry. Evolve strict envelopes with explicit schema versions; do not silently reinterpret old drafts. Changes to rules/policies can be made using the confirmed JSON workflow. Executable adapters, capabilities and orchestration need reviewed source changes and tests. Database, RLS, account settings and generated integration files require Lovable-managed infrastructure. Do not edit migrations, generated routeTree, generated database types, public keys or secrets by hand.

To disable safely, revoke administrator memberships; all public games remain usable. To remove the feature in a reviewed change, remove only the admin routes and Director imports/modules, let routing regenerate, and retire Director schema through Lovable. Preserve public game modules, catalog, worlds, player storage and existing middleware. Do not rewrite published history or delete applied migration records. No public game reads Director state, so an unavailable Director is not a gameplay dependency.

## Verification and known limits

Baseline: 50 existing tests passed. Added 24 unit/mock tests pass. Opt-in `director-database.test.ts` has 11 live assertions, exercised both with a provisioned temporary test administrator and after revocation. It uses TEST_DIRECTOR_BASE_URL, TEST_DIRECTOR_PUBLIC_KEY, TEST_DIRECTOR_TOKEN and TEST_DIRECTOR_ROLE_MODE=admin/nonadmin; keep token values out of Git and command output. Normal suite skips these integration checks without an explicit environment. Mock authorization tests are not RLS proof.

Browser verification: public homepage and all five game URLs load; wrong-world Synonyms URL redirects; anonymous Director visits go to private sign-in; a real nonadmin is denied. A temporary admin exercised the registry, malformed/privileged input rejection, explicit confirmation, persisted drafts, new versions, reload, audited exports, blocked readiness, settings round-trip, activation rejection, mobile layout and sign-out. The test account's admin membership was revoked afterward. Two empty non-executable verification draft versions and six actual audit operations remain intentionally as test evidence; one real readiness run recorded zero AI requests and zero cost. These are not invented production rules or metrics.

Live tests verified anonymous data denial, admin RLS reads, nonadmin empty private reads, blocked direct settings writes, inaccessible trusted mutation RPCs and aggregate authorization. A first pass exposed inherited default database grants; the explicit privilege-boundary migration corrected them, and both live modes subsequently passed. The owner account's login/password lifecycle is not tested because no real owner account was provisioned. Concurrent version allocation is serialized in SQL but not stress-tested.

Final verification: `bun run build` succeeded; the standard suite passed 74 tests (11 opt-in live tests skipped without credentials). The live suite passed all 11 assertions separately in each role mode. Current generated build/typecheck entries are clean. The project-wide lint command reports pre-existing formatting errors, principally the existing art question bank and Synonyms files; unrelated data was not reformatted. Focused Director lint passes. Minor pre-existing strict TypeScript errors were corrected through access/narrowing only. There are no new public routes, links, player metrics, scheduled tasks, AI calls or content publication.
