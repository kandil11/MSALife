# MSA Life — Campus Life Hub (CS425 Service-Oriented Computing)

A modern minimal campus services platform for **MSA University** built with a **21-microservice NestJS + MongoDB Atlas** architecture, a shared **API Gateway**, a shared **JWT Auth Service**, and a **Next.js App Router** dashboard designed with `ui-ux-pro-max`.

## What's Built in This Repository

| Component | Path | Port | Database | Notes |
|---|---|---|---|---|
| **Design System** | `design-system/msa-life/` | — | — | Generated via `ui-ux-pro-max` (`MASTER.md`, `tokens.css`, `preview.html`) |
| **API Gateway** | `services/api-gateway` | `3000` | — | Proxies all 21 service routes + unbuffered SSE pass-through |
| **Auth Service** | `services/auth-service` | `3001` | `auth_db` | Register, login, `/me`, JWT with 3 roles |
| **Clubs Service** (Student 2) | `services/clubs-service` | `3201` | `clubs_db` | Clubs CRUD + join/leave |
| **Events Service** (Student 2) | `services/events-service` | `3202` | `events_db` | Events CRUD + Student 7 Announcements integration |
| **RSVPs Service** (Student 2) | `services/rsvps-service` | `3203` | `rsvps_db` | RSVPs CRUD + **SSE Live Seat Count Stream** |
| **Next.js Frontend** | `frontend/` | `3010` | — | Light/Dark mode + **CSR** (`/`), **ISR** (`/clubs`), **SSR** (`/events`), **SSG** (`/guide`) |
| **Teammate Prompts** | `prompts/` | — | — | 6 structured `.md` prompts for Students 1, 3, 4, 5, 6, and 7 |
| **Rubric Docs** | `DOCS_CLUBS_EVENTS.md` | — | — | Complete 10-section CS425 documentation for Student 2 |

## Teammate Prompt Files (`prompts/`)
- [rawan.md](prompts/rawan.md) — Food Court: Outlets, Menus, Pickup Orders (`3101–3103`)
- [mostafa.md](prompts/mostafa.md) — Marketplace: Listings, Offers, Seller Reviews (`3301–3303`)
- [abdelrahman.md](prompts/abdelrahman.md) — Lost & Found: Lost Reports, Found Items, Item Claims (`3401–3403`)
- [youssef.md](prompts/youssef.md) — Campus Sports & Rec: Tournaments, Teams, Match Scores (`3501–3503`)
- [yassmin.md](prompts/yassmin.md) — Campus Polls & Feedback: Polls, Votes, Suggestions (`3601–3603`)
- [maya.md](prompts/maya.md) — Campus Community: Chat Channels, Messages, Announcements (`3701–3703`)

See [DOCS_CLUBS_EVENTS.md](DOCS_CLUBS_EVENTS.md) for local startup, API examples, and deployment instructions.
