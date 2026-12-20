# Campus Community · Student 7

## 1. Overview

Channels manages public faculty and interest groups and admin-only private records. Messages stores signed-in discussions for public channels and distributes live changes. Announcements publishes official notices and event invitations. The dashboard links to the directory. Moderation and official posting use the APIs.

## 2. Architecture

```mermaid
flowchart LR
  UI[Next.js] -->|REST| G[API Gateway]
  G --> Auth[Auth Service]
  G --> B[Clubs] --> BD[(clubs_db)]
  B -.->|Club ID and name via caller| E
  G --> C[Channels] --> CD[(community_channels_db)]
  G --> M[Messages] --> MD[(community_messages_db)]
  G --> A[Announcements] --> AD[(community_announcements_db)]
  G --> E[Events] --> ED[(events_db)]
  E -->|POST announcement with bearer token| G
  M -->|Check public channel| G
  UI <-->|Socket.IO| M
```

Each service selects its own logical database on the shared cluster. No service reads another database. REST traffic uses the gateway. The persistent socket goes directly to Messages.

## 3. HTTP API

Paths below include the gateway prefix. Direct service paths omit /api. Successful responses wrap the example data in `{"success":true,"service":"announcements-service","timestamp":"2026-12-20T12:00:00.000Z","data":{}}` with the corresponding service name. Examples abbreviate returned documents and use C, M and A for actual 24-character MongoDB IDs. Protected requests require an Authorization header with Bearer and the signed-in user's token.

### Channels

|Method and path|Purpose|Request example|Example data|
|---|---|---|---|
|GET /api/channels|Browse public channels|No body|[{"_id":"C","name":"Art"}]|
|GET /api/channels/:id|Public details|id=C|{"_id":"C","topic":"Sketches"}|
|GET /api/channels/admin|Admin directory|No body|[{"_id":"C","isPublic":false}]|
|GET /api/channels/admin/:id|Admin details|id=C|{"_id":"C","isPublic":false}|
|POST /api/channels|Admin creates channel|{"name":"Art","topic":"Sketches"}|{"_id":"C","isPublic":true}|
|PATCH /api/channels/:id|Admin revises topic|{"topic":"Painting"}|{"_id":"C","topic":"Painting"}|
|DELETE /api/channels/:id|Admin removes channel|id=C|{"deleted":true,"id":"C"}|

### Messages

All routes require sign-in. Only the author or an Admin may edit or delete.

|Method and path|Purpose|Request example|Example data|
|---|---|---|---|
|GET /api/messages|Latest 100, newest first|?channelId=C|[{"_id":"M","content":"Hi"}]|
|GET /api/messages/:id|Read message|id=M|{"_id":"M","channelId":"C"}|
|POST /api/messages|Post and broadcast|{"channelId":"C","content":"Hi"}|{"_id":"M","content":"Hi"}|
|PATCH /api/messages/:id|Correct message|{"content":"Hello"}|{"_id":"M","content":"Hello"}|
|DELETE /api/messages/:id|Remove message|id=M|{"deleted":true,"id":"M"}|

### Announcements

Public reads. Vendor/Club Admin and Admin can post. Only the posting account with a permitted role or an Admin may change or remove a notice.

|Method and path|Purpose|Request example|Example data|
|---|---|---|---|
|GET /api/announcements|Newest notices first|No body|[{"_id":"A","title":"Meetup"}]|
|GET /api/announcements/:id|Notice details|id=A|{"_id":"A","body":"Hall B"}|
|POST /api/announcements|Publish notice|{"title":"Meetup","body":"Hall B"}|{"_id":"A","priority":"normal"}|
|PATCH /api/announcements/:id|Mark urgent|{"priority":"urgent"}|{"_id":"A","priority":"urgent"}|
|DELETE /api/announcements/:id|Withdraw notice|id=A|{"deleted":true,"id":"A"}|

Expect 400 for malformed inputs, 401 for missing or expired login, 403 for insufficient permissions and 404 for missing or hidden records.

## 4. MongoDB collections

All documents have an ObjectId _id and Date fields createdAt and updatedAt. References are strings.

- **channels** stores name, topic and faculty (strings, faculty defaults to All), isPublic (boolean, true) and memberCount (nonnegative integer, initially zero, maintained by admins independently of connections).
- **messages** stores channelId, senderId, senderName and content (strings, up to 2,000 characters for content). Indexed by channel and descending creation time and ID. Hiding or deleting a channel blocks further access and retains history.
- **announcements** stores title, body, sourceService (defaults to campus), optional referenceEventId, priority (normal or urgent) and createdByUserId as strings. Indexed by descending creation time and ID.

## 5. Live chat

WebSockets support immediate two-way messages without polling. Socket.IO verifies the handshake auth.token using the shared JWT configuration. The client sends joinChannel with `{"channelId":"C"}`. Messages checks the public directory and joins channel:C. The client then fetches history and reconciles live messages by ID. sendMessage accepts the POST body, checks membership and validates the channel again. Identity comes from JWT sub and name. After persistence the server sends newMessage to the room and acknowledges the sender with `{"ok":true}`. REST changes also emit newMessage, messageUpdated or messageDeleted.

Test with two signed-in browsers in the same channel and a third in another. Send a message, verify both participants see it once and the third sees nothing. Refresh to check persistence. Edit and delete via REST and observe both clients. Disconnect and reconnect to check history. Confirm invalid credentials and private channels fail.

## 6. Next.js pages

|Route|Rendering|Reason|
|---|---|---|
|/community/conduct|SSG, force-static|Guidelines change infrequently|
|/community/channels|ISR, 60 seconds|Reuse the public directory between updates|
|/community/announcements|SSR, force-dynamic|Read current notices on each request|
|/community/chat|CSR|The static shell loads sign-in state, history and live updates in the browser|

