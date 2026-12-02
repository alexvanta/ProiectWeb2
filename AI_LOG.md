# AI_LOG — p19-liga-amatori

Jurnalul interacțiunilor reale cu asistenții AI pe parcursul dezvoltării proiectului **P19 — SuperLiga României (sezon regular)**, corelat cu istoricul Git.

---

## 1. 2026-11-19 — Specificație P19, decizii inițiale `D-001`–`D-005` și ledger (`eb6268f`)
- **Unealta:** Agent AI în IDE (Antigravity / Claude)
- **Ce am cerut:** Structurarea specificației P19 (stack, 5 roluri RBAC, format tur–retur, cache per sezon fără Redis, cele 10 ecrane și lista de Out of scope), inițializarea documentelor de proiect (`README.md`, `AGENTS.md`, `CONTEXT.md`, `ARCHITECTURE.md`) și definirea deciziilor `D-001`–`D-005` plus întrebările deschise `Q-001`–`Q-012`.
- **Ce am primit:** Set complet de fișiere în `docs/agents/` și root, cu deciziile `D-001`–`D-005`, vocabular controlat în `CONTEXT.md` și registrul inițial `docs/design/registry.yaml`.
- **Ce am făcut cu ea:** Am verificat manual fiecare constrângere (am păstrat regulile ligii reale în `OPEN-QUESTIONS.md` fără valori inventate), am rulat `python3 docs/agents/tools/ledger-lint.py --fix` și am dat commit după ce a trecut cu `✓ ledger ok`.

## 2. 2026-11-20 — Sistem de design Light/Dark și mock-uri HTML publice (`ed1435a`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Definirea sistemului de design în `docs/design/DESIGN.md` (token-uri Light/Dark cu contrast WCAG AA, badge-uri `W`/`D`/`L`, cartonașe, suspendări, alerte retroactive) și generarea mock-urilor HTML statice pentru ecranele publice.
- **Ce am primit:** `DESIGN.md` complet și 4 mock-uri HTML (`DS-p19-home-standings`, `DS-p19-fixtures`, `DS-p19-match-detail`, `DS-p19-team-profile`).
- **Ce am făcut cu ea:** Am inspectat mock-urile în browser pe Light și Dark, am ajustat ierarhia vizuală și densitatea tabelelor pentru lizibilitate pe desktop/mobil și am închis `Q-005`.

## 3. 2026-11-20 — Regulament oficial ROAF/RD FRF și analiza cerințelor (`9fd33a1`, `db9348f`, `f220fb9`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Transpunerea articolelor oficiale din ROAF FRF 2018 (Art. 10, Art. 27 alin. 3 și 5) și Regulamentul Disciplinar FRF 2017 (Art. 18, 19, 41, 63) în `RULES.md`, redactarea `INTERVIEW.md` și închiderea `Q-004` și `Q-007`–`Q-012`.
- **Ce am primit:** Documentația structurată `RULES.md` și `INTERVIEW.md` cu lanțul exact de departajare, pragurile de cartonașe galbene (4/7/9/10+), regula de roșu indirect/direct și constrângerile de programare.
- **Ce am făcut cu ea:** Am confruntat fiecare articol citat cu regulamentul FRF aprobat pentru proiect, am corectat formulările ambigue despre anularea galbenelor la roșu indirect vs. roșu direct și am validat ledger-ul cu `ledger-lint.py`.

## 4. 2026-11-20 — Inițializare Next.js 15, Prisma, PostgreSQL, Vitest și Playwright (`88053d1`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Configurarea proiectului Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4, `docker-compose.yml` pentru PostgreSQL 16, `.env.example`, schema completă `prisma/schema.prisma`, Vitest și Playwright.
- **Ce am primit:** Scheletul complet al aplicației și schema Prisma cu modelele `League`, `Season`, `Team`, `Player`, `PlayerSeasonRegistration`, `Pitch`, `Fixture`, `MatchSheet`, `MatchEvent`, `ResultCorrectionAudit`, `Suspension`, `RetroactiveSuspensionAlert` și `RescheduleNotification`.
- **Ce am făcut cu ea:** Am verificat relațiile și constrângerile unice din `schema.prisma`, am pornit containerul PostgreSQL cu `docker compose up -d`, am aplicat migrarea inițială și am verificat `npm run typecheck`.

