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
