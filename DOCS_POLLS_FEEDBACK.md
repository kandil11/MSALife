# CS425 Individual Documentation — Student 6: Campus Polls & Feedback (MSA Life)

**Course:** CS425 — Service-Oriented Computing
**Project:** MSA Life (Campus Life Hub)
**Student:** Yassmin — Student 6
**Module:** Campus Polls & Feedback (`Polls`, `Votes`, `Suggestions`)
**Real-Time Method:** HTTP Long Polling *(confirm with TA — see §5 for how to switch)*
**Teammate Integration:** Student 2 — Clubs & Events (`Events` Service)

---

## 1. Overview of Microservices

Student 6 owns three independent NestJS microservices. All three share one MongoDB Atlas cluster but each uses its **own logical database**, with **zero cross-database queries**.

| Microservice | Port | MongoDB Atlas DB | Gateway Prefix | Purpose |
|---|---|---|---|---|
| **Polls Service** (`services/polls-service`) | `3601` | `polls_db` | `/api/polls` | Campus polls CRUD: question, category, options, deadline (`closesAt`), status (`open`/`closed`), author. Optionally links a poll to a Clubs & Events event. Pushes poll snapshots to the Votes Service. |
| **Votes Service** (`services/votes-service`) | `3602` | `polls_votes_db` | `/api/votes` | Casts ballots, prevents duplicate voting with a compound unique index, aggregates per-option tallies and percentages, and serves **live results via HTTP Long Polling**. |
| **Suggestions Service** (`services/suggestions-service`) | `3603` | `polls_suggestions_db` | `/api/suggestions` | Campus Suggestion Box: submit ideas (optionally anonymous), one upvote per student, moderation workflow `submitted → under-review → implemented` with an admin response. |

### Decoupling Rules

- **One vote per student per poll** is enforced by MongoDB itself: `VoteSchema.index({ pollId: 1, userId: 1 }, { unique: true })` in `polls_votes_db`. A duplicate insert raises `E11000`, which the service maps to `409 Conflict`.
- **Option snapshots:** `votes-service` never reads `polls_db`. It keeps its own `poll_snapshots` collection (question, options with `optionId` + `label`, `closesAt`, `status`, `version`) in `polls_votes_db`:
  1. `polls-service` pushes a snapshot to `PUT /votes/snapshots/:pollId` on every create / update / close / delete.
  2. As a safety net, the browser sends the poll snapshot it already has along with the vote. It is only used if no snapshot exists yet (`$setOnInsert`), so it can never overwrite one pushed by `polls-service`.
  3. Each `Vote` also stores `optionLabel` — the label as it was when the student voted.

---

## 2. Architecture Diagram

```mermaid
flowchart LR
    FE["Next.js Frontend (:3010)\n/polls · /polls/[id]\n/polls/suggestions · /polls/guidelines"]
    GW["Shared API Gateway (:3000)\nHTTP Proxy"]
    AUTH["Shared Auth Service (:3001)\nJWT · Student / Vendor/Club Admin / Admin"]

    POLLS["Polls Service (:3601)"]
    POLLSDB[("MongoDB Atlas\npolls_db\n· polls")]

    VOTES["Votes Service (:3602)\nHTTP Long Polling"]
    VOTESDB[("MongoDB Atlas\npolls_votes_db\n· votes (unique pollId+userId)\n· poll_snapshots")]

    SUGG["Suggestions Service (:3603)"]
    SUGGDB[("MongoDB Atlas\npolls_suggestions_db\n· suggestions")]

    EVENTS["Student 2: Events Service (:3202)\nClubs & Events"]

    FE -->|REST + long-poll GET| GW
    GW -->|/api/auth| AUTH
    GW -->|/api/polls| POLLS
    GW -->|/api/votes| VOTES
    GW -->|/api/suggestions| SUGG

    POLLS --> POLLSDB
    VOTES --> VOTESDB
    SUGG --> SUGGDB

    POLLS -->|PUT /votes/snapshots/:pollId\n(option snapshot push)| VOTES
    POLLS -->|GET /api/events, /api/events/:id\nvia API_GATEWAY_URL| GW
    GW -->|/api/events| EVENTS
```

