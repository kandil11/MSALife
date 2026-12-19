# CS425 Individual Documentation — Student 4: Campus Lost & Found (MSA Life)

**Author:** Abdelrahman · **Vertical:** Lost & Found · **Ports:** 3401–3403 · **Real-time method:** HTTP Short Polling

---

## 1. Overview of Microservices

The Lost & Found vertical helps MSA students get lost belongings back. It is split into three independently deployable NestJS microservices behind the shared API Gateway (`:3000`), authenticated by the shared Auth Service (`:3001`).

| # | Service | Directory | Port | MongoDB Atlas DB | Gateway prefix | Responsibility |
|---|---------|-----------|------|------------------|----------------|----------------|
| 1 | Lost Reports | `services/lost-reports-service` | `3401` | `lost_reports_db` | `/api/lost-reports` | Students post "I lost …" notices (itemName, category, lastSeenLocation, lostDate, description, reporterId, status `open`/`resolved`) |
| 2 | Found Items | `services/found-items-service` | `3402` | `found_items_db` | `/api/found-items` | Items handed in to a security desk (itemName, category, foundLocation, foundDate, dropoffDesk, finderId, status `unclaimed`/`claimed`). Posts high-value items to Student 7's Announcements |
| 3 | Item Claims | `services/item-claims-service` | `3403` | `item_claims_db` | `/api/item-claims` | Ownership claims (foundItemId, itemName snapshot, claimantId, verificationProof, status `pending`/`approved`/`rejected`) + **real-time claim alerts via HTTP Short Polling** |

### Decoupling Rules
- **One cluster, three logical databases, zero cross-database queries.** Each service's `AppModule` connects with its own `dbName`; no service imports another service's schema.
- **Snapshots instead of joins.** An `ItemClaim` stores `itemName`, `itemCategory`, `foundLocation`, `dropoffDesk` and `finderId` copied at claim time, so listing claims or generating alerts never touches `found_items_db`.
- **HTTP only between services.** When a claim is created, `item-claims-service` *may* read the found item through the gateway (`GET /api/found-items/:id`, 3 s timeout) to verify and snapshot it; if that call fails it falls back to the snapshot sent by the form (`snapshotSource: 'client'`). When a claim is approved, it calls `PATCH /api/found-items/:id/status` through the gateway, forwarding the reviewer's JWT, and records the outcome in `foundItemSync` (`synced` / `fallback`).
- **User data from the JWT.** `reporterName`, `finderName`, `claimantName` are taken from the token payload (`sub`, `name`, `role`) — no calls to `auth_db`.

---

## 2. Architecture Diagram

```mermaid
flowchart LR
    FE["Next.js Frontend (:3010)\n/lost-and-found (ISR)\n/lost-and-found/reports (SSR)\n/lost-and-found/policy (SSG)\n/lost-and-found/claims (CSR)"]
    GW["Shared API Gateway (:3000)\nHTTP Proxy"]
    AUTH["Shared Auth Service (:3001)\nJWT · Student / Vendor/Club Admin / Admin"]

    LR["Lost Reports Service (:3401)"]
    LRDB[("MongoDB Atlas\nlost_reports_db\n· lost_reports")]

    FI["Found Items Service (:3402)"]
    FIDB[("MongoDB Atlas\nfound_items_db\n· found_items")]

    IC["Item Claims Service (:3403)\nHTTP Short Polling /alerts"]
    ICDB[("MongoDB Atlas\nitem_claims_db\n· item_claims (+ item snapshots)")]

    ANN["Student 7: Announcements Service (:3703)\nCampus Community"]

    FE -->|REST + GET /alerts every 4 s| GW
    GW -->|/api/auth| AUTH
    GW -->|/api/lost-reports| LR
    GW -->|/api/found-items| FI
    GW -->|/api/item-claims| IC
    GW -->|/api/announcements| ANN

    LR --> LRDB
    FI --> FIDB
    IC --> ICDB

    FI -->|POST /api/announcements\n(high-value item, 3 s timeout)| GW
    IC -->|GET /api/found-items/:id (verify + snapshot)\nPATCH /api/found-items/:id/status (on approve)| GW
```

