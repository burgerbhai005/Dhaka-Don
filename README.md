# DHAKA-DON

A Phase 1 low-poly, third-person Dhaka street-life game built with React, Vite, TypeScript, Three.js, and React Three Fiber.

## Run locally

```sh
npm install
npm run dev
```

## Controls

- **WASD / arrow keys** — move
- **Right-click + drag** — orbit the camera
- **E** — enter / exit a ride
- **V** — cycle rickshaw, CNG, leguna, local bus, and motorbike
- **Left click / F** — punch and kick combo (click an NPC to target)
- **H** — horn / bell
- **R** — cycle Dhaka FM beat presets while driving
- **T** — Tong-er Dokan dialogue

The world includes connected Puran Dhaka, Mohammadpur, and Dhanmondi districts, Bangla signboards and tea stalls, a status HUD, dialogue and language toggles, and a local save. If Supabase is configured, saves also attempt to sync with `player_profiles`.

### Supabase (optional)

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in a local `.env` file to enable the Supabase client. Without them, gameplay saves remain in browser `localStorage`.

## Production build

```sh
npm run build
```