---

## 3. API Endpoints Table

All endpoints are reached through the API Gateway (`http://localhost:3000/api/...`). The gateway rewrites `/api/polls/x` → `:3601/polls/x`, etc. Every JSON response is wrapped by the `TransformResponseInterceptor`:

```json
{ "success": true, "service": "<service-name>", "timestamp": "<ISO date>", "data": { } }
```

### A. Polls Service (`/api/polls` → `:3601/polls`)

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/polls/health` | Public | Health check |
| `GET` | `/api/polls?status=&category=&eventId=` | Public | List polls (expired polls are auto-closed on read) |
| `GET` | `/api/polls/event-options` | Public | **Integration:** upcoming events from Clubs & Events to link a feedback poll to |
| `GET` | `/api/polls/:id` | Public | Get one poll |
| `POST` | `/api/polls` | `Admin`, `Vendor/Club Admin` | Create a poll (optionally with `eventId`) |
| `PATCH` | `/api/polls/:id` | `Admin`, `Vendor/Club Admin` | Update question / description / category / `closesAt` / status (options are locked) |
| `PATCH` | `/api/polls/:id/close` | `Admin`, `Vendor/Club Admin` | Close a poll early |
| `DELETE` | `/api/polls/:id` | `Admin` | Delete a poll (votes-service is told to stop accepting ballots) |

**Example request (`POST /api/polls`):**
```json
{
  "question": "How was the Distributed Systems Demo Day?",
  "description": "Help the organisers improve the next showcase.",
  "category": "Events",
  "options": ["Loved it", "It was good", "It was okay", "Needs improvement"],
  "closesAt": "2026-12-29T21:00:00.000Z",
  "eventId": "675000000000000000000201"
}
```

**Example response (`201 Created`):**
```json
{
  "success": true,
  "service": "polls-service",
  "timestamp": "2026-12-20T10:00:00.000Z",
  "data": {
    "_id": "6765a1f0c2b1e4a9d0f00001",
    "question": "How was the Distributed Systems Demo Day?",
    "category": "Events",
    "options": [
      { "optionId": "6765a1f0c2b1e4a9d0f0000a", "label": "Loved it" },
      { "optionId": "6765a1f0c2b1e4a9d0f0000b", "label": "It was good" }
    ],
    "closesAt": "2026-12-29T21:00:00.000Z",
    "status": "open",
    "createdByName": "Salma Hassan",
    "linkedEvent": {
      "eventId": "675000000000000000000201",
      "status": "linked",
      "title": "Distributed Systems & Microservices Demo Day",
      "clubName": "MSA Robotics & AI Society",
      "startTime": "2026-12-22T12:00:00.000Z",
      "syncedAt": "2026-12-20T10:00:00.000Z"
    }
  }
}
```

### B. Votes Service (`/api/votes` → `:3602/votes`)

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/votes/health` | Public | Health check |
| `POST` | `/api/votes` | Authenticated (any role) | Cast a vote `{ pollId, optionId, pollSnapshot? }` → `409` if already voted, `400` if closed / invalid option |
| `GET` | `/api/votes/me/:pollId` | Authenticated | The option the current student picked (or `null`) |
| `GET` | `/api/votes/results/:pollId` | Public | Current tallies & percentages (one-off) |
| `GET` | `/api/votes/poll/:pollId?version=<n>` | Public | **Real-time long poll** — held open until results move past version `n` or the timeout passes |
| `DELETE` | `/api/votes/reset/:pollId` | `Admin` | Moderation: wipe all ballots for a poll |
| `PUT` | `/api/votes/snapshots/:pollId` | Internal (optional `x-internal-key`) | Called by polls-service to push the poll snapshot |

