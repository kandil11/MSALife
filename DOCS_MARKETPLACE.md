# Campus Marketplace · Mostafa (Student 3)

## 1. Overview

MSA students can post secondhand items, make or respond to offers, and rate sellers after an accepted offer.

| Service | Responsibility | Port |
| --- | --- | --- |
| Listings | Item listings, seller ownership, sale status, and the seller’s offer activity | 3301 |
| Offers | Buyer and seller inboxes, price offers, decisions, new-offer delivery, and buyer notifications | 3302 |
| Seller Reviews | Ratings and comments from buyers with accepted offers, plus seller averages | 3303 |

## 2. Architecture

```mermaid
flowchart LR
  UI["Next.js dashboard · 3010"] --> GW["API Gateway · 3000"]
  GW --> A["Auth · 3001"]
  GW --> L["Listings · 3301"]
  GW --> O["Offers · 3302"]
  GW --> R["Seller Reviews · 3303"]
  GW --> M["Maya's Campus Community · Messages"]
  L --> LD[("marketplace_listings_db")]
  O --> OD[("marketplace_offers_db")]
  R --> RD[("marketplace_reviews_db")]
  O -->|"GET listing snapshot"| L
  O -->|"POST signed new-offer webhook"| L
  O -->|"POST buyer notification"| GW
  R -->|"GET accepted offer as buyer"| GW
```

Use one Atlas cluster with three logical databases. Each marketplace service opens a connection to its own database and reads the other services through HTTP. Auth issues the JWT used by the marketplace guards.

## 3. API Endpoints

These paths are relative to the API Gateway. The service paths omit `/api`. Successful responses use `{ "success": true, "service": "listings-service", "timestamp": "<ISO-8601>", "data": ... }`; the tables abbreviate the contents of `data`. Student routes require a Student JWT in the `Authorization: Bearer <token>` header. IDs such as `<listing>` stand for 24-character MongoDB ObjectIds.

### Listings

| Method and path | Access and purpose | Request example | Success data example |
| --- | --- | --- | --- |
| GET `/api/listings/health` | Public health check | — | `{"status":"ok"}` |
| GET `/api/listings` | Public browse of available items | `?category=Electronics` | `[{"_id":"<listing>","title":"Scientific Calculator","offerCount":0}]` |
| GET `/api/listings/mine` | Student’s listings, including seller-only offer activity | Bearer token | `[{"_id":"<listing>","status":"available","offerCount":1,"latestOffer":{"offerId":"<offer>","offerAmountEgp":590}}]` |
| GET `/api/listings/:id` | Public listing details | `/api/listings/<listing>` | `{"_id":"<listing>","title":"Scientific Calculator","priceEgp":680}` |
| POST `/api/listings` | Student creates a listing | `{"title":"Scientific Calculator","description":"Includes the cover.","category":"Electronics","condition":"Good","priceEgp":680}` | 201 `{"_id":"<listing>","sellerId":"<seller>","status":"available"}` |
| PATCH `/api/listings/:id` | Seller edits own listing or changes availability | `{"status":"sold"}` | `{"_id":"<listing>","status":"sold"}` |
| DELETE `/api/listings/:id` | Seller removes own listing | Bearer token | `{"id":"<listing>"}` |
| POST `/api/listings/webhooks/new-offer` | Signed Offers service event | Header `X-Webhook-Signature`, body `{"offerId":"<offer>","listingId":"<listing>","offerAmountEgp":590}` | `{"recorded":true}` or `{"recorded":false}` on replay |

### Offers

