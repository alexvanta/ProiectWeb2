# API — p19-liga-amatori (SuperLiga României — sezon regular)

Documentația completă a celor 19 Route Handlers Next.js din `src/app/api/`.

## Convenții generale

- **Format:** JSON (`Content-Type: application/json`), cu excepția exportului iCal (`text/calendar; charset=utf-8`).
- **Autentificare:** cookie HTTP-only semnat (`p19_session`), setat de `POST /api/auth/login` și verificat pe server (`src/server/auth/session.ts`).
- **Autorizare (RBAC pe server):** `VISITOR` (neautentificat / Public), `PLAYER`, `CAPTAIN`, `REFEREE_ORGANIZER`, `ADMIN` (`src/server/auth/rbac.ts`, decizia `D-002`).
- **Format erori standard (`handleApiError`):**
  - `400 Bad Request` — validare Zod eșuată (`{ "error": "Date de intrare invalide.", "issues": [{ "path": "...", "message": "..." }] }`) sau regulă de domeniu (`{ "error": "..." }`).
  - `401 Unauthorized` — sesiune lipsă/invalidă (`{ "error": "Autentificare necesară pentru această acțiune." }`).
  - `403 Forbidden` — rol insuficient sau căpitan pe altă echipă (`{ "error": "Nu ai permisiunea necesară pentru a accesa această resursă." }`).
  - `404 Not Found` — resursă inexistentă (`{ "error": "..." }`).
  - `422 Unprocessable Entity` — conflict de domeniu (ex. jucător suspendat pe foaia de meci, dimensiune nevalidă a lotului): `{ "error": "...", "details": { ... } }`.
  - `500 Internal Server Error` — `{ "error": "Eroare internă de server." }`.

---

## 1. Autentificare & Sesiune

### `POST /api/auth/login`
- **Rol necesar:** `Public`
- **Fișier:** `src/app/api/auth/login/route.ts`
- **Body JSON:**
```json
{
  "email": "capitan@craiova.ro",
  "password": "Capitan123!"
}
```
- **Răspunsuri:**
  - `200 OK` — setează cookie-ul `p19_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`):
    ```json
    {
      "user": {
        "id": "clx...",
        "email": "capitan@craiova.ro",
        "name": "Andrei Popescu (Căpitan)",
        "role": "CAPTAIN",
        "teamId": "clx_team...",
        "playerId": "clx_player..."
      }
    }
    ```
  - `400 Bad Request` — email invalid sau parolă lipsă.
  - `401 Unauthorized` — `{ "error": "Email sau parolă incorectă." }`.

### `POST /api/auth/logout`
- **Rol necesar:** `Public` (invalidare sesiune curentă dacă există)
- **Fișier:** `src/app/api/auth/logout/route.ts`
- **Body:** fără body.
- **Răspunsuri:**
  - `200 OK` — șterge sesiunea din PostgreSQL și expiră cookie-ul `p19_session`:
    ```json
    { "ok": true }
    ```

### `GET /api/auth/me`
- **Rol necesar:** `Public`
- **Fișier:** `src/app/api/auth/me/route.ts`
- **Răspunsuri:**
  - `200 OK` — utilizatorul curent sau `null` cu `role: "VISITOR"`:
    ```json
    {
      "user": null,
      "role": "VISITOR"
    }
    ```

---

## 2. Date Publice Competiție & Export iCal

### `GET /api/seasons`
- **Rol necesar:** `Public`
- **Fișier:** `src/app/api/seasons/route.ts`
- **Răspunsuri:**
  - `200 OK`:
    ```json
    {
      "seasons": [
        {
          "id": "clx_season...",
          "name": "Sezon 2026/2027",
          "slug": "2026-2027",
          "status": "ACTIVE",
          "isActive": true
        }
      ]
    }
    ```

### `GET /api/seasons/:seasonId/standings`
- **Rol necesar:** `Public`
- **Fișier:** `src/app/api/seasons/[seasonId]/standings/route.ts`
- **Parametri query:**
  - `mode` (opțional): `"intermediate"` (ROAF Art. 27 alin. 3 — golaveraj general, apoi goluri marcate) sau `"final"` (ROAF Art. 27 alin. 5 — mini-clasament direct + fallback general). Implicit derivă din statusul sezonului (`COMPLETED` → `final`, altfel `intermediate`).