**Example response (`GET /api/votes/poll/:pollId?version=11`):**
```json
{
  "success": true,
  "service": "votes-service",
  "timestamp": "2026-12-20T10:05:12.000Z",
  "data": {
    "pollId": "6765a1f0c2b1e4a9d0f00001",
    "question": "How was the Distributed Systems Demo Day?",
    "status": "open",
    "closesAt": "2026-12-29T21:00:00.000Z",
    "totalVotes": 12,
    "version": 12,
    "changed": true,
    "options": [
      { "optionId": "6765a1f0c2b1e4a9d0f0000a", "label": "Loved it", "votes": 7, "percentage": 58.3 },
      { "optionId": "6765a1f0c2b1e4a9d0f0000b", "label": "It was good", "votes": 5, "percentage": 41.7 }
    ]
  }
}
```

### C. Suggestions Service (`/api/suggestions` → `:3603/suggestions`)

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/suggestions/health` | Public | Health check |
| `GET` | `/api/suggestions?status=&department=&sort=top\|new&search=` | Public | List suggestions |
| `GET` | `/api/suggestions/me/upvotes` | Authenticated | IDs the current student upvoted |
| `GET` | `/api/suggestions/:id` | Public | Get one suggestion |
| `POST` | `/api/suggestions` | Authenticated | Submit `{ title, body, department, isAnonymous? }` |
| `PATCH` | `/api/suggestions/:id` | Author only | Edit while still `submitted` |
| `PATCH` | `/api/suggestions/:id/status` | `Admin`, `Vendor/Club Admin` | Moderate `{ status, adminResponse? }` |
| `POST` | `/api/suggestions/:id/upvote` | Authenticated | Upvote once (atomic, idempotent) |
| `DELETE` | `/api/suggestions/:id/upvote` | Authenticated | Remove your upvote |
| `DELETE` | `/api/suggestions/:id` | Author or `Admin` | Delete |

---

## 4. Database Schemas (MongoDB Atlas)

1. **`polls_db.polls`** (`services/polls-service/src/polls/schemas/poll.schema.ts`)
   - `question` (String), `description` (String), `category` (Enum: `Student Union | Academics | Campus Facilities | Events | Food & Dining | Clubs & Activities | General`), `options` (`[{ optionId: String, label: String }]`, 2–8), `closesAt` (Date), `status` (Enum: `open | closed`, indexed), `createdByUserId` (String), `createdByName` (String), `linkedEvent` (Object | null: `{ eventId, status: linked|fallback, title, clubName, startTime, location, reason, syncedAt }`), `createdAt`, `updatedAt`.
   - Index: `{ status: 1, closesAt: -1 }`.
2. **`polls_votes_db.votes`** (`services/votes-service/src/votes/schemas/vote.schema.ts`)
   - `pollId` (String, indexed), `userId` (String, indexed), `optionId` (String), `optionLabel` (String snapshot), `createdAt`, `updatedAt`.
   - **Unique compound index:** `{ pollId: 1, userId: 1 }` → one vote per student per poll.
3. **`polls_votes_db.poll_snapshots`** (`services/votes-service/src/votes/schemas/poll-snapshot.schema.ts`)
   - `pollId` (String, unique), `question` (String), `options` (`[{ optionId, label }]`), `closesAt` (Date), `status` (Enum), `version` (Number — bumped on every vote/snapshot change; drives long polling).
4. **`polls_suggestions_db.suggestions`** (`services/suggestions-service/src/suggestions/schemas/suggestion.schema.ts`)
   - `title` (String), `body` (String), `department` (Enum: `Academics | Campus Facilities | Food Court | Transportation | IT & Wi-Fi | Library | Student Life | Other`), `upvotes` (Number), `upvoterIds` (String[], `select: false` — never sent to clients), `status` (Enum: `submitted | under-review | implemented`), `authorUserId` (String), `authorName` (String), `isAnonymous` (Boolean), `adminResponse` (String), `createdAt`, `updatedAt`.
   - Index: `{ upvotes: -1, createdAt: -1 }`.

---

## 5. Real-Time Feature: HTTP Long Polling (Live Poll Results Counter)

- **Method chosen:** **HTTP Long Polling.** Student 2 (Clubs & Events) already uses SSE, so long polling keeps the team's five lab methods spread across students. *If the TA assigns a different method, only `VotesController.longPoll` / `VotesService.waitForResults` and the loop in `frontend/src/app/polls/[id]/page.tsx` need to change. The `resultsBus` event emitter can feed SSE or WebSockets just as easily.*
- **Why it fits:** Results only change when someone votes. With long polling the browser gets an answer **the instant a vote lands**, and nothing is sent while the poll is quiet. It is plain HTTP: no special gateway config, and it works through any proxy or serverless host.
- **Server (`services/votes-service/src/votes/votes.service.ts → waitForResults`)**
  1. The client calls `GET /votes/poll/:pollId?version=<n>` with the last version it saw (`-1` the first time).
  2. The service **subscribes to the in-process `resultsBus` first**, then reads the current results. This means no vote can be missed between the read and the subscribe.
  3. If `current.version > n`, it responds straight away (`changed: true`).
  4. Otherwise the request is **parked** until `castVote` (or a snapshot change / reset) emits `poll:<id>` with a newer version. If nothing happens, the request times out after `LONG_POLL_TIMEOUT_MS` (default 25 s, capped at 55 s) and returns `changed: false`.
  5. If the browser disconnects (`req.on('close')`), the listener and timer are cleaned up, so nothing leaks.
- **Client (`frontend/src/app/polls/[id]/page.tsx`)**: a `while` loop sends the long poll, applies the results (bars animate using a CSS `width` transition), and immediately reconnects with the new `version`. Network errors back off exponentially, from 1 s up to 15 s. An `AbortController` stops the loop when the student leaves the page.
- **Scaling note:** `resultsBus` lives in memory, which is fine for one instance per service (the course deployment). If you run several replicas, replace it with MongoDB change streams or Redis pub/sub.

**How to test**
1. Open `http://localhost:3010/polls/<pollId>` in **two browser windows** signed in as two different students (or use one window plus curl).
2. In a terminal, park a long poll:
   `curl "http://localhost:3000/api/votes/poll/<pollId>?version=0"` — it hangs.
