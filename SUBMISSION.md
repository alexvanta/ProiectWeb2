# SUBMISSION

- **Proiect:** P19 — SuperLiga României (sezon regular): fixtures, clasament, suspendări
- **Student:** Vanță Alexandru-Mihai
- **Live URL:** `[DE COMPLETAT DUPĂ DEPLOY LIVE]`
- **Repo:** `https://github.com/alexvanta/ProiectWeb2.git`
- **Rulare locală:** `docker compose up -d && npx prisma migrate dev && npm run db:seed && npm run dev` (vezi [README.md](README.md))
- **Comanda de teste:** `npm test`
- **Sursă reală:** [INTERVIEW.md](INTERVIEW.md) și [RULES.md](RULES.md) (ROAF FRF 2018 & Regulamentul Disciplinar FRF 2017; date reale sezon 2025/2026 în `prisma/seed-data/superliga-2025-2026.json`)

## Conturi de test (din `prisma/seed.ts`)

| Rol | Email | Parolă | Scop |
|---|---|---|---|
| `ADMIN` | `admin@superliga.ro` | `Admin123!` | Administrare sezoane, echipe, transferuri, terenuri, generator program, conturi (`/admin`) |
| `REFEREE_ORGANIZER` | `arbitru@superliga.ro` | `Arbitru123!` | Introducere/corecție rezultate cu audit, reprogramări, revizuire alerte retroactive (`/arbitru`) |
| `CAPTAIN` (Universitatea Craiova) | `capitan@craiova.ro` | `Capitan123!` | Depunere foaie de meci cu blocare suspendați pe server (`/capitan`), notificări (`/notificari`) |
| `PLAYER` (Universitatea Craiova) | `jucator@craiova.ro` | `Jucator123!` | Vizualizare notificări in-app de reprogramare (`/notificari`) |
| `VISITOR` | *(neautentificat)* | — | Clasament, program + filtre + export iCal, detalii meci, statistici, echipe, jucători |

## Variabile personale P19

- **Ligă reală:** SuperLiga României — sezon regular (16 echipe, 30 etape tur–retur, 240 meciuri/sezon; 3 pt victorie / 1 pt egal / 0 pt înfrângere; 90 min = 2×45 min). Motorul pur `src/domain/` rămâne configurabil și pentru număr impar de echipe cu `bye`.
- **Lanț de departajare (ROAF Art. 27):**
  - *Clasament intermediar (alin. 3):* golaveraj general → goluri marcate general.
  - *Clasament final sezon regular (alin. 5, inclusiv mini-clasament pentru 3+ echipe și circularitate `A > B > C > A` cu reluarea lanțului pe subgrupuri):*
    1. Puncte în meciurile directe (`H2H_POINTS`)
    2. Golaveraj în meciurile directe (`H2H_GD`)
    3. Goluri marcate în meciurile directe (`H2H_GF`)
    4. Goluri marcate în deplasare în meciurile directe (`H2H_AWAY_GF`)
    5. Golaveraj general (`OVERALL_GD`)
    6. Goluri marcate general (`OVERALL_GF`)
- **Regula de suspendări (RD FRF Art. 18, 19, 41, 63 + `D-005`):**
  - Cumul cartonașe galbene: 1 etapă suspendare automată la 4, 7, 9 galbene și apoi la fiecare nou galben începând cu al 10-lea.
  - 2 cartonașe galbene în același meci (roșu indirect): 1 etapă suspendare automată și anularea ambelor galbene din cumul.
  - Galben + roșu direct în același meci: galbenul rămâne în cumul, iar roșul direct aplică 1–24 etape prin decizie comisie (implicit 2 etape).
  - Cartonașele galbene din meciuri întrerupte și rejucate integral sunt anulate (`isAnnulled: true`).
  - Consum exclusiv pe **etapele jucate efectiv** de echipă în ordinea reală de disputare (etapele amânate și etapele `bye` nu consumă suspendarea).
  - Suspendările neexecutate se reportează în sezonul următor (inclusiv după transferul jucătorului la altă echipă).
  - Corecțiile retroactive care fac un jucător ineligibil într-un meci deja jucat generează o **alertă de suspendare retroactivă** pentru `REFEREE_ORGANIZER` și `ADMIN`, fără a modifica automat scorul (fără forfait automat 3–0).
