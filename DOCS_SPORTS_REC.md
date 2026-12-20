# Campus Sports & Recreation — CS425

Youssef Khaled Morsy Ismail Aly · Student ID 247637 · Student 5

## 1. Overview

| Service | Port | MongoDB database | Responsibility |
|---|---:|---|---|
| tournaments-service | 3501 | sports_tournaments_db | Tournament lifecycle and campus event linking |
| teams-service | 3502 | sports_teams_db | Team registration, roster ownership, standings |
| match-scores-service | 3503 | sports_scores_db | Match scheduling, final results and live scoreboard |

Each application runs independently. The shared Auth service signs JWTs and the existing gateway proxies the REST APIs.

Shared repository modifications:

| File | Reason |
|---|---|
| .env.example | Add sports gateway targets and local socket URL placeholders |
| frontend/.env.example | Add public socket host placeholder |
| frontend/package.json and package-lock.json | Add the Socket.IO browser client and lock its dependencies |
| frontend/src/app/page.tsx | Enable the existing sports homepage card |
| frontend/src/components/DashboardShell.tsx | Add Campus Sports navigation and active-state matching for sports subroutes |
| frontend/src/lib/api.ts | Mark the sports campus module available and link it to /sports |

The gateway already maps all three sports REST prefixes in its local and Vercel entry points.

## 2. Architecture

```mermaid
flowchart LR
 UI[Next.js sports pages] --> GW[Shared API Gateway]
 GW --> AUTH[Shared Auth Service]
 GW --> T[Tournaments :3501]
 GW --> TE[Teams :3502]
 GW --> M[Match Scores :3503]
 GW --> E[Events - teammate]
 T --> TDB[(sports_tournaments_db)]
 TE --> TEDB[(sports_teams_db)]
 M --> MDB[(sports_scores_db)]
 T -->|Event lookup| GW
 TE -->|Tournament and results lookup| GW
 M -->|Tournament and team lookup| GW
 M -->|Socket.IO score updates| UI
```

## 3. REST endpoints

All paths below are available through the shared gateway at `/api`. Public reads require no credentials. Writes require a verified bearer JWT. Organizers are Admin and Vendor/Club Admin.

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | /api/tournaments/health | Health | Public |
| GET | /api/tournaments?sport=Football&status=registration | Browse/filter | Public |
| GET | /api/tournaments/:id | Read | Public |
| POST | /api/tournaments | Create | Organizer |
| PATCH | /api/tournaments/:id | Update | Organizer |
| DELETE | /api/tournaments/:id | Archive | Organizer |
| GET | /api/teams/health | Health | Public |
| GET | /api/teams?tournamentId=:id | Browse/filter | Public |
| GET | /api/teams/standings?tournamentId=:id | Derived standings | Public |
| GET | /api/teams/:id | Read | Public |
| POST | /api/teams | Register | Authenticated roles |
| PATCH | /api/teams/:id | Edit | Captain or organizer |
| DELETE | /api/teams/:id | Archive | Captain or organizer |
| GET | /api/match-scores/health | Health | Public |
| GET | /api/match-scores?tournamentId=:id&status=live | Browse/filter | Public |
| GET | /api/match-scores/:id | Read | Public |
| POST | /api/match-scores | Schedule | Organizer |
| PATCH | /api/match-scores/:id | Start, score, finalize | Organizer |
| DELETE | /api/match-scores/:id | Archive scheduled match | Organizer |

Illustrative request bodies (IDs must be replaced with actual records).

```json
{"name":"Demo Cup","sport":"Football","season":"Winter","venue":"Demo venue","description":"Synthetic example","status":"registration"}
```

```json
{"name":"Demo Team","tournamentId":"aaaaaaaaaaaaaaaaaaaaaaaa","faculty":"Computer Science","roster":["Demo Player"]}
```

```json
{"tournamentId":"aaaaaaaaaaaaaaaaaaaaaaaa","homeTeamId":"bbbbbbbbbbbbbbbbbbbbbbbb","awayTeamId":"cccccccccccccccccccccccc","kickoff":"2026-12-20T12:00:00Z"}
```

```json
{"revision":0,"homeScore":1,"awayScore":0,"period":"10 min","status":"live"}
```

The response interceptor returns this shape for all three services (illustrative schema, not a captured response).

```json
{"success":true,"service":"match-scores-service","timestamp":"2026-12-20T12:00:00.000Z","data":{"status":"live","revision":1,"homeScore":1,"awayScore":0}}
```

Invalid input: 400. Missing authentication: 401. Role denied: 403. Missing record: 404. Stale revision or invalid transition: 409. Unavailable dependency: 503.

Four actual gateway responses for the labeled synthetic tournament, team, live match and derived standings are recorded in [api-response-examples.json](docs/sports/api-response-examples.json). They include the HTTP status, request path and original response envelope.

