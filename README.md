# Walking to transit in Greater Tangerang — Next.js + Supabase

Next.js (App Router) + D3 front end, API routes on Vercel, PostGIS on Supabase.

## 1. Database (Supabase)
1. Supabase dashboard > SQL Editor > paste and run `supabase/schema.sql`.
2. Settings > API: copy the project URL and the service_role (or secret) key.
3. Connect > "Session pooler": copy the connection string (works over IPv4).

## 2. Load the data
```bash
npm install
cp .env.example .env.local     # fill in the four values
npm run seed                   # loads data/D.json into Supabase (Node 20.6+)
npm run dev                    # http://localhost:3000
```

## 3. Deploy on Vercel
Push this folder to GitHub, import it on Vercel (framework: Next.js), and add
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET` as environment variables.
`DATABASE_URL` is only for seeding and is not needed on Vercel.

## API
- `GET /api/map` — all layers (villages, stops, walksheds, boundaries, labels)
- `GET /api/summary` — totals, walkshed areas, six largest gaps (5 and 10 min)
- `POST /api/recompute` (header `x-admin-secret`) — recalculates village coverage from the stored walksheds

Responses are cached at Vercel's edge for an hour; after editing data, allow up to that long or redeploy.

Keep the service-role key server-side only: never prefix it with `NEXT_PUBLIC_`.