## 5. 2026-11-20 — Motor pur de domeniu `src/domain/` și 20 teste unitare (`a4d6aec`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Implementarea modulelor pure fără dependență de DB (`scheduler.ts`, `standings.ts`, `suspensions.ts`, `ical.ts`) și acoperirea cu teste Vitest pentru număr par/impar (`bye`), departajare la 3 echipe cu circularitate `A > B > C > A`, consum suspendări pe etape jucate, reportare între sezoane și alerte retroactive.
- **Ce am primit:** Cele 4 module în `src/domain/` și 4 fișiere de teste în `tests/domain/` (20 teste unitare).
- **Ce am făcut cu ea:** Am revizuit cazurile-limită din `standings.test.ts` (în special reluarea lanțului pe subgrupul de 2 echipe după spargerea parțială a unui grup de 3 și `H2H_AWAY_GF`), am rulat `npm test` și am confirmat că toate cele 20 de teste trec determinist fără DB.

## 6. 2026-11-20 — Extragere sezon real 2025/2026, validare clasament oficial și `prisma/seed.ts` (`e80e1c3`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Extragerea celor 240 de meciuri reale ale sezonului regular 2025/2026 din SuperLiga României în `prisma/seed-data/superliga-2025-2026.json`, scrierea testului de comparare exactă față de `official-standings-2025-2026.txt` și construirea `prisma/seed.ts` multi-sezon (2025/2026 real + 2026/2027 generat cu transferuri și conturi demo).
- **Ce am primit:** Scriptul de seed complet și testul `tests/domain/real-season-2025-2026.test.ts`.
- **Ce am făcut cu ea:** Am verificat normalizarea numelor de echipe (diacritice + semnul minus Unicode `−` din fișierul oficial), am șters fișierul brut `ROU.csv`, am confirmat egalitatea 100% pe toate cele 16 poziții (inclusiv departajarea la 32 pct #12 vs #13) și am rulat `npm run db:seed` local.

## 7. 2026-11-20 — Autentificare HTTP-only, RBAC pe server, cache sezon, audit corecții și 9 teste server (`9e0bfd3`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Implementarea autentificării `scrypt` + cookie HTTP-only semnat HMAC, RBAC pe server pentru 5 roluri (`D-002`), cache per sezon fără Redis (`D-004`), blocare suspendați pe server la foaia de meci (`422`), audit `before`/`after` + alerte retroactive (`D-005`), notificări in-app, export iCal și 19 Route Handlers în `src/app/api/`.
- **Ce am primit:** Serviciile din `src/server/`, rutele API și 3 suite de teste server (`rbac.test.ts`, `match-sheet.test.ts`, `cache-invalidation.test.ts`).
- **Ce am făcut cu ea:** Am verificat că `matchSheetService` oprește salvarea înainte de scrierea în DB când există un jucător suspendat (atât din sezonul curent, cât și reportat după transfer), că `resultService` respinge corecțiile fără `reason` și invalidează `seasonCache`, apoi am verificat toate cele 30 de teste cu `npm test`.

## 8. 2026-11-20 — Implementare 10 ecrane UI Light/Dark și suite Playwright E2E (`9692abe`, `b67e88d`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Implementarea tuturor celor 10 ecrane UI în română conectate la Prisma/API (fără date hardcodate), suport Light/Dark și scrierea testelor E2E Playwright (`public-flows.spec.ts`, `role-flows.spec.ts`).
- **Ce am primit:** Ecranele publice și autentificate în `src/app/` și `src/components/`, plus suitele Playwright și actualizarea `docs/design/registry.yaml`.
- **Ce am făcut cu ea:** Am testat manual fluxurile de Căpitan, Arbitru și Admin în browser, am verificat că `npm run typecheck`, `npm run lint` și `npm run build` trec fără erori și am completat validarea în `INTERVIEW.md`.

## 9. 2026-11-25 — Aliniere UI la mock-uri, steme oficiale, logo SuperLiga și badge-uri departajare (`efd52c5`, `e3a2ac5`, `04c2210`, `4e7d229`, `346acf9`, `58a4f23`, `227f39b`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Alinierea interfeței live la mock-urile aprobate: mutarea comutatorului Light/Dark în dreapta-sus, înlocuirea inițialelor cu steme oficiale de club, adăugarea fundalului subtil de teren, rafinarea badge-urilor/tooltip-urilor de departajare și înlocuirea badge-ului „P19” din header cu logo-ul SVG al SuperLigii.
- **Ce am primit:** Componentele actualizate de header, clasament și teme, inițial cu un chenar vizibil în jurul logo-ului SuperLigii și etichete ROAF redundante în subtitlul clasamentului.
- **Ce am făcut cu ea:** Am cerut și verificat iterativ eliminarea chenarului de pe logo-ul SuperLigii astfel încât să arate curat atât pe Light cât și pe Dark, am scos textul redundant `ROAF FRF` din antet și am verificat vizual contrastul pe ambele teme.

## 10. 2026-11-25 — Extindere sezon activ 2026/2027 la 11 etape jucate cu evenimente `GOAL` (`0e87208`, `c56115e`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Popularea sezonului activ 2026/2027 cu 11 etape jucate complet și evenimente `GOAL` deterministe pentru marcatori, astfel încât fiecare echipă să aibă banda completă de 5 meciuri la `FORMA` și clasamentul marcatorilor să fie realist.
- **Ce am primit:** Actualizarea `prisma/seed.ts` cu scoruri deterministe și evenimente `GOAL` pentru Etapele 1–11 (Etapa 12 devenind etapa curentă programată).
- **Ce am făcut cu ea:** Am rulat `npm run db:seed` local, am verificat în `/statistici` și pe `/` că marcatorii și forma ultimelor 5 meciuri corespund scorurilor din baza de date și am verificat că testele existente rămân verzi.

## 11. 2026-11-26 — Scroll/highlight pe departajare și cartonașe/suspendări active 2026/2027 (`5d93083`, `913b69b`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Adăugarea navigării cu scroll și highlight spre rândul echipei din clasament la click din lista de departajări, precum și popularea cartonașelor galbene/roșii și a suspendărilor active strict din sezonul 2026/2027 (Etapa 11 → suspendat Etapa 12), eliminând suspendările reportate din 2025/2026 din seed.
- **Ce am primit:** Interacțiunea de scroll+highlight în tabelul de clasament și regulile deterministe de cartonașe/suspendări în `prisma/seed.ts` (3 jucători suspendați activi: `DIRECT_RED`, `YELLOW_ACCUMULATION` la 4 galbene și `INDIRECT_RED`).
- **Ce am făcut cu ea:** Am rulat `npm run db:seed` pentru a reîncărca baza de date cu cartonașele noi, am verificat că niciun jucător suspendat nu apare marcând în etapele 1–11 și am confirmat prin `npm test` că logica de reportare între sezoane rămâne intactă și testată în `tests/domain/suspensions.test.ts` și `tests/server/match-sheet.test.ts`.

## 12. 2026-11-27 — Micro-interacțiuni CSS/Tailwind și respingerea `framer-motion` (`b89ea6b`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Testarea animațiilor de tranziție (inițial evaluate cu `framer-motion` pe un branch separat `feat/ui-animations`), rafinarea efectelor de hover pe steme/formă, puls discret pe indicatorii activi și rezolvarea deplasării chenarului la schimbarea tab-urilor `CLASAMENT | FORMA | MARCATORI`.
- **Ce am primit:** După testarea variantei cu `framer-motion`, aceasta a adăugat complexitate inutilă și greutate pe bundle; în plus, prima variantă de tab-uri suferea de layout shift orizontal la schimbarea stării active (`font-bold`).
- **Ce am făcut cu ea:** Am renunțat la `framer-motion` (păstrând proiectul exclusiv pe CSS/Tailwind, formalizat ulterior ca `D-009`), am aplicat tehnica `inline-grid` sizer pentru lățime fixă pe tab-urile `CLASAMENT | FORMA | MARCATORI`, am verificat vizual pe Light/Dark și am trecut `npm run typecheck`, `npm run lint` și `npm run build`.

## 13. 2026-12-03 — Ajustări finale UI mobil, performanță Vercel/Neon, simplificare header departajare și audit final (`089c811`, `8e1cfce`, `61cf480`, `27548f3`, `94aef11`)
- **Unealta:** Agent AI în IDE
- **Ce am cerut:** Eliminarea completă a scroll-ului orizontal la nivel de pagină pe mobil (`360px–430px`), păstrarea tuturor coloanelor tabelelor vizibile cu scroll orizontal localizat fără coloane `sticky`, optimizarea vitezei pe Vercel + Neon (`loading.tsx`, `Promise.all`, `select` minimal, `unstable_cache` cu tag-uri per sezon și `revalidateTag`), simplificarea header-ului cardului „Departajare activă” și auditul final al documentației de predare (`SUBMISSION.md`, `AI_LOG.md`, ledger).
- **Ce am primit:** Layout responsive fără overflow la nivel de pagină, tabele compacte cu scroll localizat pe `.table-wrap` (fără coloane ascunse și fără celule `sticky` după iterația de rafinare), 10 fișiere `loading.tsx` + `PageSkeleton.tsx`, cache persistent integrat în `src/server/cache/seasonCache.ts`, header simplificat în `StandingsPanel.tsx` și actualizarea `SUBMISSION.md` cu statisticile reale de Git (33 commit-uri pe 8 zile distincte).
- **Ce am făcut cu ea:** Am ajustat iterativ comportamentul tabelelor pe mobil (renunțând atât la ascunderea coloanelor, cât și la coloanele `sticky` pentru ca întreaga linie să gliseze curat), am verificat `python3 docs/agents/tools/ledger-lint.py`, `npm run lint`, `npm run typecheck`, `npm test` (30/30) și `npm run build`, și am făcut commit + push pe `main`.
