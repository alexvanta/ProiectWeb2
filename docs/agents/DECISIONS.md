# Decisions — p19-liga-amatori

<!-- graffino-agentic:begin v1 -->
> Constraints the code must obey. Status: `approved` (obey) · `proposed` (do not
> build on it) · `superseded-by <ID>` (kept to explain old code).
> Adding or changing an entry needs the user's OK (AGENTS.md → The gate).
<!-- graffino-agentic:end -->

## Index
- D-001 · Tech stack and single-league monolith
- D-002 · Auth, HTTP-only sessions, and server-side RBAC
- D-003 · Round-robin only and pure, data-driven domain engine
- D-004 · Per-season server cache without Redis and in-app notifications only
- D-005 · Audited corrections, server-enforced match sheets, and non-destructive retroactive suspension alerts
- D-006 · Pure domain engine decoupled from Prisma and PostgreSQL
- D-007 · Explicit per-season cache invalidation on competition mutations
- D-008 · Active 2026/2027 seed with 11 played rounds and in-season-only active suspensions
- D-009 · CSS/Tailwind-only UI micro-interactions without framer-motion

---

## D-001 · Tech stack and single-league monolith
- **Status:** approved
- **Date:** 2026-11-19
- **Rule:** Build P19 as a single-league (multi-season) Next.js (App Router) + TypeScript (strict) + Tailwind CSS + Prisma + PostgreSQL monolith, tested with Vitest (domain/server) and Playwright (E2E and light/dark screenshots). Keep UI copy in Romanian and code, tests, and `docs/agents/` in English.
- **Why:** Confirmed during the scope interview (Q-001, Q-002, Q-006) for single-language full-stack ergonomics, relational modeling, and automated visual verification.
- **Rejected:** Separate SPA + Express/Fastify backend; multi-tenant leagues; native mobile apps.
- **Evidence:** `README.md`, `AGENTS.md`, `docs/agents/OPEN-QUESTIONS.md` (Q-001, Q-002, Q-006)
- **Source:** user · confidence high

## D-002 · Auth, HTTP-only sessions, and server-side RBAC
- **Status:** approved
- **Date:** 2026-11-19
- **Rule:** Authenticate users with email + password and signed HTTP-only session cookies, with accounts created by Admin plus demo accounts in seed (no third-party OAuth, no public self-signup). Enforce RBAC on the server for exactly 5 roles: `visitor` (unauthenticated), `player`, `captain`, `referee_organizer` (single combined role), and `admin`.
- **Why:** Keeps local execution and testing deterministic without external auth dependencies and matches the confirmed role boundaries (Q-001, Q-003).
- **Rejected:** Third-party OAuth (Google/Facebook), public player self-registration, separate `referee` and `organizer` roles.
- **Evidence:** `README.md`, `docs/agents/ARCHITECTURE.md`, `docs/agents/OPEN-QUESTIONS.md` (Q-001, Q-003)
- **Source:** user · confidence high

## D-003 · Round-robin only and pure, data-driven domain engine
- **Status:** approved
- **Date:** 2026-11-19
- **Rule:** Support only classic home-and-away round-robin leagues (even and odd team counts with `bye`; groups and knockout stages are out of scope). Implement schedule generation, standings (with a configurable ordered tie-breaker chain supporting 3+ team head-to-head mini-tables and circularity), and suspension calculations as pure, unit-tested TypeScript modules in `src/domain/`, reading league-specific parameters from season configuration rather than hard-coding unconfirmed real-league rules.
- **Why:** Scope was narrowed to classic round-robin, and real-league rules remain open (Q-007–Q-012) until the organizer interview and `RULES.md` are completed.
- **Rejected:** Groups + knockout/play-off formats; hard-coding guessed real-league thresholds or tie-breaker order.
- **Evidence:** `README.md`, `docs/agents/ARCHITECTURE.md`, `docs/agents/OPEN-QUESTIONS.md` (Q-003, Q-007–Q-012)
- **Source:** user · confidence high

## D-004 · Per-season server cache without Redis and in-app notifications only
- **Status:** approved
- **Date:** 2026-11-19
- **Rule:** Cache computed standings and results per season on the server without Redis, invalidating deterministically on every result entry or correction. Deliver fixture reschedule notifications exclusively as in-app PostgreSQL records (no external SMTP, SMS, WhatsApp, or push providers).
- **Why:** Keeps local setup self-contained and makes cache invalidation and notification behavior deterministically testable (Q-003).
- **Rejected:** External Redis cache; SMTP/SMS/WhatsApp/push notification providers.
- **Evidence:** `README.md`, `docs/agents/ARCHITECTURE.md`, `docs/agents/OPEN-QUESTIONS.md` (Q-003)
- **Source:** user · confidence high