3. Vote in window 1. Window 2's bars animate to the new percentages straight away, and the curl call returns with `"changed": true` and a higher `version`.
4. Vote again from the same account → the UI says "You have already voted in this poll" (`409`).
5. Wait 25 s without voting → the curl returns `"changed": false` (timeout path).

---

## 6. Next.js Pages & Rendering Methods (CSR, SSR, SSG, ISR)

The UI is written for students: no technical labels appear on these pages.

| Route | File | Rendering | Reason |
|---|---|---|---|
| `/polls/guidelines` | `frontend/src/app/polls/guidelines/page.tsx` | **SSG** (`export const dynamic = 'force-static'`) | Student Union voting & feedback rules rarely change, so they are pre-rendered once at build time. |
| `/polls` | `frontend/src/app/polls/page.tsx` | **ISR** (`export const revalidate = 60`) | The poll list changes a few times a day. Cached HTML is regenerated at most every 60 s. Live numbers live on the detail page. |
| `/polls/suggestions` | `frontend/src/app/polls/suggestions/page.tsx` | **SSR** (`export const dynamic = 'force-dynamic'`) | The Suggestion Box must show the latest ideas and upvote counts on every visit. Interactivity is handled by `SuggestionBoxClient`. |
| `/polls/[id]` | `frontend/src/app/polls/[id]/page.tsx` | **CSR** (`'use client'`) | 1-click voting, the student's own vote, and the long-poll loop all run in the browser. |

