# Food Court · Rawan · Student 1

## 1. Overview

Students browse campus outlets, fill a single-outlet bag and place pickup orders. Checkout records an order without charging a card. A vendor prepares orders for their own outlet. Admins can manage all outlets. The bag is local to the browser and survives refreshes. Orders belong to the signed-in account.

## 2. Architecture

```mermaid
flowchart LR
  UI[Next.js] --> G[API gateway]
  UI -->|Authenticated WebSocket| P[Pickup orders]
  G --> A[Auth]
  G --> O[Outlets]
  G --> M[Menus]
  G --> P
  O --> D1[(food_outlets_db)]
  M --> D2[(food_menus_db)]
  P --> D3[(food_orders_db)]
  P -->|Checkout reads| G
  M -->|Verify owner| G
  O -->|Upcoming events| G
  G --> E[Events]
```

The three databases can share one Atlas cluster. Each process opens one database. All cross-service reads use HTTP through the gateway.

## 3. API endpoints

Use the gateway on port 3000. Send JSON and an Authorization header with a Bearer token for private operations. Successful HTTP responses contain success, service, timestamp and data.

| Method | Gateway path | Access and behavior |
|---|---|---|
| GET | /api/{outlets,menus,orders}/health | Public service health |
| GET | /api/outlets, /api/outlets/:id | Public directory and details |
| GET | /api/outlets/events | Public upcoming events |
| GET | /api/menus?outletId=:id, /api/menus/:id | Public list (filter optional) and details |
| POST | /api/outlets, /api/menus | Vendor/Club Admin or Admin. Creator owns a new outlet. Menu creation checks ownership |
| PATCH, DELETE | /api/outlets/:id, /api/menus/:id | Owning vendor or Admin. Remove menu items before deleting an outlet to avoid orphaned references |
| POST | /api/orders | Student. Submit outletId and items containing itemId and quantity |
| GET | /api/orders, /api/orders/:id | Students see their own, vendors see their outlets, Admin sees all |
| PATCH | /api/orders/:id | Owning vendor or Admin. Body contains the next status |
| DELETE | /api/orders/:id | Student owner or Admin, Pending only |
| GET | /api/orders/:id/status-poll?lastStatus=Preparing | Same read permissions as order details |

Invalid input returns 400, missing credentials 401, insufficient roles 403, missing or hidden orders 404, and conflicts such as closed outlets or skipped stages 409. Checkout fails if required services are unavailable.

## 4. MongoDB schemas

All documents have an ObjectId, createdAt and updatedAt. External IDs are strings.

| Collection | Fields |
|---|---|
| outlets | name, zone, optional building, openHours, cuisineType, isOpen (boolean), ownerUserId from JWT sub |
| menuitems | indexed outletId, name, description, category, priceEgp (up to two decimal places), isAvailable (boolean), prepMinutes (integer) |
| pickuporders | indexed studentId and ownerUserId, outletId, outletName, items array of itemId, itemName, quantity and unitPrice, totalEgp, status |

Checkout fetches the outlet and filtered menu concurrently. It checks availability, computes totals in piastres and saves names and prices with the order. Changes to the catalog cannot rewrite past purchases. Conditional updates match both scope and previous status, preventing skipped or repeated transitions.

## 5. Real-time flow and test steps

The grading sheet asks for distinct methods. Polls already documents long polling, Lost & Found uses short polling and Events uses SSE. Food Court uses WebSockets for a persistent authenticated subscription. Confirm remaining teammates’ choices before submission.

1. Place an order. The browser opens ws://localhost:3103/orders/live and sends a JSON message containing id and token within five seconds. The server verifies the JWT, checks order access and sends the initial order.
2. The server checks the order every second and sends changed states. As the owning vendor, PATCH the order with {"status":"Preparing"}, then Ready, then PickedUp. Watch the tracker update without reloading. The connection ends at pickup.
3. Try jumping from Pending to Ready and expect 409. Verify another student gets 404 when reading the order.
4. Block the socket and refresh. The browser repeats status-poll requests with the last known status. Each waits about 25 seconds or until a change, checking every 450 ms. A stale status returns immediately. Disconnecting stops further checks.