---

## 3. API Endpoints Table

All responses are wrapped by the `TransformResponseInterceptor`:
`{ "success": true, "service": "<name>", "timestamp": "<ISO>", "data": ... }`

Guards: 🔓 public · 🔑 `JwtAuthGuard` (any signed-in user) · 🛡️ `JwtAuthGuard + RolesGuard` with `@Roles(...)`.

### A. Lost Reports Service (`/api/lost-reports` → `:3401/lost-reports`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/lost-reports/health` | 🔓 | Health check (`service`, `db`) |
| GET | `/lost-reports/categories` | 🔓 | Allowed item categories |
| GET | `/lost-reports/stats` | 🛡️ Admin, Vendor/Club Admin | Open/resolved counts + open by category |
| GET | `/lost-reports/mine` | 🔑 | Reports filed by the caller |
| GET | `/lost-reports?status=&category=&search=` | 🔓 | List reports (open first, newest first) |
| GET | `/lost-reports/:id` | 🔓 | One report (`ParseObjectIdPipe`) |
| POST | `/lost-reports` | 🔑 | Create report (`CreateLostReportDto`) |
| PATCH | `/lost-reports/:id` | 🔑 owner or staff | Update (`UpdateLostReportDto`) |
| PATCH | `/lost-reports/:id/resolve` | 🔑 owner or staff | Mark as found |
| DELETE | `/lost-reports/:id` | 🔑 owner or staff | Delete |

### B. Found Items Service (`/api/found-items` → `:3402/found-items`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/found-items/health` | 🔓 | Health check |
| GET | `/found-items/meta` | 🔓 | Categories + drop-off desks |
| GET | `/found-items?status=&category=&search=` | 🔓 | List found items (unclaimed first) |
| GET | `/found-items/:id` | 🔓 | One item |
| POST | `/found-items` | 🔑 | Log an item handed to a desk (`CreateFoundItemDto`). High-value → announcement |
| PATCH | `/found-items/:id` | 🛡️ Admin, Vendor/Club Admin | Edit (`UpdateFoundItemDto`) |
| PATCH | `/found-items/:id/status` | 🛡️ Admin, Vendor/Club Admin | `{ status: 'claimed'\|'unclaimed', claimId? }` (called by item-claims-service on approval) |
| DELETE | `/found-items/:id` | 🛡️ Admin | Delete |

### C. Item Claims Service (`/api/item-claims` → `:3403/item-claims`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/item-claims/health` | 🔓 | Health check |
| GET | `/item-claims/alerts?since=<ISO>` | 🔑 | **Short-polling feed** of new/updated claims since `since` (see §5) |
| GET | `/item-claims/mine` | 🔑 | Caller's own claims |
| GET | `/item-claims?status=&foundItemId=` | 🛡️ Admin, Vendor/Club Admin | All claims (review queue) |
| GET | `/item-claims/:id` | 🔑 owner or staff | One claim |
| POST | `/item-claims` | 🔑 | Submit a claim (`CreateItemClaimDto`) |
| PATCH | `/item-claims/:id` | 🔑 owner, pending only | Update `verificationProof` (`UpdateItemClaimDto`) |
| PATCH | `/item-claims/:id/review` | 🛡️ **Admin, Vendor/Club Admin** | Approve / reject (`ReviewItemClaimDto`). Approval marks the found item `claimed` and auto-rejects other pending claims on it |
| DELETE | `/item-claims/:id` | 🔑 owner (pending) or Admin | Withdraw claim |

Business rules enforced in `ItemClaimsService.create`: item must exist (404), must not already be returned (400), finder cannot claim their own item (400), one open claim per student per item (409 — also enforced by a partial unique index).

---

## 4. Database Schemas (MongoDB Atlas)