## 4. Database schemas

| Collection | Fields |
|---|---|
| tournaments | name, sport, season, venue, description, status, createdByUserId, linkedEventId, linkedEvent (title/location/startTime), archived, createdAt, updatedAt |
| teams | name, tournamentId, tournamentName, captainId, faculty, roster (string array), archived, createdAt, updatedAt |
| matchscores | tournamentId, tournamentName, homeTeamId, awayTeamId, homeTeamName, awayTeamName, sport, homeScore, awayScore, period, kickoff, status, revision, updatedByUserId, archived, createdAt, updatedAt |

MongoDB provides the unique _id index. Each schema indexes archived, while teams and scores index tournamentId. References are strings validated through HTTP. Snapshots preserve historical names. Standings count each final match once by team ID through the score service. Football draws count separately. Other supported sports require a winner before finalization.

## 5. Real-time feature

Provisional Socket.IO WebSockets. Food Court also documents WebSockets. The official PDF requires each student to use a different lab method, so the team/instructor must resolve the reuse issue.

The viewer subscribes to `scoreboard` with `score:subscribe` payload `all`, or to `match:<id>` using a valid ObjectId. The server publishes `score:updated` only after a database mutation succeeds. Writes use authenticated REST requests and a database revision condition. No socket mutation handler exists. Reconnection triggers a fresh REST snapshot.

For a demonstration, open two sessions on /sports/live, sign in as an organizer in one, schedule and start a match, then update its scores. Watch the viewer update without reload. Disconnect and reconnect the viewer, then verify the latest revision. This requires running services and a development database.

## 6. Next.js pages

| Page | Method | Implementation |
|---|---|---|
| /sports/rules | SSG | force-static, local guideline content |
| /sports/tournaments | ISR | revalidate = 60, server-side cached fetch |
| /sports/standings | SSR | force-dynamic and no-store server requests |
| /sports/live | CSR | Browser REST snapshot, Socket.IO events and organizer controls |

## 7. NestJS building blocks

For each service, replace ROUTE with tournaments, teams or match-scores.

| Component | File |
|---|---|
| Module | src/app.module.ts and src/ROUTE/ROUTE.module.ts |
| Controller | src/ROUTE/ROUTE.controller.ts |
| Service | src/ROUTE/ROUTE.service.ts |
| DTO | src/ROUTE/dto.ts |
| Schema | src/ROUTE/schema.ts |
| ValidationPipe | src/main.ts |
| ParseObjectIdPipe | src/common/pipes/parse-object-id.pipe.ts |
| Interceptor | src/common/interceptors/transform-response.interceptor.ts |
| Guards | src/common/guards/jwt-auth.guard.ts, roles.guard.ts |
| Decorator | src/common/decorators/roles.decorator.ts |
| Score gateway | match-scores-service/src/match-scores/score.gateway.ts |

JWT verification requires JWT_SECRET and a nonempty verified subject. Role checks use the shared role strings. The existing shared registration API currently accepts caller-selected Admin and Vendor/Club Admin roles. The team leader must restrict privileged account provisioning before production deployment.

## 8. Teammate integration

Tournament organizers may choose a campus event from the Events service. The tournament service fetches /api/events/:id through API_GATEWAY_URL, verifies the upstream response and stores its title, location and startTime snapshot. A missing event returns 400 and an unavailable service returns 503 within the three-second HTTP timeout. The tournament card displays the snapshot. The real Events service has not yet been tested with this implementation.

## 9. Deployment

Deployment URLs for sports services are pending. Existing shared frontend: https://msa-life.vercel.app.

