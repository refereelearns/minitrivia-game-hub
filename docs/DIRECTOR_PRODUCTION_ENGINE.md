# Director production engine — V0.3 preview

This is a deterministic offline engine and authenticated preview, not production activation. V0.1 and V0.2 locks remain in place. The source of truth for game IDs remains the catalog. No player game imports the engine.

## Owner decisions (2026-12-31)

Provisional existing game rules; autonomous proposals and operations inside approved policy; prepare next week on Saturday 06:00 Europe/Berlin; publish only human-approved immutable plans; aggregate-only analytics; no deployment. GitHub-first; max 10 additional Lovable build credits and 1 runtime credit for supervised tests. Those are authorization ceilings, not spend targets.

## Implemented

- Five adapters: computed Math Decide comparisons (8 parameterized families), existing curated Synonyms, Estimate the Summit, Guess the Language and Art Auction banks.
- Validates math by canonical recomputation, other games by unchanged bank membership and structural checks. Existing bank facts and licenses are NOT newly verified; every such candidate requires human review.
- Exact normalized fingerprints, provisional 30-day lookback, 14-day pattern frequency, daily math family cap and 5/5 answer-side balance, unique estimate categories, no silent relaxation, one reserve per game per week.
- Monday–Sunday deterministic weekly draft, optional difficulty targets (all null by default), heuristic math difficulty only, explicit gaps and BLOCKED status.
- Schedule computation in Berlin including DST; not a cron job.
- SHA-256 approval binding helper, pre-day cutoff, no executable publication API. Reconstructed schedules cannot be approved by this helper.
- Aggregate analytics with minimum group size 20, no individual identifiers; no collection or storage wired.
- Admin-only production preview under existing Director tab with fresh server identity and role verification. No writes or AI calls. Preview history is reconstructed from existing schedules, not evidence that content was actually served. Art Auction never recycles known scheduled works, exposing exhaustion.

## Still needed before V1.0 operation

Lovable-managed additive database schema for immutable plan revisions, actual publication history, source verification, approvals, transactional publish, durable job claims, fallback/reserve rotation, aggregate metrics and audit. Do not edit managed migrations by hand. Add approved rule lifecycle and typed adapters for new factual content; external source validation, licensing and language/semantic review; server-owned production gateway with verified credit pricing, atomic credit reservations, timeout, provider-side limit, one supervised live test. Never activate until those prerequisites are verified. No paid calls made for this preview.

Public games require deliberate version-pinned content delivery and saved-run compatibility changes before publishing. Do not overwrite in-progress runs or silently use unapproved content. Production date boundaries remain Berlin except legacy Art Auction UTC. Actual scheduling must claim one week idempotently and support missed-job recovery. Preview calendar does not create a scheduled job.

## Testing

See src/test/director-production.test.ts. Run bun install --frozen-lockfile, bun run test, bunx tsc --noEmit, bun run build. A full green build and security review are prerequisites for merging. Existing Lovable-generated types and schema are unchanged.