| Method and path | Access and purpose | Request example | Success data example |
| --- | --- | --- | --- |
| GET `/api/offers` | Student’s sent and received offers | Optional `?listingId=<listing>` | `[{"_id":"<offer>","listingTitle":"Scientific Calculator","status":"pending"}]` |
| GET `/api/offers/:id` | Buyer or seller reads the offer | `/api/offers/<offer>` | `{"_id":"<offer>","offerAmountEgp":590,"status":"pending"}` |
| POST `/api/offers` | Student sends an offer to another student | `{"listingId":"<listing>","offerAmountEgp":590,"message":"Can we meet by the library?"}` | 201 `{"_id":"<offer>","askingPrice":680,"listingNotified":true,"status":"pending"}` |
| PATCH `/api/offers/:id` | Buyer edits a pending offer. Seller accepts or declines it | `{"offerAmountEgp":615}` or `{"status":"accepted"}` | `{"_id":"<offer>","status":"accepted","buyerNotification":"sent"}` |
| POST `/api/offers/:id/retry-notification` | Buyer retries new-offer delivery | Bearer token | `{"_id":"<offer>","listingNotified":true}` |
| DELETE `/api/offers/:id` | Buyer withdraws a pending offer | Bearer token | `{"id":"<offer>"}` |

The Offers database enforces one pending offer per buyer per listing and at most one accepted offer per listing. Acceptance records the decision. The seller marks the item sold when the exchange is complete, and can decline other pending offers. An unavailable or sold listing cannot be used for a new offer or acceptance.

### Seller Reviews

| Method and path | Access and purpose | Request example | Success data example |
| --- | --- | --- | --- |
| GET `/api/reviews` | Public reviews for one seller | `?sellerId=<seller>` | `[{"_id":"<review>","rating":4,"comment":"Matched the description."}]` |
| GET `/api/reviews/seller/:sellerId/rating` | Public average and count | `/api/reviews/seller/<seller>/rating` | `{"averageRating":4,"count":1}` |
| GET `/api/reviews/:id` | Public review details | `/api/reviews/<review>` | `{"_id":"<review>","rating":4}` |
| POST `/api/reviews` | Buyer reviews the seller of an accepted offer | `{"offerId":"<offer>","rating":4,"comment":"Matched the description."}` | 201 `{"_id":"<review>","listingId":"<listing>","sellerId":"<seller>","rating":4}` |
| PATCH `/api/reviews/:id` | Reviewer edits own rating or comment | `{"rating":5}` | `{"_id":"<review>","rating":5}` |
| DELETE `/api/reviews/:id` | Reviewer removes own review | Bearer token | `{"id":"<review>"}` |

A seller with zero reviews returns `{"averageRating":null,"count":0}`. Bad IDs and invalid DTOs return 400. Missing or expired credentials return 401. An ineligible role or unaccepted buyer review returns 403. Missing records and private records outside the caller’s ownership return 404 where applicable. Competing acceptance and duplicate reviews return 409.

## 4. MongoDB Schemas

All documents have `_id`, `createdAt` and `updatedAt`. Cross-service IDs are stored as strings. Snapshots preserve the listing title, asking price, and seller identity as they appeared at offer submission.

| Database / collection | Fields |
| --- | --- |
| `marketplace_listings_db.listings` | `title`, `description`, `category` (Textbooks, Electronics, Supplies), `priceEgp`, `condition` (New, Like new, Good, Fair), `sellerId`, `sellerName`, `status` (available/sold), `offerCount`, `latestOffer` (offerId, offerAmountEgp, receivedAt), `receivedOfferIds` (private deduplication IDs) |
| `marketplace_offers_db.offers` | `listingId`, `listingTitle`, `askingPrice`, `sellerId`, `sellerName`, `buyerId`, `buyerName`, `offerAmountEgp`, `submittedAmountEgp` (immutable event amount), `message`, `status` (pending/accepted/rejected), `listingNotified` |
| `marketplace_reviews_db.sellerreviews` | `listingId`, `listingTitle`, `askingPrice`, `sellerId`, `sellerName`, `reviewerId`, `reviewerName`, `offerId` (unique), `rating` (integer 1–5), `comment` |

## 5. Real-Time Feature

Webhooks deliver new offers from Offers to Listings independently of which students have the dashboard open. Each service keeps its own database and the receiver handles retry delivery using the offer ID.