## 6. Next.js rendering

| Route | Method | Reason |
|---|---|---|
| /food-court/info | SSG, force-static | Stable pickup and allergy guidance |
| /food-court | ISR, revalidate 60 | Directory, fastest available preparation and upcoming events |
| /food-court/[outletId] | SSR, force-dynamic | Current prices and availability |
| /food-court/orders | CSR, use client | Browser bag, signed-in checkout and live updates |

## 7. NestJS file map

Under services, use outlets-service/src/outlets, menus-service/src/menus and pickup-orders-service/src/pickup-orders. Each contains its module, controller, service, dto/create-*.dto.ts, dto/update-*.dto.ts and schemas/*.schema.ts.

Each src/app.module.ts selects a database. src/main.ts and src/vercel.ts install ValidationPipe and common/interceptors/transform-response.interceptor.ts. The shared pattern uses common/pipes/parse-object-id.pipe.ts, common/guards/jwt-auth.guard.ts, common/guards/roles.guard.ts and common/decorators/roles.decorator.ts. The persistent socket server runs in pickup-orders-service/src/main.ts.

## 8. Teammate integration

Outlets requests GET /api/events?status=upcoming through API_GATEWAY_URL. The directory links to Events and displays up to three future titles, locations and Cairo times. If Events is offline or takes over three seconds, the endpoint returns an empty list. Test with a future event, then stop Events and repeat GET /api/outlets/events. Ordering remains independent.

## 9. Deployment URLs and environment

No hosted URLs have been provisioned. Local defaults are http://localhost:3010/food-court, gateway http://localhost:3000 and Auth http://localhost:3001.

| Service | PORT | DB_NAME | Gateway variable |
|---|---|---|---|
| outlets-service | 3101 | food_outlets_db | OUTLETS_SERVICE_URL |
| menus-service | 3102 | food_menus_db | MENUS_SERVICE_URL |
| pickup-orders-service | 3103 | food_orders_db | PICKUP_ORDERS_SERVICE_URL |

Copy each .env.example to .env. Set MONGO_URI to the Atlas connection string and keep DB_NAME distinct. Match JWT_SECRET to Auth and replace the development secret before hosting. Set API_GATEWAY_URL for services and server rendering and NEXT_PUBLIC_API_GATEWAY_URL for browsers. Use NEXT_PUBLIC_FOOD_WS_URL=wss://your-orders-host/orders/live for a persistent Node deployment. Allow WebSocket upgrades and HTTP timeouts longer than 25 seconds. Serverless HTTP deployments use polling when the socket URL is omitted outside localhost.

## 10. Local run and test guide

Use Node 22+ and a reachable MongoDB instance. In separate terminals run npm ci and npm run start:dev in services/api-gateway, auth-service, events-service and the three food service directories under services. Run npm ci and npm run dev in frontend. No Docker is required.

Sign in as a vendor through the shared app. Use the returned token in PowerShell to create sample data. These hours and prices are examples.

```powershell
$api = 'http://localhost:3000/api'
$headers = @{Authorization="Bearer $vendorToken"}
$outlet = (Invoke-RestMethod "$api/outlets" -Method Post -Headers $headers -ContentType application/json -Body '{"name":"Campus Cafe","zone":"Courtyard","openHours":"9 am – 4 pm","cuisineType":"Cafe","isOpen":true}').data
$item = @{outletId=$outlet._id; name='Mint tea'; description='Fresh mint'; category='Drinks'; priceEgp=25; prepMinutes=4; isAvailable=$true}
Invoke-RestMethod "$api/menus" -Method Post -Headers $headers -ContentType application/json -Body ($item | ConvertTo-Json)
```

Visit /food-court as a student after the directory refreshes. Add tea, open the bag and place an order. Use the full order ID from the vendor list for each transition in section 5.

```powershell
(Invoke-RestMethod "$api/orders" -Headers $headers).data
Invoke-RestMethod "$api/orders/$orderId" -Method Patch -Headers $headers -ContentType application/json -Body '{"status":"Preparing"}'
```

For offline checks run npm run build in each service and frontend. In services/pickup-orders-service run node --test test/orders.test.cjs after building. These tests mock the database and gateway.
