# CS425 Individual Documentation — Student 2: Clubs & Events (MSA Life)

**Course:** CS425 — Service-Oriented Computing  
**Project:** MSA Life (Campus Life Hub)  
**Module:** Student 2 — Clubs & Events (`Clubs`, `Events`, `RSVPs`)  
**Real-Time Method:** Server-Sent Events (SSE)  
**Teammate Integration:** Student 7 — Campus Community (`Announcements` Service)

---

## 1. Overview of Microservices

Student 2 owns three independent NestJS microservices, each backed by its own logically isolated MongoDB Atlas database (`zero cross-database queries`):

| Microservice | Port | MongoDB Atlas DB | Purpose |
|---|---|---|---|
| **Clubs Service** (`services/clubs-service`) | `3201` | `clubs_db` | Manages MSA student club profiles, categories, meeting schedules, and club membership join/leave actions. |
| **Events Service** (`services/events-service`) | `3202` | `events_db` | Manages campus club events, capacity limits, event schedules, and publishes automated event announcements to Student 7's Announcements Service. |
| **RSVPs Service** (`services/rsvps-service`) | `3203` | `rsvps_db` | Handles student event reservations, duplicate prevention, seat-limit enforcement, and broadcasts live RSVP & remaining seat counts via Server-Sent Events (SSE). |

---

## 2. Architecture Diagram

```mermaid
flowchart LR
    FE["Next.js Frontend\nMSA Life Dashboard (:3010)\nCSR · SSR · SSG · ISR"]
    GW["Shared API Gateway (:3000)\nHTTP Proxy + SSE Pass-Through"]
    AUTH["Shared Auth Service (:3001)\nJWT + 3 Roles"]
    AUTHDB[("MongoDB Atlas\nauth_db")]

    CLUBS["Clubs Service (:3201)"]
    CLUBSDB[("MongoDB Atlas\nclubs_db")]

    EVENTS["Events Service (:3202)"]
    EVENTSDB[("MongoDB Atlas\nevents_db")]

    RSVPS["RSVPs Service (:3203)\nSSE Live Stream"]
    RSVPSDB[("MongoDB Atlas\nrsvps_db")]

    ANN["Student 7: Announcements Service (:3703)\nCampus Community"]

    FE -->|REST + EventSource SSE| GW
    GW -->|/api/auth| AUTH
    AUTH --> AUTHDB

    GW -->|/api/clubs| CLUBS
    CLUBS --> CLUBSDB

    GW -->|/api/events| EVENTS
    EVENTS --> EVENTSDB

    GW -->|/api/rsvps & /api/rsvps/stream| RSVPS
    RSVPS --> RSVPSDB

    RSVPS -->|PATCH /events/:id/rsvp-count| EVENTS
    EVENTS -->|POST /api/announcements via Gateway| GW
    GW -->|/api/announcements| ANN
```

---

## 3. API Endpoints Table

All endpoints are accessed through the API Gateway (`http://localhost:3000/api/...`).

### A. Clubs Service (`/api/clubs` → `:3201/clubs`)

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/clubs/health` | Public | Health check |
| `GET` | `/api/clubs?category=&search=` | Public | List all clubs with optional category/search filters |
| `GET` | `/api/clubs/:id` | Public | Fetch single club by MongoDB ObjectId |
| `POST` | `/api/clubs` | `Vendor/Club Admin`, `Admin` | Create a new student club |
| `PATCH` | `/api/clubs/:id` | `Vendor/Club Admin`, `Admin` | Update club details |
| `POST` | `/api/clubs/:id/join` | Authenticated | Join a club and increment `memberCount` |
| `DELETE` | `/api/clubs/:id/leave` | Authenticated | Leave a club and decrement `memberCount` |
| `DELETE` | `/api/clubs/:id` | `Admin` | Delete a club |

**Example Request (`POST /api/clubs`):**
```json
{
  "name": "MSA Robotics & AI Society",
  "description": "Hands-on workshops in autonomous robotics and applied ML.",
  "category": "Technology",
  "presidentName": "Salma Hassan",
  "contactEmail": "robotics@msa.edu.eg",
  "meetingLocation": "Building D - Lab 204",
  "meetingSchedule": "Tuesdays 14:30"
}
```

**Example Response (`201 Created`):**
```json
{
  "success": true,
  "service": "clubs-service",
  "timestamp": "2026-12-18T14:20:00.000Z",
  "data": {
    "_id": "675000000000000000000101",
    "name": "MSA Robotics & AI Society",
    "slug": "msa-robotics-ai-society",
    "category": "Technology",
    "memberCount": 1,
    "isActive": true
  }
}
```

### B. Events Service (`/api/events` → `:3202/events`)

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/events/health` | Public | Health check |
| `GET` | `/api/events?clubId=&status=&search=` | Public | List campus events |
| `GET` | `/api/events/:id` | Public | Get single event |
| `POST` | `/api/events` | `Vendor/Club Admin`, `Admin` | Create event & auto-notify Student 7 Announcements |
| `PATCH` | `/api/events/:id` | `Vendor/Club Admin`, `Admin` | Update event |
| `PATCH` | `/api/events/:id/rsvp-count` | Internal | Sync live `rsvpCount` from RSVPs Service |
| `DELETE` | `/api/events/:id` | `Vendor/Club Admin`, `Admin` | Delete event |