1. The buyer posts an offer. Offers reads the listing over HTTP, stores a snapshot, then saves the offer.
2. Offers posts the event to `/listings/webhooks/new-offer` with an HMAC-SHA256 signature over the exact JSON bytes, encoded in hex. Listings verifies the signature against the original body.
3. Listings atomically records the ID, updates the latest received offer and increments the historical offer count. Replays do not increment it. Edits and withdrawals leave the original submission activity intact.
4. The seller’s My Offers view refreshes about every 2.5 seconds, showing the incoming offer and updated listing activity. If webhook delivery fails, the offer is kept. The buyer can retry delivery in My Offers or via the retry endpoint.

To test, open the seller’s My Offers in one browser session and submit an offer in another. The offer should appear without reloading, and the seller’s listing should show its new count and latest amount. Send the callback with a missing or wrong signature and expect 401. Replay the original signed body and expect `recorded: false`. To test recovery, give Listings a different webhook secret, send an offer, restore the matching secret and retry from My Offers.

Confirm with the team that Campus Marketplace has the Webhooks slot for the rubric. Teammate confirmation requires the team.

## 6. Next.js Rendering

| Route | Rendering | Reason |
| --- | --- | --- |
| `/marketplace` | ISR, `revalidate = 60` | Cache the public listing catalog and regenerate as available items change. Filters act on the current catalog in the browser. |
| `/marketplace/[id]` | SSR, `force-dynamic` | Load the current item details, seller rating, and reviews at request time. |
| `/marketplace/safety` | SSG, `force-static` | Publish safety and meeting advice that does not depend on accounts or listings. |
| `/marketplace/offers` | CSR, `'use client'` | Load the student’s private inbox after browser sign-in and refresh it while it is open. |

## 7. NestJS Components

Paths are relative to each service directory.

| Component | Listings | Offers | Seller Reviews |
| --- | --- | --- | --- |
| Module | `src/listings/listings.module.ts` | `src/offers/offers.module.ts` | `src/seller-reviews/seller-reviews.module.ts` |
| Controller | `src/listings/listings.controller.ts` | `src/offers/offers.controller.ts` | `src/seller-reviews/seller-reviews.controller.ts` |
| Service | `src/listings/listings.service.ts` | `src/offers/offers.service.ts`, `src/offers/offers-integrations.service.ts` | `src/seller-reviews/seller-reviews.service.ts` |
| DTOs | `src/listings/dto/create-listing.dto.ts`, `update-listing.dto.ts`, `new-offer-event.dto.ts` | `src/offers/dto/create-offer.dto.ts`, `update-offer.dto.ts` | `src/seller-reviews/dto/create-seller-review.dto.ts`, `update-seller-review.dto.ts`, `review-content.dto.ts` |

All three have `src/app.module.ts` for their database connection, `src/configure-app.ts` for the global `ValidationPipe` and response interceptor, `src/common/pipes/parse-object-id.pipe.ts` for MongoDB ID validation, and `src/common/interceptors/transform-response.interceptor.ts` for success envelopes. Authorization uses `src/common/guards/jwt-auth.guard.ts`, `src/common/guards/roles.guard.ts`, and `src/common/decorators/roles.decorator.ts`. Ownership is also enforced by service queries.

## 8. Campus Community Integration

When a seller accepts an offer, Offers posts to `API_GATEWAY_URL/api/messages` and forwards the seller’s bearer token. The request body includes `recipientId` (buyer ID), `content`, `sourceService` and `referenceOfferId`. The request has a three-second timeout. An error returns `buyerNotification: "fallback"` and the acceptance remains visible to the buyer in My Offers.

The Campus Community service is absent from this checkout. Verify that Maya’s Messages service accepts this direct-message contract before the team deploys. The local configuration routes this endpoint to `MESSAGES_SERVICE_URL`.

## 9. Deployment and Environment Variables