### `lost_reports_db.lost_reports` — `LostReport`
| Field | Type | Notes |
|---|---|---|
| `itemName` | String, required | trimmed, 2–80 chars (DTO) |
| `category` | enum | `Electronics, Phones, ID & Cards, Wallets & Bags, Keys, Books & Stationery, Clothing, Accessories, Other` |
| `lastSeenLocation` | String, required | |
| `lostDate` | Date, required | |
| `description` | String | optional, ≤ 600 |
| `contactHint` | String | optional |
| `reporterId` | String, required, indexed | JWT `sub` |
| `reporterName` | String | JWT `name` snapshot |
| `status` | enum `open`/`resolved`, indexed | default `open` |
| `resolvedAt` | Date | |
| `createdAt`/`updatedAt` | Date | `timestamps: true` |

Index: `{ status: 1, lostDate: -1 }`.

### `found_items_db.found_items` — `FoundItem`
| Field | Type | Notes |
|---|---|---|
| `itemName` | String, required | |
| `category` | enum (same list) | |
| `foundLocation` | String, required | |
| `foundDate` | Date, required | |
| `dropoffDesk` | enum | `Main Security Desk · Gate 1`, `Library Help Desk`, `Student Affairs · Building G`, `Building D Reception` |
| `description` | String | optional (kept generic so only the owner can prove ownership) |
| `finderId` / `finderName` | String | from JWT |
| `status` | enum `unclaimed`/`claimed`, indexed | |
| `claimedAt`, `claimId` | Date, String | `claimId` is a plain reference to `item_claims_db` (never joined) |
| `isHighValue` | Boolean | computed from category + keywords |
| `announcementSync` | Object | `{ status: synced\|fallback\|skipped\|pending, announcementId?, reason?, syncedAt? }` |

Index: `{ status: 1, foundDate: -1 }`.

### `item_claims_db.item_claims` — `ItemClaim`
| Field | Type | Notes |
|---|---|---|
| `foundItemId` | String, required, indexed | reference only |
| `itemName`, `itemCategory`, `foundLocation`, `dropoffDesk`, `finderId` | String | **snapshots** of the found item |
| `snapshotSource` | enum `verified`/`client` | whether the snapshot came from found-items-service or the form fallback |
| `claimantId`, `claimantName`, `claimantEmail` | String | from JWT |
| `verificationProof` | String, required | 15–800 chars |
| `status` | enum `pending`/`approved`/`rejected`, indexed | |
| `lastEvent` | enum `submitted`/`updated`/`approved`/`rejected` | drives alert wording |
| `reviewNote`, `reviewedById`, `reviewedByName`, `reviewedAt` | | staff decision |
| `foundItemSync` | Object | `{ status: synced\|fallback\|not-needed, reason?, syncedAt? }` |
| `createdAt`/`updatedAt` | Date | `updatedAt` is the short-polling cursor |

Indexes: `{ updatedAt: 1 }` (polling), unique partial `{ foundItemId: 1, claimantId: 1 }` where `status: 'pending'`.

---

## 5. Real-Time Feature: HTTP Short Polling (Live Claim Alerts)

**Why short polling:** claim decisions are low-frequency (minutes), so a lightweight stateless `GET` every 4 s is simple, works through every proxy and serverless host (no held connections, unlike SSE/long polling used by teammates), and survives restarts with no server state.

**Flow**

```mermaid
sequenceDiagram
    participant B as Browser (/lost-and-found/claims)
    participant G as API Gateway
    participant C as item-claims-service
    participant DB as item_claims_db

    B->>G: GET /api/item-claims/alerts (no since)
    G->>C: GET /item-claims/alerts
    C->>DB: find(scope).sort(updatedAt -1).limit(5)
    C-->>B: { nextSince, pollIntervalMs: 4000, alerts: [latest 5] }
    loop every 4 seconds (paused while tab hidden)
        B->>G: GET /api/item-claims/alerts?since=<nextSince>
        G->>C: proxy
        C->>DB: find({ ...scope, updatedAt: { $gt: since } }).sort(updatedAt 1).limit(50)
        C-->>B: { nextSince, alerts: [...] } (returns immediately, often empty)
        B->>B: de-dupe by alert.key, show toast + refresh "My claims"
    end
```