Supporting client components: `frontend/src/components/polls/CreatePollClient.tsx` (organiser-only "New poll" dialog with an event picker) and `frontend/src/components/polls/SuggestionBoxClient.tsx` (filters, upvotes, share-an-idea form, moderator status control). Nav links were added in `DashboardShell.tsx`. If services are offline, pages fall back to sample data from `frontend/src/lib/api.ts`.

---

## 7. NestJS Building Blocks Map

| Building Block | Polls Service | Votes Service | Suggestions Service |
|---|---|---|---|
| **Module** | `src/polls/polls.module.ts` | `src/votes/votes.module.ts` | `src/suggestions/suggestions.module.ts` |
| **Controller** | `src/polls/polls.controller.ts` | `src/votes/votes.controller.ts` | `src/suggestions/suggestions.controller.ts` |
| **Service** | `src/polls/polls.service.ts` (+ `events-integration.service.ts`, `votes-sync.service.ts`) | `src/votes/votes.service.ts` | `src/suggestions/suggestions.service.ts` |
| **DTOs** | `dto/create-poll.dto.ts`, `dto/update-poll.dto.ts` | `dto/cast-vote.dto.ts`, `dto/poll-snapshot.dto.ts` (nested validation) | `dto/create-suggestion.dto.ts`, `dto/update-suggestion.dto.ts` (+ `UpdateSuggestionStatusDto`) |
| **Pipes** | Global `ValidationPipe` (`src/main.ts`) + `src/common/pipes/parse-object-id.pipe.ts` | same | same |
| **Interceptor** | `src/common/interceptors/transform-response.interceptor.ts` | same | same |
| **Guards** | `JwtAuthGuard` + `RolesGuard` + `@Roles('Admin', 'Vendor/Club Admin')` on create/update/close; `@Roles('Admin')` on delete | `JwtAuthGuard` on vote / my-vote; `RolesGuard` + `@Roles('Admin')` on reset | `JwtAuthGuard` on submit/upvote/edit; `RolesGuard` + `@Roles('Admin', 'Vendor/Club Admin')` on status moderation |

---

## 8. Integration with Teammate's Service

- **Integrated service:** Student 2 — **Clubs & Events → Events Service (`:3202`)**, always reached **through the API Gateway** (`${API_GATEWAY_URL}/api/events`), never via `events_db`.
- **Implementation:** `services/polls-service/src/polls/events-integration.service.ts`
  - `resolveEvent(eventId)` — when an organiser creates a poll with `eventId`, polls-service fetches `GET /api/events/:id` (3 s abort timeout) and stores a `linkedEvent` snapshot (`title`, `clubName`, `startTime`, `location`) on the poll.
  - `listEventOptions()` — `GET /api/polls/event-options` fetches `GET /api/events`, so the "New poll" dialog can offer "Is this feedback for an event?".
- **UI:** linked polls show "Feedback for *event title*" on `/polls`, plus a card on `/polls/[id]` with the hosting club and date.
- **Resilience:** if the Events Service is down, the poll still saves with `linkedEvent.status: "fallback"` and a `reason`. The event picker shows an empty list, and the poll page shows a generic "feedback about a campus event" message.

---

## 9. Deployment & Environment Variables

Recommended topology (same as the rest of MSA Life):
- **Frontend:** Vercel → `https://msa-life.vercel.app` *(replace with live URL)*
- **Services:** Render / Railway →
  - Polls Service: `https://msa-life-polls.onrender.com` *(replace)*
  - Votes Service: `https://msa-life-votes.onrender.com` *(replace)*
  - Suggestions Service: `https://msa-life-suggestions.onrender.com` *(replace)*
- **Database:** MongoDB Atlas, same cluster, logical DBs `polls_db`, `polls_votes_db`, `polls_suggestions_db`.
- **Long polling on hosts:** keep `LONG_POLL_TIMEOUT_MS` below your host's request timeout (Render ≈ 100 s, Vercel serverless functions are often 10–60 s). 25 s is safe everywhere.