## 7. NestJS source map

Under each service's src directory, main.ts installs ValidationPipe and common/interceptors/transform-response.interceptor.ts. app.module.ts selects the database. Substitute channels/channel, messages/message or announcements/announcement for plural/singular below.

|File|Responsibility|
|---|---|
|plural/plural.module.ts|Register model, JWT, providers and controller|
|plural/plural.controller.ts|Routes and access rules|
|plural/plural.service.ts|Queries, writes and ownership where applicable|
|plural/schemas/singular.schema.ts|Mongoose fields and defaults|
|plural/dto/create-singular.dto.ts and update-singular.dto.ts|Validate writable fields|
|common/pipes/parse-object-id.pipe.ts|Validate route and query IDs|
|common/guards/jwt-auth.guard.ts|Verify bearer tokens|
|common/guards/roles.guard.ts and common/decorators/roles.decorator.ts|Enforce route roles|
|messages/messages.gateway.ts|Authenticate connections, join rooms and broadcast|

## 8. Events integration

services/events-service/src/events/announcements-integration.service.ts forwards the creator's bearer header through the gateway. Example POST body follows.

```json
{"title":"[New Event] Demo Day","body":"Robotics Society is hosting Demo Day in Hall B.","sourceService":"events-service","referenceEventId":"675000000000000000000201","priority":"normal"}
```

The publisher reads data._id. Create a club as a club admin, read it back and pass its returned _id and name as clubId and clubName to POST /api/events. Check the sync result and compare the notice reference to the event ID. The caller carries the club reference. Events does not independently validate club membership or ownership. Events can save with fallback if publishing fails or times out after three seconds. Check the board before retrying to avoid duplicates.

### Verified development records

The follow-up integration run used a real development club. All three records share the label `[DEV Community 555d75]`. These are document identifiers, not credentials.

|Gateway read|Evidence|
|---|---|
|`GET /api/clubs/6b2836c6bba03adab5b5159a`|Robotics Society returned the creating club administrator as owner.|
|`GET /api/events?clubId=6b2836c6bba03adab5b5159a`|Robotics workshop event `6b2836c7c9435018d99183cc` matched the club ID and name. Its announcement sync returned synced.|
|`GET /api/announcements/6b2836c70636ac58562f90ef`|The linked notice matched the event title, club, publisher, normal priority and events-service source. A direct Atlas lookup confirmed the event reference.|

The test removed its temporary club administrator. The records remain available for read-only demonstration. Use a newly created development club for another ownership test.

## 9. Deployment and configuration

No deployment performed. Online URLs and platforms for Channels (3701), Messages (3702), Announcements (3703), frontend (3010), gateway (3000), Auth (3001), Clubs (3201) and Events (3202) remain to be confirmed. Use a persistent Node host supporting WebSocket upgrades for Messages. Use one instance unless a shared Socket.IO adapter is configured.

- Community services use MONGO_URI, JWT_SECRET and optionally PORT. Keep credentials in ignored environment files or host settings.
- Messages also uses API_GATEWAY_URL and FRONTEND_URL.
- Frontend uses API_GATEWAY_URL, NEXT_PUBLIC_API_GATEWAY_URL and NEXT_PUBLIC_MESSAGES_URL. Build with the public HTTPS endpoints configured.
- Gateway uses CHAT_CHANNELS_SERVICE_URL, MESSAGES_SERVICE_URL, ANNOUNCEMENTS_SERVICE_URL and CORS_ORIGIN. Events uses API_GATEWAY_URL and ANNOUNCEMENTS_ENDPOINT.

## 10. Local setup and verification

From the repository root in PowerShell, install and compile before running the cross-service tests.

```powershell
foreach ($dir in 'services/chat-channels-service','services/messages-service','services/announcements-service','frontend') {
  npm.cmd --prefix $dir ci
  npm.cmd --prefix $dir run build
}
node --test services/messages-service/test/community.test.cjs
```

The tests use real loopback sockets and simulated identity, channel lookup and storage. They check validation, ownership and room isolation. They do not verify MongoDB, JWT signatures or the running Events service.

For a live run, supply the team's MONGO_URI and JWT_SECRET in the ignored root .env or per-service .env files. Keep PORT service-specific. Start the shared gateway, Auth, Clubs and Events following the root README. In separate terminals run npm run start:dev inside each community service and npm run dev inside frontend. Visit http://localhost:3010/community/channels. Create public channels using the admin API, allow a minute for directory refresh and follow sections 5 and 8.

### Development integration run · 20 December 2026

Separate from the mock tests, a local run used development Atlas and the running Auth, Gateway, Events and Community services. Registration, login and profile checks passed for Student, Vendor/Club Admin and Admin. All three Community resources passed create, read, update and delete checks, including missing records after deletion. Protected routes returned 401 without login and 403 for disallowed role or ownership checks.

Two authenticated clients in the same room each received one copy of the message. A third client in another room received none. A direct MongoDB lookup after disconnect confirmed the stored content, channel and sender. The gateway returned the same message in history. Events reported a successful sync, and the resulting announcement matched the event ID and publisher. The event used a synthetic club reference, so this run did not exercise Clubs.

Rebuilding Next.js resolved a missing local chat bundle. All four pages returned HTTP 200. Edge displayed the sample directory and noticeboard, signed in through the chat form and restored history after refresh. Temporary accounts and disposable CRUD records were removed. Retained sample records carry the label `[DEV Community 58b9b6]`. Database-backed screenshots are still pending.

![Community guidelines in the local production build](community-conduct.png)
