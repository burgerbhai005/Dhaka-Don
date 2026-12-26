-- Public game-readable config, admin-only writes, and public-read/admin-write audio.
create table if not exists public.game_admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.game_admin_users enable row level security;
revoke all on public.game_admin_users from anon, authenticated;
grant select on public.game_admin_users to authenticated;
drop policy if exists "admins can read own membership" on public.game_admin_users;
create policy "admins can read own membership" on public.game_admin_users
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_game_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.game_admin_users a where a.user_id = (select auth.uid())); $$;
revoke all on function public.is_game_admin() from public;
grant execute on function public.is_game_admin() to authenticated;

create table if not exists public.game_admin_config (
  id text primary key check (id = 'main'),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.game_admin_config enable row level security;
revoke all on public.game_admin_config from public, anon;
grant select on public.game_admin_config to anon, authenticated;
grant insert, update on public.game_admin_config to authenticated;
drop policy if exists "public reads published game config" on public.game_admin_config;
create policy "public reads published game config" on public.game_admin_config for select to anon, authenticated using (id = 'main');
drop policy if exists "admins insert game config" on public.game_admin_config;
create policy "admins insert game config" on public.game_admin_config for insert to authenticated with check (id = 'main' and public.is_game_admin());
drop policy if exists "admins update game config" on public.game_admin_config;
create policy "admins update game config" on public.game_admin_config for update to authenticated using (id = 'main' and public.is_game_admin()) with check (id = 'main' and public.is_game_admin());
insert into public.game_admin_config (id, config, version) values ('main', '{}'::jsonb, 1) on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dhaka-game-audio','dhaka-game-audio',true,31457280,array['audio/mpeg','audio/mp3','audio/wav','audio/ogg','audio/aac','audio/mp4','audio/webm']::text[])
on conflict (id) do update set public=true, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "public can read game audio" on storage.objects;
create policy "public can read game audio" on storage.objects for select to public using (bucket_id = 'dhaka-game-audio');
drop policy if exists "admins upload game audio" on storage.objects;
create policy "admins upload game audio" on storage.objects for insert to authenticated with check (bucket_id = 'dhaka-game-audio' and public.is_game_admin());
drop policy if exists "admins update game audio" on storage.objects;
create policy "admins update game audio" on storage.objects for update to authenticated using (bucket_id = 'dhaka-game-audio' and public.is_game_admin()) with check (bucket_id = 'dhaka-game-audio' and public.is_game_admin());
drop policy if exists "admins delete game audio" on storage.objects;
create policy "admins delete game audio" on storage.objects for delete to authenticated using (bucket_id = 'dhaka-game-audio' and public.is_game_admin());