**Environment variable names (no secrets — see each `.env.example`):**
- `polls-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `API_GATEWAY_URL`, `EVENTS_ENDPOINT`, `VOTES_SERVICE_URL`
- `votes-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `LONG_POLL_TIMEOUT_MS`, `INTERNAL_SYNC_KEY` (optional)
- `suggestions-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`
- `api-gateway` (already wired): `POLLS_SERVICE_URL`, `VOTES_SERVICE_URL`, `SUGGESTIONS_SERVICE_URL`
- `frontend`: `NEXT_PUBLIC_API_GATEWAY_URL`, `API_GATEWAY_URL`

> `JWT_SECRET` must match the Auth Service in every service.

---

## 10. How to Run & Test Locally

1. Copy `.env.example` → `.env` in `services/polls-service`, `services/votes-service` and `services/suggestions-service`, and paste your Atlas `MONGO_URI` (no Docker needed).
2. Start each process in its own terminal:
   ```bash
   cd services/api-gateway         && npm install && npm run start:dev   # :3000
   cd services/auth-service        && npm install && npm run start:dev   # :3001
   cd services/events-service      && npm install && npm run start:dev   # :3202 (teammate integration, optional)
   cd services/polls-service       && npm install && npm run start:dev   # :3601
   cd services/votes-service       && npm install && npm run start:dev   # :3602
   cd services/suggestions-service && npm install && npm run start:dev   # :3603
   cd frontend                     && npm install && npm run dev         # :3010
   ```
3. Health checks:
   - `curl http://localhost:3000/api/polls/health`
   - `curl http://localhost:3000/api/votes/health`
   - `curl http://localhost:3000/api/suggestions/health`
4. End-to-end smoke test (replace tokens/ids):
   ```bash
   # Register an organiser and a student (Auth Service returns accessToken)
   curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" \
     -d '{"name":"Club Lead","email":"lead@msa.edu.eg","password":"secret1","studentId":"22100001","role":"Vendor/Club Admin"}'
   curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" \
     -d '{"name":"Student","email":"stu@msa.edu.eg","password":"secret1","studentId":"22100002","role":"Student"}'

   # Organiser creates a poll
   curl -X POST localhost:3000/api/polls -H "Authorization: Bearer $LEAD" -H "Content-Type: application/json" \
     -d '{"question":"Best day for the spring fair?","category":"Student Union","options":["Sunday","Tuesday","Thursday"],"closesAt":"2027-01-15T18:00:00Z"}'

   # A student tries to create a poll → 403 (RolesGuard)
   curl -X POST localhost:3000/api/polls -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d '{}'

   # Park a long poll in one terminal…
   curl "localhost:3000/api/votes/poll/$POLL?version=0"
   # …and vote in another: the first call returns immediately with the new tallies
   curl -X POST localhost:3000/api/votes -H "Authorization: Bearer $STU" -H "Content-Type: application/json" \
     -d "{\"pollId\":\"$POLL\",\"optionId\":\"$OPTION\"}"
   # Vote again → 409 Conflict (compound unique index)

   # Suggestion Box
   curl -X POST localhost:3000/api/suggestions -H "Authorization: Bearer $STU" -H "Content-Type: application/json" \
     -d '{"title":"Water refill stations","body":"Add refill stations in every building.","department":"Campus Facilities"}'
   curl -X POST localhost:3000/api/suggestions/$SUG/upvote -H "Authorization: Bearer $STU"
   curl -X PATCH localhost:3000/api/suggestions/$SUG/status -H "Authorization: Bearer $LEAD" -H "Content-Type: application/json" \
     -d '{"status":"under-review","adminResponse":"Facilities are pricing this now."}'
   ```
5. Open `http://localhost:3010` and capture screenshots of:
   - `/polls/guidelines` (SSG guidelines)
   - `/polls` (ISR poll list; sign in as an organiser to see **New poll** with the event picker)
   - `/polls/<id>` (CSR voting, with two windows showing the live bars)
   - `/polls/suggestions` (SSR Suggestion Box: submit, upvote, moderator status change)