**Example Request (`POST /api/events`):**
```json
{
  "title": "Distributed Systems Demo Day",
  "description": "Live showcase of student-built microservices and SSE streams.",
  "clubId": "675000000000000000000101",
  "clubName": "MSA Robotics & AI Society",
  "location": "Main Auditorium - Building A",
  "startTime": "2026-12-22T12:00:00.000Z",
  "endTime": "2026-12-22T15:00:00.000Z",
  "capacity": 120,
  "category": "Technology"
}
```

**Example Response (`201 Created`):**
```json
{
  "success": true,
  "service": "events-service",
  "timestamp": "2026-12-18T14:25:00.000Z",
  "data": {
    "_id": "675000000000000000000201",
    "title": "Distributed Systems Demo Day",
    "capacity": 120,
    "rsvpCount": 0,
    "announcementSync": {
      "status": "synced",
      "announcementId": "ann-2026-1222"
    }
  }
}
```

### C. RSVPs Service (`/api/rsvps` → `:3203/rsvps`)

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/rsvps/health` | Public | Health check |
| `GET` | `/api/rsvps/stream` | Public (SSE) | Live Server-Sent Events stream for all events |
| `GET` | `/api/rsvps/stream/:eventId` | Public (SSE) | Live SSE seat count stream for one specific event |
| `GET` | `/api/rsvps?eventId=&userId=` | Public | List confirmed RSVPs |
| `GET` | `/api/rsvps/stats/:eventId` | Public | Get `rsvpCount`, `capacity`, and `seatsRemaining` |
| `GET` | `/api/rsvps/mine` | Authenticated | List current student's confirmed RSVPs |
| `POST` | `/api/rsvps` | `Student`, `Vendor/Club Admin`, `Admin` | Reserve a seat and broadcast SSE update |
| `DELETE` | `/api/rsvps/:id` | Authenticated (owner) | Cancel RSVP and broadcast SSE update |

**Example Request (`POST /api/rsvps`):**
```json
{
  "eventId": "675000000000000000000201",
  "eventTitle": "Distributed Systems Demo Day",
  "clubName": "MSA Robotics & AI Society",
  "eventCapacity": 120
}
```

**Example Response (`201 Created`):**
```json
{
  "success": true,
  "service": "rsvps-service",
  "timestamp": "2026-12-18T14:30:00.000Z",
  "data": {
    "rsvp": {
      "_id": "675000000000000000000301",
      "eventId": "675000000000000000000201",
      "status": "confirmed"
    },
    "rsvpCount": 95,
    "seatsRemaining": 25
  }
}
```

---

## 4. Database Schemas (MongoDB Atlas)

1. **`clubs_db.clubs`** (`services/clubs-service/src/clubs/schemas/club.schema.ts`):
   - `name` (String, unique), `slug` (String), `description` (String), `category` (Enum), `presidentName` (String), `contactEmail` (String), `meetingLocation` (String), `meetingSchedule` (String), `memberCount` (Number), `memberIds` (String[]), `isActive` (Boolean), `createdByUserId` (String), `createdAt`, `updatedAt`.
2. **`events_db.campusevents`** (`services/events-service/src/events/schemas/event.schema.ts`):
   - `title` (String), `description` (String), `clubId` (String), `clubName` (String snapshot), `location` (String), `startTime` (Date), `endTime` (Date), `capacity` (Number), `rsvpCount` (Number), `category` (String), `status` (Enum: `upcoming|ongoing|completed|cancelled`), `createdByUserId` (String), `announcementSync` (Object: `{ status, announcementId, reason, syncedAt }`), `createdAt`, `updatedAt`.
3. **`rsvps_db.rsvps`** (`services/rsvps-service/src/rsvps/schemas/rsvp.schema.ts`):
   - `eventId` (String, indexed), `eventTitle` (String snapshot), `clubName` (String snapshot), `eventCapacity` (Number snapshot), `userId` (String, indexed), `studentName` (String), `studentEmail` (String), `status` (Enum: `confirmed|cancelled`), `createdAt`, `updatedAt`.
   - **Unique Compound Index:** `{ eventId: 1, userId: 1 }` prevents duplicate reservations.

---

## 5. Real-Time Feature: Server-Sent Events (SSE)

- **Method Chosen:** **Server-Sent Events (SSE)** via NestJS `@Sse()` and RxJS `Subject` + `EventSource` in the Next.js frontend.
- **Why SSE:** Live RSVP & remaining seat count is strictly a **one-way server-to-client broadcast**. SSE runs over standard HTTP, auto-reconnects natively in browsers, requires zero WebSocket handshake overhead, and proxies cleanly through the API Gateway (`X-Accel-Buffering: no`, `Cache-Control: no-cache`).
- **Event Flow:**
  1. Browser opens `new EventSource('http://localhost:3000/api/rsvps/stream')`.
  2. API Gateway forwards the stream unbuffered to `rsvps-service:3203/rsvps/stream`.
  3. A student clicks **RSVP Now** (`POST /api/rsvps`) or cancels (`DELETE /api/rsvps/:id`).
  4. `RsvpsService` persists the change to `rsvps_db`, syncs `rsvpCount` to `events-service`, and emits a JSON event on `eventBus$`.
  5. Every open browser tab immediately updates the seat counter bar and appends to the live RSVP ticker.
- **How to Test:**
  1. Open `http://localhost:3010/events` in two browser windows side-by-side (or run `curl -N http://localhost:3000/api/rsvps/stream`).
  2. Sign in and click **RSVP Now (Live SSE)** in Window 1.
  3. Observe Window 2's seat count and progress bar update instantaneously without refreshing.

