# Contracts — p19-liga-amatori

<!-- graffino-agentic:begin v1 -->
> Promises across a boundary. **Provided:** this repo owns the contract; the text
> lives here only. **Consumed:** a link to the provider's entry plus the fields this
> repo relies on. **External:** what we rely on from a third-party service.
> Changing a provided contract is a PROPOSAL (AGENTS.md → The gate) and the plan
> lists the consumers' files too. Status: `approved` · `proposed` · `superseded-by`.
<!-- graffino-agentic:end -->

## Index
- C-001 · P19 HTTP API Contract · provided

---

## Provided

### C-001 · P19 HTTP API Contract
- **Status:** approved
- **Date:** 2026-12-01
- **Interface:** Complete HTTP/JSON and iCal API surface (19 Next.js Route Handlers under `src/app/api/`) covering authentication, public competition views, in-app notifications, server-enforced match sheets (`422` on suspended players), audited result entry/corrections with retroactive alerts, fixture rescheduling, and admin management. Full specification: [API.md](../../API.md).
- **Evidence:** `API.md`, `src/app/api/`, `src/server/auth/rbac.ts`, `tests/server/match-sheet.test.ts`, `tests/server/rbac.test.ts`

## Consumed

## External