- **Cache:** per sezon în memorie pe server (`D-004`), invalidat la rezultate/corecții.
- **Răspunsuri:**
  - `200 OK`:
    ```json
    {
      "mode": "final",
      "rows": [
        {
          "rank": 1,
          "teamId": "clx_team...",
          "teamName": "Universitatea Craiova",
          "shortName": "UCV",
          "played": 30,
          "won": 17,
          "drawn": 9,
          "lost": 4,
          "goalsFor": 53,
          "goalsAgainst": 27,
          "goalDifference": 26,
          "points": 60,
          "lastFiveForm": [
            {
              "fixtureId": "clx_fx...",
              "roundNumber": 30,
              "result": "W",
              "opponentId": "clx_opp...",
              "goalsFor": 2,
              "goalsAgainst": 1,
              "isHome": true
            }
          ]
        }
      ],
      "tieBreakGroups": [
        {
          "points": 54,
          "teamIds": ["clx_a", "clx_b", "clx_c"],
          "resolvedBy": "H2H_POINTS"
        }
      ]
    }
    ```
  - `404 Not Found` — sezonul nu există.

### `GET /api/seasons/:seasonId/fixtures`
- **Rol necesar:** `Public`
- **Fișier:** `src/app/api/seasons/[seasonId]/fixtures/route.ts`
- **Parametri query (toți opționali):**
  - `round`: număr etapă (ex. `12`)
  - `teamId`: ID echipă (meciuri acasă sau în deplasare)
  - `pitchId`: ID teren
  - `status`: `SCHEDULED` | `PLAYED` | `POSTPONED` | `INTERRUPTED_REPLAY`
- **Răspunsuri:**
  - `200 OK`:
    ```json
    {
      "fixtures": [
        {
          "id": "clx_fx...",
          "seasonId": "clx_season...",
          "roundNumber": 12,
          "leg": 1,
          "scheduledAt": "2026-10-03T15:00:00.000Z",
          "playedAt": null,
          "status": "SCHEDULED",
          "homeGoals": null,
          "awayGoals": null,
          "homeTeam": { "id": "...", "name": "Universitatea Craiova", "shortName": "UCV", "slug": "universitatea-craiova", "crestColorA": "#1D4ED8", "crestColorB": "#1E3A8A" },
          "awayTeam": { "id": "...", "name": "Rapid București", "shortName": "RAP", "slug": "rapid-bucuresti", "crestColorA": "#881337", "crestColorB": "#4C0519" },
          "pitch": { "id": "...", "name": "Stadion Ion Oblemenco", "city": "Craiova" }
        }
      ]
    }
    ```

### `GET /api/ical/:seasonId/:teamId`
- **Rol necesar:** `Public`
- **Fișier:** `src/app/api/ical/[seasonId]/[teamId]/route.ts`
- **Răspunsuri:**
  - `200 OK` — `Content-Type: text/calendar; charset=utf-8`, `Content-Disposition: attachment; filename="<teamSlug>-<seasonSlug>.ics"`, fișier RFC 5545 (`VCALENDAR` / `VEVENT`) cu toate meciurile echipei din sezon.
  - `404 Not Found` — `{ "error": "Sezonul sau echipa solicitată nu a fost găsită." }`.

---

## 3. Notificări In-App (Reprogramări)

### `GET /api/notifications`
- **Rol necesar:** `PLAYER`, `CAPTAIN`, `REFEREE_ORGANIZER`, `ADMIN`
- **Fișier:** `src/app/api/notifications/route.ts`
- **Răspunsuri:**
  - `200 OK` — ultimele 50 notificări de reprogramare ale utilizatorului autentificat:
    ```json
    {
      "notifications": [
        {
          "id": "clx_notif...",
          "fixtureId": "clx_fx...",
          "userId": "clx_user...",
          "oldScheduledAt": "2026-10-03T15:00:00.000Z",
          "newScheduledAt": "2026-10-03T17:00:00.000Z",
          "oldPitchName": "Stadion Ion Oblemenco",
          "newPitchName": "Stadion Ion Oblemenco",
          "message": "Meciul din Etapa 12 a fost reprogramat cu 2 ore mai târziu din motive de televizare.",
          "readAt": null,
          "createdAt": "2026-11-20T10:00:00.000Z"
        }
      ]
    }
    ```
  - `401 Unauthorized` — utilizator neautentificat.