---

## 6. Next.js Pages & Rendering Methods (CSR, SSR, SSG, ISR)

| Route | File | Rendering Method | Reason |
|---|---|---|---|
| `/` | `frontend/src/app/page.tsx` | **CSR** (`'use client'`) | Interactive campus dashboard with live browser-side `EventSource` SSE subscription, KPI counters, and JWT auth state. |
| `/clubs` | `frontend/src/app/clubs/page.tsx` | **ISR** (`export const revalidate = 60`) | Club directory changes infrequently; 60-second incremental regeneration serves cached HTML fast while staying up to date. |
| `/events` | `frontend/src/app/events/page.tsx` | **SSR** (`export const dynamic = 'force-dynamic'`) | Event schedules and remaining seat counts must be fetched fresh on the server on every request before attaching the SSE stream. |
| `/guide` | `frontend/src/app/guide/page.tsx` | **SSG** (`export const dynamic = 'force-static'`) | Static MSA Life club handbook and architecture matrix pre-rendered once at build time for instant delivery. |

---

## 7. NestJS Building Blocks Map

All 7 required NestJS building blocks are implemented in each of Student 2's 3 services:

| Building Block | Clubs Service | Events Service | RSVPs Service |
|---|---|---|---|
| **Module** | `src/clubs/clubs.module.ts` | `src/events/events.module.ts` | `src/rsvps/rsvps.module.ts` |
| **Controller** | `src/clubs/clubs.controller.ts` | `src/events/events.controller.ts` | `src/rsvps/rsvps.controller.ts` |
| **Service** | `src/clubs/clubs.service.ts` | `src/events/events.service.ts` | `src/rsvps/rsvps.service.ts` |
| **DTO** | `src/clubs/dto/create-club.dto.ts`, `update-club.dto.ts` | `src/events/dto/create-event.dto.ts`, `update-event.dto.ts` | `src/rsvps/dto/create-rsvp.dto.ts` |
| **Pipes** | Global `ValidationPipe` (`src/main.ts`) + `src/common/pipes/parse-object-id.pipe.ts` | Global `ValidationPipe` (`src/main.ts`) + `src/common/pipes/parse-object-id.pipe.ts` | Global `ValidationPipe` (`src/main.ts`) + `src/common/pipes/parse-object-id.pipe.ts` |
| **Interceptor** | `src/common/interceptors/transform-response.interceptor.ts` | `src/common/interceptors/transform-response.interceptor.ts` | `src/common/interceptors/transform-response.interceptor.ts` (skips SSE `/stream`) |
| **Guard** | `src/common/guards/jwt-auth.guard.ts`, `roles.guard.ts` | `src/common/guards/jwt-auth.guard.ts`, `roles.guard.ts` | `src/common/guards/jwt-auth.guard.ts`, `roles.guard.ts` |