- **Constrângeri terenuri & zile (`src/domain/scheduler.ts`):**
  - 15 stadioane configurate cu disponibilități pe zile/intervale (Vineri/Luni 17:00–22:00, Sâmbătă/Duminică 14:00–22:00).
  - Maxim un meci pe zi calendaristică per echipă, fără coliziuni pe același teren/interval orar.
  - Alternare stadion comun (`sharedGroup: "arena-nationala"` pentru FCSB și Dinamo București — nu joacă ambele acasă în aceeași etapă).
  - Echilibrare acasă/deplasare (15 acasă + 15 deplasare) și păstrarea aceleiași succesiuni de etape în retur (ROAF Art. 10 alin. 3).

---

## Self-check Definition of Done

| Item DoD | Status | Dovadă |
|---|---|---|
| Regulament real documentat & analiză cerințe | `OK` | `RULES.md` (ROAF FRF 2018 & RD FRF 2017), `INTERVIEW.md`, `docs/agents/OPEN-QUESTIONS.md` (`Q-001`–`Q-012` închise) |
| Model de date multi-sezon, transferuri cu istoric, terenuri cu disponibilități | `OK` | `prisma/schema.prisma`, `prisma/seed.ts` (2 sezoane, 16 echipe, 224 jucători, 4 transferuri), `POST /api/admin/transfers`, `POST /api/admin/pitches` |
| Generator program tur–retur (par/impar cu `bye` + constrângeri teren/zi/stadion comun) | `OK` | `src/domain/scheduler.ts`, `POST /api/admin/schedule`, `tests/domain/scheduler.test.ts` (3 teste: 16 echipe 30 etape, 5 echipe cu `bye`, coliziuni & alternare Arena Națională) |
| Clasament pur cu lanț configurabil ROAF Art. 27 + departajare „la trei” (inclusiv circularitate `A>B>C>A`) | `OK` | `src/domain/standings.ts`, `GET /api/seasons/:seasonId/standings`, `tests/domain/standings.test.ts` (9 teste, din care 6 dedicate 3-way: `[3-way #1]`–`[3-way #6]`) |
| Validare clasament pe sezon real complet | `OK` | `tests/domain/real-season-2025-2026.test.ts` (240 meciuri din `prisma/seed-data/superliga-2025-2026.json` → 100% identic cu `prisma/seed-data/official-standings-2025-2026.txt`, inclusiv departajarea la 32 pct #12 vs #13) |
| Suspendări pe etape jucate (nu amânări/`bye`), reportare între sezoane, alerte retroactive fără forfait automat | `OK` | `src/domain/suspensions.ts`, `tests/domain/suspensions.test.ts` (7 teste: praguri 4/7/9/10+, roșu indirect, roșu direct 1–24, consum fără amânări/`bye`, anulare meci întrerupt, reportare după transfer, detecție retroactivă) |
| Respingere pe server a jucătorilor suspendați la foaia de meci | `OK` | `src/server/services/matchSheetService.ts`, `POST /api/fixtures/:id/match-sheet` (HTTP `422`), `tests/server/match-sheet.test.ts` (3 teste: suspendare în sezon, reportare după transfer, foaie validă) |
| Rezultate & corecții auditate (`before`/`after`, motiv obligatoriu) + invalidare cache sezon fără Redis | `OK` | `src/server/services/resultService.ts`, `src/server/cache/seasonCache.ts`, `POST`/`PATCH /api/fixtures/:id/result`, `tests/server/cache-invalidation.test.ts` |
| Autentificare HTTP-only & RBAC pe server (5 roluri) | `OK` | `src/server/auth/session.ts`, `src/server/auth/rbac.ts`, `POST /api/auth/login`, `tests/server/rbac.test.ts` (5 teste: 401, 403, izolare căpitan, semnătură HMAC, `scrypt`) |
| Statistici, pagini echipe/jucători, export iCal (`.ics`) și notificări in-app reprogramare | `OK` | `src/domain/ical.ts`, `tests/domain/ical.test.ts`, `GET /api/ical/:seasonId/:teamId`, `PATCH /api/fixtures/:id/reschedule`, `GET /api/notifications`, `PATCH /api/notifications/:id/read` |
| 10 ecrane UI în română (Light & Dark) + suite E2E Playwright | `OK` | `src/app/` (6 publice + 4 autentificate), `docs/design/registry.yaml`, `tests/e2e/public-flows.spec.ts`, `tests/e2e/role-flows.spec.ts` |
| Documentație API completă + Contract în ledger | `OK` | `API.md` (19 endpoint-uri), `docs/agents/CONTRACTS.md` (`C-001`), `python3 docs/agents/tools/ledger-lint.py` → `✓ ledger ok` |
| CI automat GitHub Actions | `OK` | `.github/workflows/ci.yml` (`npm ci`, `prisma generate`, `ledger-lint`, `typecheck`, `lint`, `test`, `build`) |
| Deploy Live URL | `PARTIAL` | `[DE COMPLETAT DUPĂ DEPLOY LIVE]` — aplicația este verificată local via Docker Compose (`README.md`) |
| Minim 8 decizii `approved` în `docs/agents/DECISIONS.md` | `OK` | 9 decizii `approved` (`D-001`–`D-009`) în `docs/agents/DECISIONS.md`, validate cu `python3 docs/agents/tools/ledger-lint.py` → `✓ ledger ok` |
| Minim 10 intrări în `AI_LOG.md` în formatul cerut | `OK` | 12 intrări cronologice în `AI_LOG.md` în formatul `Unealta / Ce am cerut / Ce am primit / Ce am făcut cu ea`, corelate cu `git log` |
| Istoric Git (>= 25 commit-uri, >= 8 zile distincte) | `PARTIAL` | 25 commit-uri (inclusiv predarea curentă) pe 6 zile distincte (fără fișiere `.env` sau secrete în istoric) |

---

## Ce nu am terminat și de ce

1. **Deploy public (`Live URL`):** marcat `[DE COMPLETAT DUPĂ DEPLOY LIVE]` — aplicația a fost configurată și testată local cu PostgreSQL prin Docker Compose (conform `Q-004`), urmând să fie publicată și completat URL-ul final înainte de predarea definitivă.
2. **Zile distincte în istoricul Git (`PARTIAL` în tabelul DoD):** 6 zile distincte până la acest commit (pragul de 25 commit-uri este atins), urmând să fie completat cu ultimele commit-uri de deploy și verificare live.

---

## Cum verifici twist-ul în 2 minute

Presupunând aplicația pornită local (`docker compose up -d && npx prisma migrate dev && npm run db:seed && npm run dev`, deschisă la `http://localhost:3000`):

1. **Verificare departajare pe clasament (ROAF Art. 27):**
   - Pe pagina principală (`/`), selectează sezonul **Sezon 2025/2026** (finalizat) și verifică pozițiile **#12 Petrolul Ploiești (32 pct)** și **#13 Csíkszereda Miercurea Ciuc (32 pct)**, departajate determinist prin criteriile directe din `src/domain/standings.ts`.
   - Alternativ, rulează `npm test` și verifică cele 6 teste dedicate pe departajarea la 3 echipe (inclusiv circularitate `A > B > C > A`) din `tests/domain/standings.test.ts` și validarea 100% exactă a celor 240 de meciuri reale din `tests/domain/real-season-2025-2026.test.ts`.
2. **Respingere pe server a unui jucător suspendat pe foaia de meci:**
   - Autentifică-te la `/login` ca **Căpitan Universitatea Craiova** (`capitan@craiova.ro` / `Capitan123!`).
   - Deschide `/statistici` (secțiunea *Suspendări active* în Sezonul 2026/2027) — apare **Cristian Marin** (Universitatea Craiova, cartonaș roșu direct în Etapa 11, 2 etape rămase pentru Etapele 12–13).
   - Navighează la `/capitan` pentru meciul Universității Craiova din **Etapa 12** și trimite o foaie de meci incluzându-l pe **Cristian Marin** (sau apelează direct `POST /api/fixtures/:id/match-sheet` cu ID-ul lui): serverul respinge cererea cu **HTTP `422`** și mesajul explicit că jucătorul este suspendat, fără a salva foaia (acoperit automat și de `tests/server/match-sheet.test.ts`).
3. **Verificare consum suspendare pe meciuri jucate & corecție retroactivă:**
   - Autentifică-te ca **Arbitru / Organizator** (`arbitru@superliga.ro` / `Arbitru123!`) și deschide `/arbitru`.
   - Reprogramează/amână un meci din Etapa 12 (`PATCH /api/fixtures/:id/reschedule` cu `status: "POSTPONED"`): se generează notificări in-app pentru jucătorii și căpitanul echipei (`/notificari`), iar suspendarea nu se consumă pe etapa amânată.
   - Aplică o corecție pe un meci deja jucat (`PATCH /api/fixtures/:id/result` cu câmpul `reason` obligatoriu — fără `reason` serverul răspunde `400`): corecția salvează snapshot-ul `before`/`after` în audit, invalidează cache-ul clasamentului și, dacă un jucător devine retroactiv ineligibil într-o etapă ulterioară deja jucată, ridică o **alertă de suspendare retroactivă** în `/arbitru` fără a altera scorul acelei etape (acoperit automat de `tests/domain/suspensions.test.ts` și `tests/server/cache-invalidation.test.ts`).
