# Book It — web app

The production app (Next.js 16 + Supabase). The clickable prototype stays at the repo root (`../index.html`) and is the spec; see `../BUILD_BRIEF.md`.

## Run it

```bash
npm install
cp .env.local.example .env.local   # then fill in the two Supabase values
npm run dev                        # http://localhost:3000
```

Pages: `/` Home, `/vote`, `/bring`, `/notes`, `/club`, `/profile`, and `/kit` (every component and its hover state, for design QA).

## Supabase (one time)

1. Create a project at supabase.com.
2. Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**.
3. SQL Editor → paste and run `supabase/migrations/0001_init.sql`.
4. Project Settings → API → copy the URL and the publishable (anon) key into `.env.local`.

Home shows "This device is signed in (anonymous user …)" once it works.

## Vercel

Import the repo, set **Root Directory** to `web`, and add the same two environment variables. Pushes to `main` deploy; branches get preview URLs.

## Where things live

- `app/globals.css`: design tokens (top), type scale, app shell, and the Button / Text link / Chip / Avatar / Card styles
- `components/`: `Button`, `TextLink`, `Chip`, `Avatar` (+ `AvatarButton`), `Card`, `AppBar`, `ClubNav` (tab bar on phones, sidebar from 960px), `DeviceProvider` (anonymous sign-in)
- `lib/supabase/`: browser and server clients; `proxy.ts` keeps the session cookie fresh
- `supabase/migrations/`: schema, limits (20 members, 3 clubs, 10 options, one upcoming meeting) and row level security
- `public/assets/`: avatars, covers, illustrations, riso tile, logo (copied from the prototype)
