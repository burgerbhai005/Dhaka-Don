# শেষ প্রহর: ঢাকা — Game & Control Center

## Start the game / dashboard
- Open `zombie-bangla.html` to play. Existing player progress remains in its existing `sp-*` LocalStorage keys; admin configuration is stored separately.
- Open `admin-dashboard.html` (Vite/Vercel build) for the new dashboard. `game-admin.html` and `mission-audio-admin.html` remain available as legacy panels.
- Admin sign-in requires a Supabase Auth user AND a matching row in `public.game_admin_users`. Provision Auth users yourself in Supabase, then add their UUID using the SQL Editor. No password is embedded in the client.
- Set only the Supabase project URL and publishable/anon key as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Never put a service-role/secret key in Vite variables, HTML, JavaScript, or a public deployment.

## Deploy/setup checklist
1. For Vercel, configure Preview and Production with the project URL and publishable/anon key only. For Cloudflare Workers, configure runtime `SUPABASE_URL` / `SUPABASE_ANON_KEY` and build-time `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; use `.dev.vars` locally. Never expose a service-role/secret key in browser or Vite variables.
2. Apply `supabase/migrations/20261226000100_game_admin_control_center.sql` to the intended database. The migration creates `game_admin_users`, `game_admin_config`, admin membership checks, RLS rules, and the public-read/admin-write audio bucket.
3. Create/provision an Auth admin account, then insert its `auth.users.id` into `public.game_admin_users` from a trusted SQL console.
4. Verify signup is closed or tightly controlled before public launch; confirm Auth Site URL and Redirect URLs include the actual admin host.
5. Upload audio from an authenticated admin session. Files are limited to 30 MB and validated as audio; audio is stored in Supabase Storage, never LocalStorage. Public game playback requires the audio bucket to be public by design.

## Use the dashboard
- Edit the desired section, inspect the preview, and Save configuration. Save writes cloud config only after Supabase Auth plus database RLS authorize the account.
- Mission IDs are stable identities. Reordering the sequence is intended to retain existing campaign progress; the runtime campaign bridge maps existing mission IDs onto existing campaign slots. New mission logic beyond the legacy campaign is data-only until game mechanics are implemented.
- Audio slots accept HTTPS URLs or Storage uploads. Use Preview to check browser playback. Failed/unavailable URLs should fall back to the built-in soundtrack; browser autoplay policies may require a click.
- Import validates JSON before loading a draft. Export downloads admin config; it does not export/modify player progress.
- Apply to this browser is a local compatibility bridge; Save to cloud is the published config path.

## Smoke test checklist
- [ ] `npm run build` succeeds (TypeScript checking remains enabled).
- [ ] Unauthenticated dashboard sees sign-in; provisioned admin can sign in, load config, save, and log out.
- [ ] Non-admin authenticated account cannot write config or upload/delete audio (RLS).
- [ ] Create/edit/delete mission draft, reorder sequence, and verify previous/next IDs.
- [ ] Upload/preview audio, save, reload, and verify the saved media URL/path.
- [ ] Public game fetches the published config; API/network/config failure uses legacy/local or built-in defaults.
- [ ] Invalid JSON is rejected without replacing the current draft.
- [ ] Existing player save, `VOICE_DATA`, dialogue, empty-hand start/respawn, yard guard, H horn, J medicine, DOM selectors, and all `sp-*` keys remain intact.
- [ ] Verify mission music priority, dialogue ducking, mobile/desktop layout, and browser autoplay/lock-resume behavior.

## Current implementation limits
The production-like config API exposes only published config reads. Admin writes use Supabase client + RLS, not a privileged API. Runtime integration is partial: controls that are explicitly mapped by the game adapter take effect; arbitrary new mission mechanics and many dashboard fields remain data-only. Test the exact deployed Preview before public use. This document does not claim a complete end-to-end acceptance test.
