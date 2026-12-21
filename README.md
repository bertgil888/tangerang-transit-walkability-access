# Greater Tangerang Transit Walkability Access

An interactive full-stack geospatial web application that analyzes pedestrian accessibility to public transit across Greater Tangerang (*Kota Tangerang*, *Kota Tangerang Selatan*, and *Kabupaten Tangerang*). Using **5- and 10-minute network walksheds**, the app estimates how many residents live within walking distance of transit stops and identifies the largest coverage gaps ("transit deserts").

---

## Tech Stack

- **Frontend:** Next.js (App Router), React, D3.js
- **Backend / API:** Next.js API Routes hosted on Vercel
- **Database:** PostgreSQL with PostGIS on Supabase

## Project Structure

- `src/app/` — Next.js App Router pages and API route handlers
- `src/components/` — Interactive D3 map visualization and UI components
- `src/lib/` — Server-side Supabase client helpers
- `supabase/schema.sql` — Database schema, PostGIS geometry tables, and RPC functions
- `scripts/seed.mjs` — Database seeding script for loading `data/D.json`

---

## Local Setup

### 1. Configure the Database (Supabase)

1. Open your Supabase dashboard, navigate to **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**.
2. Go to **Project Settings → API** and copy your **Project URL** and **`service_role` (secret) key**.
3. Click **Connect** and copy the **Session pooler** connection string (recommended for IPv4 compatibility).

### 2. Install Dependencies & Seed Data

```bash
npm install
cp .env.example .env.local     # Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL, ADMIN_SECRET
npm run seed                   # Loads data/D.json into Supabase (requires Node 20.6+)
npm run dev                    # Starts local server at http://localhost:3000