### `PATCH /api/notifications/:id/read`
- **Rol necesar:** `PLAYER`, `CAPTAIN`, `REFEREE_ORGANIZER`, `ADMIN` (doar proprietarul notificării)
- **Fișier:** `src/app/api/notifications/[id]/read/route.ts`
- **Răspunsuri:**
  - `200 OK` — `{ "notification": { "id": "...", "readAt": "2026-12-01T18:00:00.000Z", ... } }`
  - `401 Unauthorized` — neautentificat.
  - `404 Not Found` — `{ "error": "Notificarea nu a fost găsită." }`.

---

## 4. Foaie de Meci (Blocare Suspendați pe Server)

### `POST /api/fixtures/:id/match-sheet`
- **Rol necesar:** `CAPTAIN` (strict pentru propria echipă) sau `ADMIN`
- **Fișier:** `src/app/api/fixtures/[id]/match-sheet/route.ts`
- **Body JSON:**
```json
{
  "teamId": "clx_team_craiova",
  "entries": [
    { "playerId": "clx_p1", "isStarter": true, "shirtNumber": 1 },
    { "playerId": "clx_p2", "isStarter": true, "shirtNumber": 2 },
    { "playerId": "clx_p3", "isStarter": true, "shirtNumber": 3 },
    { "playerId": "clx_p4", "isStarter": true, "shirtNumber": 4 },
    { "playerId": "clx_p6", "isStarter": true, "shirtNumber": 6 },
    { "playerId": "clx_p7", "isStarter": true, "shirtNumber": 7 },
    { "playerId": "clx_p8", "isStarter": true, "shirtNumber": 8 }
  ]
}
```
- **Reguli validate pe server (`src/server/services/matchSheetService.ts`, `D-005`):**
  1. Echipa participă în meciul `:id`.
  2. Număr de titulari între `minMatchSheetPlayers` (7) și `maxMatchSheetStarters` (11), fără duplicate.
  3. Toți jucătorii sunt legitimați activ la echipa respectivă în sezonul meciului.
  4. **Niciun jucător din `entries` nu are o suspendare activă** (cumul galbene, roșu indirect, roșu direct sau reportare din sezonul anterior) pentru meciul respectiv.
- **Răspunsuri:**
  - `201 Created`:
    ```json
    {
      "matchSheet": { "id": "clx_ms...", "count": 7 }
    }
    ```
  - `400 Bad Request` — validare Zod eșuată, echipa nu participă la meci, jucători duplicați sau nelegitimați, ori număr invalid de titulari (`< 7` sau `> 11`).
  - `401 Unauthorized` — neautentificat.
  - `403 Forbidden` — rol insuficient sau `CAPTAIN` încearcă să depună foaia pentru altă echipă.
  - `404 Not Found` — meci inexistent.
  - `422 Unprocessable Entity` — **jucător suspendat inclus pe foaia de meci** (respingere strictă pe server, salvarea este anulată):
    ```json
    {
      "error": "Foaia de meci a fost respinsă pe server: următorii jucători sunt suspendați pentru această etapă: Cristian Marin.",
      "details": {
        "suspendedPlayers": [
          { "playerId": "clx_p5", "name": "Cristian Marin" }
        ]
      }
    }
    ```

---

## 5. Operațiuni Arbitru / Organizator