The services include Vercel entry points and rewrites matching the existing repository. Online marketplace URLs are pending deployment. Deploy each service from its own root, then set gateway routing variables to the deployed service origins and set the frontend gateway variables before building Next.js.

| Component | Local URL | Online URL |
| --- | --- | --- |
| Dashboard | `http://localhost:3010/marketplace` | Pending |
| API Gateway | `http://localhost:3000` | Set the team gateway origin |
| Auth Service | `http://localhost:3001` | Set the team auth origin |
| Listings | `http://localhost:3301/listings` | Pending |
| Offers | `http://localhost:3302/offers` | Pending |
| Seller Reviews | `http://localhost:3303/reviews` | Pending |
| Community Messages | `http://localhost:3702/messages` | Set Maya’s Messages origin |

| Where configured | Names |
| --- | --- |
| Marketplace services | `MONGO_URI`, `DB_NAME`, `PORT`, `JWT_SECRET`, `CORS_ORIGIN` |
| Listings and Offers | `MARKETPLACE_WEBHOOK_SECRET` |
| Offers | `LISTINGS_SERVICE_URL`, `API_GATEWAY_URL` |
| Seller Reviews | `API_GATEWAY_URL` |
| API Gateway | `AUTH_SERVICE_URL`, `LISTINGS_SERVICE_URL`, `OFFERS_SERVICE_URL`, `SELLER_REVIEWS_SERVICE_URL`, `MESSAGES_SERVICE_URL`, `CORS_ORIGIN`, `PORT` |
| Frontend | `NEXT_PUBLIC_API_GATEWAY_URL`, `API_GATEWAY_URL` |

Use the same JWT secret as Auth, and set the same separate webhook secret in Listings and Offers. Keep real values in the environment. In a shared root `.env`, omit `PORT` and `DB_NAME` so each service uses its own default.

## 10. Local Run and Test Guide

1. Copy the root `.env.example` to `.env`. Set your Atlas connection string, the shared JWT secret, and the shared marketplace webhook secret. Atlas users need permission to read and write their service database and create its indexes.
2. In separate terminals, go to each of `services/auth-service`, `services/api-gateway`, `services/listings-service`, `services/offers-service` and `services/seller-reviews-service`, then run `npm ci` and `npm run start:dev`. For a compiled server, run `npm run build` followed by `npm start`.
3. In `frontend`, copy `.env.example` to `.env.local`, run `npm ci` and `npm run dev`. Open `http://localhost:3010/marketplace`. Use `npm run build` and `npm start` to observe production rendering and the browse cache.
4. Sign in as a seller, use **Sell an item**, and submit a listing. Open its detail link from **My listings** or wait for the browse page to revalidate. Verify category filtering, asking price, condition, and listing status.
5. In a different browser session, sign in as another Student and make an offer. Accept it from the seller inbox, then leave a review from the buyer’s Sent tab. The current rating should appear on the item detail page. Mark the listing sold when the exchange is complete.
6. With Community Messages offline, accept a different offer. Check that the buyer still sees the accepted offer. Repeat with Maya’s service online to verify delivery to the intended buyer.

### Local verification

Production builds passed for the three NestJS services and the Next.js dashboard. Local smoke checks used disposable MongoDB and synthetic student accounts. They covered gateway routing, role and ownership checks, logical database isolation, signed delivery and replay handling, competing offer decisions, review aggregation, and both the success path and timeout fallback with a Community stand-in. A browser run against the production build verified catalog filtering, offer submission, seller inbox refresh without a page reload, and declining an offer.

#### Browse items

![Marketplace catalog with three sample items and category filters](docs/marketplace/browse.png)

#### Listing details

![Calculator listing with seller rating and review](docs/marketplace/listing.png)

#### Seller inbox

![Seller inbox showing a new calculator offer and decision buttons](docs/marketplace/offers.png)

#### Campus safety

![Buying and selling safety tips and suggested meetup spots](docs/marketplace/safety.png)