- **Scope:** staff (`Admin`, `Vendor/Club Admin`) receive every claim event (new claims to review). Students receive events on **their own claims** and on **items they turned in** (`finderId`).
- **Cursor safety:** the server returns `nextSince = queryStart − 2 s`. The 2 s overlap guarantees that a write committed during the query is picked up next time; duplicates are removed on the client using `key = "<claimId>:<updatedAt>"`.
- **Alert shape:** `{ key, claimId, foundItemId, itemName, type: claim_submitted|claim_updated|claim_approved|claim_rejected, status, claimantName, isMine, message, at }` — `message` is pre-written in plain student language.
- **Client:** `frontend/src/components/lost-and-found/ClaimsCenter.tsx` — recursive `setTimeout` (not `setInterval`, so slow responses never overlap), pauses when `document.visibilityState === 'hidden'`, shows a green "Updates automatically" dot when the last poll succeeded.

**Test steps**
1. Open `/lost-and-found/claims` in window A signed in as a **Student**, and in window B signed in as **Vendor/Club Admin**.
2. In A, pick an item and send a claim → within ≤ 4 s window B shows the claim in *Notifications* and in *Claims waiting for review*.
3. In B, click **Approve** → within ≤ 4 s window A shows a toast "Good news! Your claim … was approved", and the claim badge turns green.
4. Raw check: `curl "localhost:3000/api/item-claims/alerts?since=2026-01-01T00:00:00Z" -H "Authorization: Bearer $STU"`.
5. DevTools → Network: one `alerts?since=…` request every ~4 s, each returning immediately.

---

## 6. Next.js Pages & Rendering Methods (CSR, SSR, SSG, ISR)

| Route | Method | How | File | Why |
|---|---|---|---|---|
| `/lost-and-found/policy` | **SSG** | `export const dynamic = 'force-static'` | `frontend/src/app/lost-and-found/policy/page.tsx` | Desk locations, hours and claim steps never change between requests |
| `/lost-and-found` | **ISR** | `export const revalidate = 60` + `fetch(..., { next: { revalidate: 60 } })` | `frontend/src/app/lost-and-found/page.tsx` | Found-items board is read-heavy; regenerated at most once a minute |
| `/lost-and-found/reports` | **SSR** | `export const dynamic = 'force-dynamic'` + `cache: 'no-store'` | `frontend/src/app/lost-and-found/reports/page.tsx` | Missing-item board must always be current |
| `/lost-and-found/claims` | **CSR** | `'use client'` page, data fetched in the browser with the user's JWT | `frontend/src/app/lost-and-found/claims/page.tsx` + `components/lost-and-found/ClaimsCenter.tsx` | Per-user data + live alerts |

`next build` output confirms it: `/lost-and-found` → `○ … Revalidate 1m`, `/lost-and-found/reports` → `ƒ`, `/lost-and-found/policy` → `○`, `/lost-and-found/claims` → `○` (client-rendered shell).

**Student-friendly UI rule:** the pages show no technical labels (no rendering-method badges, ports, service or database names). If the gateway is unreachable, ISR/SSR pages fall back to sample items with the neutral message "Showing recent examples while the list refreshes". Lost & Found was added to the sidebar and its home-page card switched to *Available*.

---

## 7. NestJS Building Blocks Map

| Block | lost-reports-service | found-items-service | item-claims-service |
|---|---|---|---|
| Module | `src/app.module.ts`, `src/lost-reports/lost-reports.module.ts` | `src/app.module.ts`, `src/found-items/found-items.module.ts` | `src/app.module.ts`, `src/item-claims/item-claims.module.ts` |
| Controller | `lost-reports.controller.ts` | `found-items.controller.ts` | `item-claims.controller.ts` |
| Service | `lost-reports.service.ts` | `found-items.service.ts`, `announcements-integration.service.ts` | `item-claims.service.ts`, `found-items-client.service.ts` |
| DTOs (class-validator + class-transformer) | `dto/create-lost-report.dto.ts`, `dto/update-lost-report.dto.ts` | `dto/create-found-item.dto.ts`, `dto/update-found-item.dto.ts` (+ `UpdateFoundItemStatusDto`) | `dto/create-item-claim.dto.ts`, `dto/update-item-claim.dto.ts` (+ `ReviewItemClaimDto`, `AlertsQueryDto`) |
| Schema | `schemas/lost-report.schema.ts` | `schemas/found-item.schema.ts` | `schemas/item-claim.schema.ts` |
| Pipes | global `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })` in `main.ts`/`vercel.ts` + `common/pipes/parse-object-id.pipe.ts` on every `:id` | same | same |
| Interceptor | `common/interceptors/transform-response.interceptor.ts` → `{ success, service, timestamp, data }` | same | same |
| Guards | `common/guards/jwt-auth.guard.ts`, `common/guards/roles.guard.ts`, `common/decorators/roles.decorator.ts` (`@Roles` on `GET /stats`) | same (`@Roles` on edit/status/delete) | same (`@Roles('Admin','Vendor/Club Admin')` on **approve/reject** and the review queue) |