---

## 8. Integration with Teammate's Service

- **Integrated Teammate Service:** Student 7 — **Campus Community (`Announcements` Service, port `3703`)** routed through the API Gateway at `POST /api/announcements`.
- **Implementation File:** `services/events-service/src/events/announcements-integration.service.ts`
- **Behavior:** Whenever a `Vendor/Club Admin` or `Admin` creates a new event (`POST /api/events`), `EventsService` automatically sends a structured announcement payload (`title`, `body`, `sourceService: "events-service"`, `referenceEventId`, `priority: "normal"`) to `${API_GATEWAY_URL}/api/announcements` with a 3-second abort timeout.
- **Resilience:** If Student 7's service is online, `announcementSync.status` is stored as `"synced"` with the returned `announcementId`. If offline, the event still saves cleanly with `announcementSync.status: "fallback"` and a descriptive reason.

---

## 9. Deployment & Environment Variables

All services and the frontend are deployed live on **Vercel** connected to **MongoDB Atlas**:
- **Frontend (`frontend/`)**: https://msa-life.vercel.app
- **API Gateway (`services/api-gateway`)**: https://msa-life-gateway.vercel.app
- **Auth Service (`services/auth-service`)**: https://msa-life-auth.vercel.app
- **Clubs Service (`services/clubs-service`)**: https://msa-life-clubs.vercel.app
- **Events Service (`services/events-service`)**: https://msa-life-events.vercel.app
- **RSVPs Service (`services/rsvps-service`)**: https://msa-life-rsvps.vercel.app
- **Integrated Teammate Service (`services/announcements-service`)**: https://msa-life-announcements.vercel.app
- **Database:** **MongoDB Atlas** (shared cluster with isolated logical databases `auth_db`, `clubs_db`, `events_db`, `rsvps_db`).

**Environment Variable Names (No Secrets):**
- `api-gateway`: `PORT`, `CORS_ORIGIN`, `AUTH_SERVICE_URL`, `CLUBS_SERVICE_URL`, `EVENTS_SERVICE_URL`, `RSVPS_SERVICE_URL`, `ANNOUNCEMENTS_SERVICE_URL`
- `auth-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`
- `clubs-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`
- `events-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `API_GATEWAY_URL`, `ANNOUNCEMENTS_ENDPOINT`
- `rsvps-service`: `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `EVENTS_SERVICE_URL`
- `frontend`: `NEXT_PUBLIC_API_GATEWAY_URL`, `API_GATEWAY_URL`

---

## 10. How to Run & Test Locally

1. Copy `.env.example` to `.env` in each service folder and paste your MongoDB Atlas `MONGO_URI`.
2. Install dependencies and start each service in its own terminal:
   ```bash
   # Terminal 1 — API Gateway (:3000)
   cd services/api-gateway && npm install && npm run start:dev

   # Terminal 2 — Auth Service (:3001)
   cd services/auth-service && npm install && npm run start:dev

   # Terminal 3 — Clubs Service (:3201)
   cd services/clubs-service && npm install && npm run start:dev

   # Terminal 4 — Events Service (:3202)
   cd services/events-service && npm install && npm run start:dev

   # Terminal 5 — RSVPs Service (:3203)
   cd services/rsvps-service && npm install && npm run start:dev

   # Terminal 6 — Next.js Frontend (:3010)
   cd frontend && npm install && npm run dev
   ```
3. Verify health endpoints:
   - `curl http://localhost:3000/health`
   - `curl http://localhost:3000/api/clubs/health`
   - `curl http://localhost:3000/api/events/health`
   - `curl http://localhost:3000/api/rsvps/health`
4. Open `http://localhost:3010` and capture screenshots of:
   - `/` (CSR Dashboard + Live SSE badge)
   - `/clubs` (ISR Clubs Directory)
   - `/events` (SSR Events + Live SSE RSVP update across two windows)
   - `/guide` (SSG Handbook & Architecture Matrix)
