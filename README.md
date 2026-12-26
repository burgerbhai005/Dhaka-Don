# DHAKA-DON

A low-poly, first-person/third-person Dhaka street-life game built with React, Vite, TypeScript, Three.js, and React Three Fiber.

## Run locally

```sh
npm install
npm run dev
```

## Controls

- **WASD / arrow keys** — move
- **Click + drag (left or right mouse button)** — orbit the camera
- **E** — enter / exit a ride
- **V** — toggle first-person / third-person camera
- **B** — cycle rickshaw, CNG, leguna, local bus, and motorbike
- **Left click / F** — punch and kick combo (click an NPC to target)
- **H** — horn / bell
- **R** — cycle Dhaka FM beat presets plus Radio Off while driving
- **N** — cycle day, golden-hour evening, and night
- **T** — Tong-er Dokan dialogue

The world includes connected Puran Dhaka, Mohammadpur, and Dhanmondi districts, Bangla signboards and tea stalls, a status HUD, dialogue and language toggles, and a local save. If Supabase is configured, saves also attempt to sync with `player_profiles`.

### Supabase (optional)

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in a local `.env` file to enable the Supabase client. Without them, gameplay saves remain in browser `localStorage` and dialogue uses the bundled JSON. With Supabase enabled, the public `dialogues` table is loaded on startup; rows replace bundled lines for their matching event/mode while missing groups continue to use JSON defaults.

## Production build

```sh
npm run build
```

## Cloudflare Workers with Static Assets (alternative deployment)

The Vite build emits the root app and four named HTML pages into `dist/`. A module Worker handles `/api/admin-config`; all other requests use the Workers Static Assets binding. The existing Vercel `api/admin-config.ts` adapter remains in place for Vercel deployments.

Local Worker development:

```sh
cp .dev.vars.example .dev.vars
# Put the Supabase project URL and public anon/publishable key in .dev.vars.
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local for the browser build.
npm run dev:worker
```

Preview Worker and (only after approval) default Worker deployment:

```sh
npm run deploy:worker:preview
npm run deploy:worker
```

`wrangler.jsonc` points Static Assets at `./dist`, routes `/api/*` through the Worker first, and preserves explicit `.html` URLs. Configure `SUPABASE_URL` and `SUPABASE_ANON_KEY` as Worker runtime variables, and `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` as build-time variables in Cloudflare Workers Builds. These are public URL/anon values only; never configure a Supabase secret/service-role key in `VITE_*` variables or this read-only API. For local runtime values, copy `.dev.vars.example` to `.dev.vars`; `.dev.vars` is gitignored.

Update the Supabase Auth Site URL and allowed redirect URLs to include the Cloudflare hostname before testing Dashboard sign-in. The Dashboard still writes through Supabase Auth and database RLS; audio remains in Supabase Storage. Cloudflare does not replace those services.