### `POST /api/fixtures/:id/result` și `PATCH /api/fixtures/:id/result`
- **Rol necesar:** `REFEREE_ORGANIZER`, `ADMIN`
- **Fișier:** `src/app/api/fixtures/[id]/result/route.ts`
- **Descriere:** Introduce rezultatul inițial al unui meci (`POST`) sau aplică o corecție auditată (`PATCH` / `POST` pe un meci deja `PLAYED`). Corecțiile cer obligatoriu câmpul `reason`, salvează snapshot imutabil `before`/`after`, invalidează cache-ul sezonului (`D-004`) și detectează automat conflictele de suspendare retroactivă fără a modifica scorurile meciurilor ulterioare (`D-005`).
- **Body JSON:**
```json
{
  "homeGoals": 2,
  "awayGoals": 1,
  "reason": "Corecție raport arbitraj aprobată de observator",
  "events": [
    {
      "playerId": "clx_p10",
      "teamId": "clx_team_home",
      "type": "GOAL",
      "minute": 34
    },
    {
      "playerId": "clx_p5",
      "teamId": "clx_team_away",
      "type": "DIRECT_RED",
      "minute": 78,
      "committeeBanRounds": 2
    }
  ]
}
```
  - Valori `events[].type`: `"GOAL"` | `"OWN_GOAL"` | `"YELLOW_CARD"` | `"SECOND_YELLOW_RED"` | `"DIRECT_RED"`.
  - `events[].isAnnulled` (opțional, boolean) — pentru cartonașe galbene anulate la meci întrerupt și rejucat integral (RD Art. 41 alin. 2.2).
  - `events[].committeeBanRounds` (opțional, `1..24`) — numărul de etape stabilit de comisie pentru `DIRECT_RED`.
- **Răspunsuri:**
  - `200 OK`:
    ```json
    {
      "fixtureId": "clx_fx...",
      "seasonId": "clx_season...",
      "isCorrection": true,
      "auditId": "clx_audit...",
      "retroactiveAlerts": [
        {
          "fixtureId": "clx_later_fx...",
          "roundNumber": 12,
          "playerId": "clx_p5",
          "teamId": "clx_team_away",
          "description": "Jucătorul a figurat pe foaia de meci în Etapa 12 deși devine suspendat în urma corecției; scorul nu a fost modificat automat."
        }
      ]
    }
    ```
  - `400 Bad Request` — validare Zod eșuată sau corecție pe meci deja `PLAYED` fără `reason`.
  - `401 Unauthorized` / `403 Forbidden` — neautentificat sau rol neautorizat.
  - `404 Not Found` — meci inexistent.

### `PATCH /api/fixtures/:id/reschedule`
- **Rol necesar:** `REFEREE_ORGANIZER`, `ADMIN`
- **Fișier:** `src/app/api/fixtures/[id]/reschedule/route.ts`
- **Body JSON:**
```json
{
  "scheduledAt": "2026-10-04T18:00:00.000Z",
  "pitchId": "clx_pitch...",
  "status": "POSTPONED",
  "message": "Meci amânat din cauza condițiilor meteo."
}
```
  - `pitchId`, `status` (`SCHEDULED` | `PLAYED` | `POSTPONED` | `INTERRUPTED_REPLAY`) și `message` (max 400 caractere) sunt opționale.
- **Răspunsuri:**
  - `200 OK` — actualizează meciul, creează notificări in-app pentru toți utilizatorii `PLAYER` și `CAPTAIN` ai ambelor echipe și invalidează cache-ul sezonului:
    ```json
    {
      "fixture": { "id": "clx_fx...", "scheduledAt": "2026-10-04T18:00:00.000Z", "status": "POSTPONED" },
      "notifiedCount": 2
    }
    ```
  - `400 Bad Request` / `401 Unauthorized` / `403 Forbidden` / `404 Not Found`.

### `PATCH /api/alerts/:id`
- **Rol necesar:** `REFEREE_ORGANIZER`, `ADMIN`
- **Fișier:** `src/app/api/alerts/[id]/route.ts`
- **Body JSON:**
```json
{
  "status": "REVIEWED",
  "reviewNote": "Sesizare transmisă Comisiei de Disciplină; scorul rămâne neschimbat până la decizie."
}
```
  - `status`: `"REVIEWED"` | `"DISMISSED"`; `reviewNote`: 3–500 caractere.
- **Răspunsuri:**
  - `200 OK` — `{ "alert": { "id": "...", "status": "REVIEWED", "reviewNote": "...", "reviewedById": "...", "reviewedAt": "..." } }`
  - `400 Bad Request` / `401 Unauthorized` / `403 Forbidden`.

---

## 6. Administrare (`ADMIN`)

Toate endpoint-urile `/api/admin/*` necesită rolul `ADMIN` (`401` dacă neautentificat, `403` pentru `PLAYER`, `CAPTAIN`, `REFEREE_ORGANIZER`).