`@Transform` (class-transformer) trims all free-text fields before validation.

---

## 8. Integration with Teammate's Service

**Student 7 — Campus Community → Announcements (`/api/announcements`).**

`found-items-service/src/found-items/announcements-integration.service.ts`:
- After a found item is saved, `isHighValue()` checks the category (`Electronics`, `Phones`, `ID & Cards`, `Wallets & Bags`) or keywords (laptop, phone, student ID, wallet, passport, AirPods…).
- High-value items trigger `POST ${API_GATEWAY_URL}${ANNOUNCEMENTS_ENDPOINT}` with the caller's JWT forwarded:
  ```json
  {
    "title": "[Lost & Found] Electronics item turned in",
    "body": "A grey laptop was found near Library · 2nd floor on 18/12/2026. If it is yours, visit Library Help Desk with proof of ownership or submit a claim on MSA Life.",
    "sourceService": "found-items-service",
    "referenceFoundItemId": "<id>",
    "priority": "high"
  }
  ```
- **3-second timeout** via `AbortController`. Any non-2xx, network error or timeout returns `{ status: 'fallback', reason }` — the item is **always saved**; the outcome is stored on the item in `announcementSync`. Non-high-value items record `{ status: 'skipped' }`.
- The announcement is deliberately generic (no serial numbers / contents) so the real owner can still prove ownership.

**Test:** log a "Laptop" item with Student 7's service down → response `announcementSync.status = "fallback"` within ~3 s; with it up → `"synced"` and an `announcementId`.

---

## 9. Deployment & Environment Variables

Topology (same as the rest of MSA Life):
- **Frontend:** Vercel → `https://msa-life.vercel.app`
- **Services:** each service folder has `vercel.json` + `api/index.js` → `dist/vercel.js` (serverless Nest handler), so each can be deployed as its own Vercel project (Root Directory = the service folder):
  - Lost Reports: `https://<lost-reports-project>.vercel.app` *(replace after deploy)*
  - Found Items: `https://<found-items-project>.vercel.app` *(replace after deploy)*
  - Item Claims: `https://<item-claims-project>.vercel.app` *(replace after deploy)*
- **Gateway:** set `LOST_REPORTS_SERVICE_URL`, `FOUND_ITEMS_SERVICE_URL`, `ITEM_CLAIMS_SERVICE_URL` on the gateway deployment to the URLs above.
- **Database:** MongoDB Atlas, same cluster, logical DBs `lost_reports_db`, `found_items_db`, `item_claims_db`. Allow Vercel's egress in Atlas Network Access (`0.0.0.0/0` for the course project).
- **Short polling on serverless:** every poll is a short request, so it fits well inside Vercel function limits.

**Environment variable names (no secrets — see each `.env.example`):**
- `lost-reports-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`
- `found-items-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `API_GATEWAY_URL`, `ANNOUNCEMENTS_ENDPOINT`
- `item-claims-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `API_GATEWAY_URL`, `FOUND_ITEMS_ENDPOINT`
- `api-gateway` (already wired): `LOST_REPORTS_SERVICE_URL`, `FOUND_ITEMS_SERVICE_URL`, `ITEM_CLAIMS_SERVICE_URL`, `CORS_ORIGIN`
- `frontend`: `NEXT_PUBLIC_API_GATEWAY_URL`, `API_GATEWAY_URL`

> `JWT_SECRET` must match the Auth Service in every service.

---