## D-005 · Audited corrections, server-enforced match sheets, and non-destructive retroactive suspension alerts
- **Status:** approved
- **Date:** 2026-11-19
- **Rule:** Every result or match-event correction requires a reason and records an immutable audit snapshot (`before`/`after`, actor, timestamp). Match-sheet submission unconditionally rejects suspended players on the server (covered by automated tests). Suspensions count down on the team's next played rounds (postponed rounds do not consume a ban). When a correction retroactively makes a player ineligible for an already-played later fixture, raise an alert for `referee_organizer` and `admin` without automatically forfeiting or altering that fixture's score.
- **Why:** Enforces P19's core integrity and "twist" requirements while keeping disciplinary score decisions under human authority.
- **Rejected:** Silent result edits; UI-only suspension checks; calendar-based suspension countdowns; automatic 3–0 forfeit on retroactive conflicts.
- **Evidence:** `README.md`, `docs/agents/ARCHITECTURE.md`
- **Source:** user · confidence high

## D-006 · Pure domain engine decoupled from Prisma and PostgreSQL
- **Status:** approved
- **Date:** 2026-11-20
- **Rule:** Keep all core competition algorithms in `src/domain/` (`scheduler.ts`, `standings.ts`, `suspensions.ts`, `ical.ts`) as pure, side-effect-free TypeScript functions with zero imports from `@prisma/client`, Next.js server modules, or wall-clock state (`Date.now()`). Server services (`src/server/services/`) load relational rows, map them into plain domain DTOs, invoke `src/domain/`, and persist the resulting state.
- **Why:** Guarantees deterministic, sub-second unit testing of ROAF Art. 27 three-way tie-breakers (including circular `A > B > C > A` mini-tables), real-season 2025/2026 standings validation, and RD FRF suspension countdowns without requiring a live PostgreSQL instance during `npm test` or CI.
- **Rejected:** Embedding tie-breaker SQL queries or Prisma transactions directly inside standings/suspension calculators; coupling domain tests to a running database.
- **Evidence:** `src/domain/scheduler.ts`, `src/domain/standings.ts`, `src/domain/suspensions.ts`, `src/domain/ical.ts`, `tests/domain/`, commit `a4d6aec`
- **Source:** user · confidence high

## D-007 · Explicit per-season cache invalidation on competition mutations
- **Status:** approved
- **Date:** 2026-11-20
- **Rule:** Serve computed standings and filtered fixture lists through the per-season in-memory cache (`src/server/cache/seasonCache.ts`) keyed by `seasonId`, and explicitly call `seasonCache.invalidateSeason(seasonId)` on every result entry, audited result correction, fixture reschedule, team registration, or schedule commit instead of recomputing standings from scratch on every read request.
- **Why:** Eliminates repeated full-season fixture aggregation and tie-breaker mini-table computation across public requests while keeping standings strictly consistent after any mutation, with deterministic cache hit/invalidation assertions in server tests.
- **Rejected:** Uncached recomputation of all 240 fixtures on every page/API request; TTL-only expiration that could serve stale standings after a referee correction.
- **Evidence:** `src/server/cache/seasonCache.ts`, `src/server/services/standingsService.ts`, `src/server/services/resultService.ts`, `src/server/services/rescheduleService.ts`, `tests/server/cache-invalidation.test.ts`, commit `9e0bfd3`
- **Source:** user · confidence high

## D-008 · Active 2026/2027 seed with 11 played rounds and in-season-only active suspensions
- **Status:** approved
- **Date:** 2026-11-26
- **Rule:** Populate the active 2026/2027 season in `prisma/seed.ts` with 11 played rounds (Rounds 1–11 with deterministic scores, `GOAL` events, and disciplinary cards) so Round 12 is the current upcoming round, and generate all 3 active Round 12 suspensions strictly from Round 11 of Season 2026/2027 (no carried-over 2025/2026 bans in the Round 12 seed). Preserve the full cross-season carry-over suspension engine and automated tests in `src/domain/suspensions.ts`, `tests/domain/suspensions.test.ts`, and `tests/server/match-sheet.test.ts`.
- **Why:** Ensures every team in the active season displays a full 5-match `FORMA` strip, populated top-scorer/card leaderboards, and realistic Round 12 suspensions where no seeded player ever plays or scores while suspended, without losing verified cross-season carry-over capability.
- **Rejected:** Leaving the active season with only 1–2 played rounds (empty form/scorers) or seeding carried-over 2025/2026 suspensions that would conflict with players appearing in Rounds 1–11.
- **Evidence:** `prisma/seed.ts`, `src/domain/suspensions.ts`, `tests/domain/suspensions.test.ts`, `tests/server/match-sheet.test.ts`, commits `c56115e`, `913b69b`
- **Source:** user · confidence high

## D-009 · CSS/Tailwind-only UI micro-interactions without framer-motion
- **Status:** approved
- **Date:** 2026-11-27
- **Rule:** Implement all UI micro-interactions (club crest and form-badge hover transitions, active indicator pulse, and fixed-width tab switchers using a CSS `inline-grid` sizer to prevent layout shift) strictly with native CSS and Tailwind CSS utilities. Do not add `framer-motion` or client-side JS animation libraries.
- **Why:** Keeps client JS bundles small, avoids hydration/layout-shift issues on dense tabular views (standings and switcher tabs), and maintains full predictability across Light and Dark modes.
- **Rejected:** Adding `framer-motion` (evaluated and discarded after testing on a separate UI-animation branch due to unnecessary dependency weight and complexity).
- **Evidence:** `package.json`, `src/components/`, `src/app/globals.css`, commit `b89ea6b`
- **Source:** user · confidence high