### `POST /api/admin/seasons`
- **Rol necesar:** `ADMIN`
- **Fișier:** `src/app/api/admin/seasons/route.ts`
- **Body JSON:**
```json
{
  "name": "Sezon 2027/2028",
  "slug": "2027-2028",
  "status": "DRAFT",
  "teamIds": ["clx_t1", "clx_t2"],
  "pointsWin": 3,
  "pointsDraw": 1,
  "pointsLoss": 0,
  "yellowCardThresholds": [4, 7, 9],
  "yellowCardRepeatFrom": 10,
  "directRedDefaultRounds": 2
}
```
- **Răspunsuri:** `201 Created` (`{ "season": { ... } }`), `400`, `401`, `403`, `404` (dacă liga principală lipsește).

### `POST /api/admin/teams`
- **Rol necesar:** `ADMIN`
- **Fișier:** `src/app/api/admin/teams/route.ts`
- **Body JSON:**
```json
{
  "name": "FC Exemplu",
  "shortName": "EXE",
  "slug": "fc-exemplu",
  "crestColorA": "#156842",
  "crestColorB": "#0F5132",
  "homePitchId": "clx_pitch...",
  "seasonId": "clx_season..."
}
```
- **Răspunsuri:** `201 Created` (`{ "team": { ... } }`), `400`, `401`, `403`.

### `POST /api/admin/pitches`
- **Rol necesar:** `ADMIN`
- **Fișier:** `src/app/api/admin/pitches/route.ts`
- **Body JSON:**
```json
{
  "name": "Stadion Municipal",
  "city": "Sibiu",
  "address": "Str. Octavian Goga nr. 1",
  "sharedGroup": null,
  "availabilities": [
    { "dayOfWeek": 6, "startTime": "15:00", "endTime": "21:30" },
    { "dayOfWeek": 0, "startTime": "15:00", "endTime": "21:30" }
  ]
}
```
  - `dayOfWeek`: `0` (Duminică) – `6` (Sâmbătă); `startTime` / `endTime`: `HH:MM`.
- **Răspunsuri:** `201 Created` (`{ "pitch": { ... } }`), `400`, `401`, `403`.

### `POST /api/admin/transfers`
- **Rol necesar:** `ADMIN`
- **Fișier:** `src/app/api/admin/transfers/route.ts`
- **Descriere:** Transferă un jucător către altă echipă într-un sezon, marcând `leftAt` pe legitimarea anterioară și păstrând istoricul sezoanelor precedente.
- **Body JSON:**
```json
{
  "playerId": "clx_player...",
  "seasonId": "clx_season...",
  "toTeamId": "clx_team_dest...",
  "shirtNumber": 19,
  "isCaptain": false
}
```
- **Răspunsuri:** `201 Created` (`{ "registration": { ... } }`), `400`, `401`, `403`.

### `POST /api/admin/schedule`
- **Rol necesar:** `ADMIN`
- **Fișier:** `src/app/api/admin/schedule/route.ts`
- **Descriere:** Rulează generatorul pur tur-retur (`src/domain/scheduler.ts`) respectând disponibilitățile terenurilor, fără meciuri duble în aceeași zi și cu echilibrare acasă/deplasare. Cu `confirm: false` returnează preview fără a scrie în DB; cu `confirm: true` persistă meciurile în PostgreSQL și invalidează cache-ul sezonului.
- **Body JSON:**
```json
{
  "seasonId": "clx_season...",
  "startDate": "2027-07-17",
  "daysBetweenRounds": 7,
  "confirm": false
}
```
- **Răspunsuri:** `200 OK` (obiectul de preview / confirmare cu etapele și meciurile generate), `400`, `401`, `403`, `404`.

### `POST /api/admin/users`
- **Rol necesar:** `ADMIN`
- **Fișier:** `src/app/api/admin/users/route.ts`
- **Body JSON:**
```json
{
  "email": "nou@superliga.ro",
  "password": "ParolaSigura123!",
  "name": "Utilizator Nou",
  "role": "REFEREE_ORGANIZER",
  "teamId": null,
  "playerId": null
}
```
- **Răspunsuri:** `201 Created` (`{ "user": { "id": "...", "email": "...", "name": "...", "role": "...", "teamId": null, "playerId": null } }`), `400`, `401`, `403`.