Use separate Vercel projects rooted at services/tournaments-service and services/teams-service. Their HTTP entry points mirror the team's pattern. Deploy match-scores-service as a single-instance Node web service on Render, with build command `npm ci && npm run build` and start command `npm start`. Render accepts WebSocket connections (https://render.com/docs/websocket). Vercel's WebSocket connections are instance-bound and duration-limited (https://vercel.com/docs/functions/websockets), so the persistent Node service is the simpler demonstration target.

Each service requires MONGO_URI, DB_NAME, JWT_SECRET, PORT, API_GATEWAY_URL and optional CORS_ORIGIN. Keep the database names distinct. Add TOURNAMENTS_SERVICE_URL, TEAMS_SERVICE_URL and MATCH_SCORES_SERVICE_URL to the deployed gateway. Set API_GATEWAY_URL, NEXT_PUBLIC_API_GATEWAY_URL and NEXT_PUBLIC_SPORTS_WS_URL on the frontend. The WebSocket URL targets the score service directly. Use HTTPS online.

## 10. Local run, tests and evidence

From the root, copy .env.example to .env if none exists. Use a disposable MongoDB database or dedicated development Atlas cluster. Set the common JWT secret to match Auth. Avoid PORT and DB_NAME in the root environment.

In separate PowerShell windows, run the following for each service directory: services/api-gateway, services/auth-service, services/events-service, services/tournaments-service, services/teams-service, services/match-scores-service and frontend.

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

Run npm.cmd run build and node --test tests/*.test.cjs in each sports service. Build the frontend with npm.cmd run build and inspect the route classification. Test reads and health using Invoke-RestMethod, then authenticate via the existing Auth API for protected writes.

### Verification status

All three sports service TypeScript builds and 13 unit tests passed (4 tournaments, 2 teams, 7 match scores). The shared API Gateway, Auth and Events service builds also passed. Frontend TypeScript checking and the full Next.js production build passed. The build confirmed static rules and live page shells, one-minute ISR tournaments, and dynamic standings. All 12 tested shared and sports HTTP page routes returned 200. The final build ran after shutting down the local services and logged connection-refused messages from offline campus data fetches while still completing successfully.

Real API tests ran using the development Atlas legacy URI provided privately in the ignored root .env. The tests verified health, CRUD, JWT identity, student and organizer permissions, invalid references and ObjectIds, final match protection, revision conflicts, derived standings, and data in all three independent databases. Synthetic Auth and Events test accounts/data used uniquely named test databases. Sports test records are labeled synthetic, and no existing team records were modified. The three-second upstream timeout produced a transient 503 on one expanded run; the repeat passed the cross-tournament validation. An explicit test stopped the real local Events service and observed 503 when linking a tournament. The service was restarted successfully.

Socket.IO tests verified a persisted score update, disconnection/reconnection with REST snapshot recovery, and a match-specific room. Two isolated Chromium browser sessions demonstrated an organizer changing the synthetic live score from 2–1 to 4–1 and the viewer showing the new score and period without page reload. Browser network emulation did not terminate the already-open WebSocket, so reconnection was verified by the protocol-level test. Unit tests use mocked storage or HTTP for isolated business logic checks.

The standalone audit reported two critical entries (mongoose and its MongoDB driver), including [SRV redirect validation](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c), [timeout reply exposure](https://github.com/advisories/GHSA-77w5-j825-v4qm) and [OIDC token exposure](https://github.com/advisories/GHSA-c5cf-gf4q-92vj). The new sports services use NestJS 11 and Mongoose 9.13.6 or newer, with Node's watch mode and ts-node. All three final npm audits reported zero vulnerabilities. The existing shared frontend dependency audit reported two entries (Next.js, moderate; PostCSS, high). The existing versions are unchanged and should be reviewed by the team leader before production deployment.

The API smoke test is in docs/sports/api-smoke.cjs. Run it only against a disposable local development gateway and database:

```powershell
node docs/sports/api-smoke.cjs
```

To run the complete isolated Atlas procedure from the repository root, first build Auth, Gateway, Events and all three sports services, install the frontend dependencies, and configure the dedicated development URI in .env. Then run:

```powershell
$env:SPORTS_TEST_ATLAS='1'
node docs/sports/run-disposable.cjs
```

### Genuine evidence

- [Atlas API smoke test](docs/sports/atlas-api-smoke.txt)
- [Atlas reconnection and event failure test](docs/sports/atlas-reconnect-browser-demo.txt)
- [Final room validation against Atlas](docs/sports/room-verification.txt)
- [Frontend production build](docs/sports/frontend-build.txt)
- [Frontend route smoke checks](docs/sports/frontend-route-checks.txt)
- [Tournaments with linked campus event](docs/sports/tournaments.png)
- [Standings and match results](docs/sports/standings.png)
- [Scorekeeper](docs/sports/live-organizer.png)
- [Viewer before score update](docs/sports/live-viewer-before.png)
- [Viewer after score update](docs/sports/live-viewer-after.png)
- [Signed-in Student mobile scoreboard](docs/sports/live-student-mobile.png), with no organizer controls
- [Light guidelines](docs/sports/rules-light.png), [Dark guidelines](docs/sports/rules-dark.png), [Mobile guidelines](docs/sports/rules-mobile.png)

The screenshots and test data are from the local production frontend and real development Atlas services. The temporary WebAssembly SWC compiler was used because the Windows-native SWC package download was incomplete. It is external to the repository.

| Rubric | Weight | Status |
|---|---:|---|
| Microservices and separate MongoDB | 25% | Implemented and verified on development Atlas |
| Real-time feature | 20% | Implemented and demonstrated; protocol agreement pending |
| Rendering | 15% | Implemented and verified by production build and HTTP/browser checks |
| NestJS components | 15% | Implemented |
| Online deployment | 15% | Configuration prepared; URLs pending |
| Integration and documentation | 10% | Real Events integration and unavailable-service test verified; documentation and screenshots provided |

Evidence still needed: online deployment URLs and screenshots of deployed services. Atlas UI database screenshot can supplement the verified collection logs.
