# Kazana API (Node + Express + PostgreSQL + M-PESA)

## Setup
1. Install Node 20+ and PostgreSQL, then create a database: `createdb kazana`
2. `cp .env.example .env` and fill it in (DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD)
3. `npm install`
4. `npm run db:init` (creates tables) then `npm run seed` (admin account + 10 starter products)
5. `npm run dev` -> http://localhost:4000/api/health

## M-PESA (Daraja sandbox)
1. Create an app at developer.safaricom.co.ke, copy the Consumer Key/Secret and the Lipa Na M-Pesa passkey into `.env`.
2. Safaricom must reach your callback over HTTPS: run `ngrok http 4000` and put the https URL in `PUBLIC_URL`.
3. Place an order with `"pay":"mpesa"`. The customer gets an STK prompt; the callback marks the order `paid` and `Confirmed`.
Without credentials the order is still saved and the response says the prompt did not start (customer can retry).

## Endpoints
Public
- GET  /api/products, /api/products/:id
- GET  /api/zones
- POST /api/orders  `{name,phone,email?,zone,addr,pay:"mpesa"|"cod",alert?,items:[{id,s,q}]}`
- POST /api/orders/:no/retry-payment `{phone}`
- GET  /api/orders/track?no=KZ-1001&phone=0712345678
- POST /api/inquiries `{name,phone,msg}`   POST /api/alerts `{name,phone,channel}`
- POST /api/mpesa/callback/:secret (Safaricom only)

Admin (send `Authorization: Bearer <token>`)
- POST /api/auth/login `{email,password}` -> `{token}`
- GET/POST /api/admin/products, PUT/DELETE /api/admin/products/:id, PATCH /api/admin/products/:id/hot `{hot,off?}`
- GET /api/admin/orders, PATCH /api/admin/orders/:id/status `{status}`
- GET /api/admin/inquiries, /alerts, /stats

## Quick test
curl -s localhost:4000/api/products | head -c 300
curl -s -XPOST localhost:4000/api/auth/login -H 'content-type: application/json' -d '{"email":"admin@kazana.co.ke","password":"ChangeMe123!"}'
curl -s -XPOST localhost:4000/api/orders -H 'content-type: application/json' -d '{"name":"Test User","phone":"0712345678","zone":"Nairobi CBD","addr":"Moi Ave","pay":"cod","items":[{"id":1,"s":"6x6","q":1}]}'

## Security notes
- Prices and delivery fees are recalculated on the server; the browser total is never trusted.
- Change JWT_SECRET, the admin password and MPESA_CALLBACK_SECRET before going live, and serve over HTTPS.
- Product images: `image_url` exists in the schema; wire up uploads (e.g. Cloudinary) next.