## 10. How to Run & Test Locally

1. Copy `.env.example` → `.env` at the repo root (shared `MONGO_URI`, `JWT_SECRET`) — or per service in `services/lost-reports-service`, `services/found-items-service`, `services/item-claims-service`. No Docker needed.
2. Start each process in its own terminal:
   ```bash
   cd services/api-gateway          && npm install && npm run start:dev   # :3000
   cd services/auth-service         && npm install && npm run start:dev   # :3001
   cd services/lost-reports-service && npm install && npm run start:dev   # :3401
   cd services/found-items-service  && npm install && npm run start:dev   # :3402
   cd services/item-claims-service  && npm install && npm run start:dev   # :3403
   cd frontend                      && npm install && npm run dev         # :3010
   ```
3. Health checks:
   ```bash
   curl http://localhost:3000/api/lost-reports/health
   curl http://localhost:3000/api/found-items/health
   curl http://localhost:3000/api/item-claims/health
   ```
4. End-to-end smoke test (replace tokens/ids):
   ```bash
   # Register a student, a finder and a staff reviewer → copy each accessToken
   curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" \
     -d '{"name":"Owner","email":"owner@msa.edu.eg","password":"secret1","studentId":"22100011","role":"Student"}'
   curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" \
     -d '{"name":"Finder","email":"finder@msa.edu.eg","password":"secret1","studentId":"22100012","role":"Student"}'
   curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" \
     -d '{"name":"Security","email":"security@msa.edu.eg","password":"secret1","studentId":"22100013","role":"Vendor/Club Admin"}'

   # Owner posts a missing-item notice
   curl -X POST localhost:3000/api/lost-reports -H "Authorization: Bearer $OWNER" -H "Content-Type: application/json" \
     -d '{"itemName":"Grey laptop","category":"Electronics","lastSeenLocation":"Library 2nd floor","lostDate":"2026-12-18T12:00:00Z"}'

   # Finder logs the found item (high-value → announcement attempt, see announcementSync)
   curl -X POST localhost:3000/api/found-items -H "Authorization: Bearer $FINDER" -H "Content-Type: application/json" \
     -d '{"itemName":"Grey laptop in a sleeve","category":"Electronics","foundLocation":"Library 2nd floor","foundDate":"2026-12-18T13:00:00Z","dropoffDesk":"Library Help Desk"}'

   # Validation pipe → 400 (unknown field + bad ObjectId)
   curl -X POST localhost:3000/api/found-items -H "Authorization: Bearer $FINDER" -H "Content-Type: application/json" -d '{"hack":true}'
   curl localhost:3000/api/found-items/not-an-id

   # Owner claims it
   curl -X POST localhost:3000/api/item-claims -H "Authorization: Bearer $OWNER" -H "Content-Type: application/json" \
     -d "{\"foundItemId\":\"$ITEM\",\"itemName\":\"Grey laptop\",\"verificationProof\":\"Lock screen is a photo of my cat, sticker of MSA robotics on the lid\"}"

   # Student tries to approve → 403 (RolesGuard)
   curl -X PATCH localhost:3000/api/item-claims/$CLAIM/review -H "Authorization: Bearer $OWNER" -H "Content-Type: application/json" -d '{"status":"approved"}'

   # Staff approves → claim approved + found item becomes "claimed"
   curl -X PATCH localhost:3000/api/item-claims/$CLAIM/review -H "Authorization: Bearer $SEC" -H "Content-Type: application/json" \
     -d '{"status":"approved","reviewNote":"Matches the lock screen"}'
   curl localhost:3000/api/found-items/$ITEM

   # Short-polling feed
   curl "localhost:3000/api/item-claims/alerts?since=2026-01-01T00:00:00Z" -H "Authorization: Bearer $OWNER"
   ```
5. Open `http://localhost:3010` and capture screenshots of:
   - `/lost-and-found/policy` (SSG desks & claim steps)
   - `/lost-and-found` (ISR found items with category tags)
   - `/lost-and-found/reports` (SSR missing-items board; post a notice, mark as found)
   - `/lost-and-found/claims` (CSR claim form + live notifications, two windows: student + staff)
