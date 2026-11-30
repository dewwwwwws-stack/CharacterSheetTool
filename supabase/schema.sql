-- ═══════════════════════════════════════════════════════════════════════
-- Character Sheet - group database
--
-- Run this whole file once in your Supabase project:
--   Dashboard > SQL Editor > New query > paste > Run.
-- Running it again is safe: it only adds what is missing and replaces the
-- functions with their latest versions. Your characters are kept.
--
-- What it sets up
--   sheet_files     every character and shared file (JSON), readable by
--                   anyone who has the group's invite link
--   sheet_secrets   PIN hashes, never readable from the browser
--   sheet_pin_fails recent wrong PINs, for the lockout
--   rolls           the dice roller's shared roll history
--   sheet-images    a public storage bucket for tokens and item pictures
--
-- Who may change what (checked here, on the server, for every save)
--   a character file      its own PIN or the DM PIN
--   a new character       anyone with the link (it starts with its own PIN)
--   chars/_dm.json        the DM PIN (the first DM PIN entered claims it)
--   other shared files    the DM PIN or any character's PIN in the group
-- After 10 wrong PINs for the same thing in 15 minutes, further tries are
-- refused for the rest of those 15 minutes.
--
-- Known limit: pictures in the sheet-images bucket can be replaced by
-- anyone who has the invite link (uploads are size- and type-limited).
-- ═══════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;

-- ── tables ─────────────────────────────────────────────────────────────
create table if not exists public.sheet_files (
  path       text primary key,
  content    jsonb not null,
  version    text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.sheet_secrets (
  key      text primary key,          -- 'dm', or a character file's path
  pin_hash text not null              -- bcrypt of the browser's PIN hash
);

create table if not exists public.sheet_pin_fails (
  key text not null,
  at  timestamptz not null default now()
);
create index if not exists sheet_pin_fails_key_at on public.sheet_pin_fails (key, at);

alter table public.sheet_files     enable row level security;
alter table public.sheet_secrets   enable row level security;
alter table public.sheet_pin_fails enable row level security;

-- Reading files is open to the link holders; nothing else is.
drop policy if exists "sheet files readable" on public.sheet_files;
create policy "sheet files readable" on public.sheet_files for select to anon, authenticated using (true);
-- (no insert/update/delete policies: writes only go through the functions below)
revoke insert, update, delete, truncate on public.sheet_files from anon, authenticated;
revoke all on public.sheet_secrets, public.sheet_pin_fails from anon, authenticated;

-- ── helpers (not callable from the browser) ────────────────────────────
create or replace function public._sheet_secret_key(p_path text)
returns text language sql immutable as $$
  select case when p_path = 'chars/_dm.json' then 'dm' else p_path end
$$;

create or replace function public._sheet_is_char(p_path text)
returns boolean language sql immutable as $$
  select p_path ~ '^chars/[^_/][^/]*\.json$'
$$;

-- raise 429 when a key has had too many wrong PINs lately
create or replace function public._sheet_lockout(p_key text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from sheet_pin_fails where at < now() - interval '1 day';
  if (select count(*) from sheet_pin_fails where key = p_key and at > now() - interval '15 minutes') >= 10 then
    raise exception 'Too many wrong PINs. Try again in 15 minutes.' using errcode = 'PT429';
  end if;
end $$;

-- does any of the given PIN hashes open this secret?
create or replace function public._sheet_pin_matches(p_key text, p_pins text[])
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from sheet_secrets s, unnest(coalesce(p_pins, '{}')) as p(pin)
    where s.key = p_key and length(p.pin) between 8 and 200 and s.pin_hash = crypt(p.pin, s.pin_hash)
  )
$$;

create or replace function public._sheet_any_member(p_pins text[])
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from sheet_secrets s, unnest(coalesce(p_pins, '{}')) as p(pin)
    where length(p.pin) between 8 and 200 and s.pin_hash = crypt(p.pin, s.pin_hash)
  )
$$;

create or replace function public._sheet_set_secret(p_key text, p_pin text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare cur text;
begin
  if p_pin is null or length(p_pin) not between 8 and 200 then return; end if;
  select pin_hash into cur from sheet_secrets where key = p_key;
  if cur is not null and cur = crypt(p_pin, cur) then return; end if;   -- unchanged
  insert into sheet_secrets (key, pin_hash) values (p_key, crypt(p_pin, gen_salt('bf', 8)))
  on conflict (key) do update set pin_hash = excluded.pin_hash;
end $$;

-- ── the browser's entry points ─────────────────────────────────────────

-- Save a file. p_expected is the version the browser started from (null for
-- a new file). Returns {"version": ...}, or {"error": 403|429, "message": ...}
-- when the PIN is wrong (returned rather than raised, so the wrong try is
-- still counted for the lockout). Raised errors: 409 changed elsewhere,
-- 400 bad request, 413 too large.
drop function if exists public.sheet_write(text, jsonb, text, text[]);
create or replace function public.sheet_write(p_path text, p_content jsonb, p_expected text, p_pins text[])
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  cur_version text;
  is_char boolean := _sheet_is_char(p_path);
  skey text := _sheet_secret_key(p_path);
  allowed boolean := false;
  fkey text;
  new_pin text;
  v text;
begin
  if p_path is null or p_path !~ '^[A-Za-z0-9_][A-Za-z0-9_./ -]*$' or p_path like '%..%' or length(p_path) > 300 then
    raise exception 'Bad file name' using errcode = 'PT400';
  end if;
  if p_content is null or jsonb_typeof(p_content) <> 'object' then
    raise exception 'A file must hold a JSON object' using errcode = 'PT400';
  end if;
  if pg_column_size(p_content) > 5000000 then
    raise exception 'File too large' using errcode = 'PT413';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_path));
  select version into cur_version from sheet_files where path = p_path;

  -- while locked out, no PIN is tried at all (not even a right one), so
  -- guessing gains nothing
  fkey := case when is_char or p_path = 'chars/_dm.json' then skey else 'group' end;
  if coalesce(array_length(p_pins, 1), 0) > 0
     and (select count(*) from sheet_pin_fails where key = fkey and at > now() - interval '15 minutes') >= 10 then
    return jsonb_build_object('error', 429, 'message', 'Too many wrong PINs. Try again in 15 minutes.');
  end if;

  -- who may write it
  if p_path = 'chars/_dm.json' then
    allowed := _sheet_pin_matches('dm', p_pins)
            or not exists (select 1 from sheet_secrets where key = 'dm');     -- first DM PIN claims it
    if allowed and not exists (select 1 from sheet_secrets where key = 'dm') and not (p_content ? 'pinHash') then
      raise exception 'Set a DM PIN first' using errcode = 'PT403';
    end if;
  elsif is_char then
    allowed := cur_version is null                                          -- a new character
            or _sheet_pin_matches(skey, p_pins) or _sheet_pin_matches('dm', p_pins);
  else
    allowed := _sheet_pin_matches('dm', p_pins) or _sheet_any_member(p_pins);
  end if;

  if not allowed then
    if coalesce(array_length(p_pins, 1), 0) > 0 then insert into sheet_pin_fails (key) values (fkey); end if;
    return jsonb_build_object('error', 403, 'message', 'Not allowed: unlock this character (or the DM panel) with its PIN first');
  end if;

  -- has someone else saved in between?
  if cur_version is distinct from p_expected then
    raise exception 'Changed elsewhere - reload and try again' using errcode = 'PT409';
  end if;

  -- PIN hashes never stay in the readable file
  if p_content ? 'pinHash' then
    new_pin := p_content ->> 'pinHash';
    p_content := p_content - 'pinHash';
    if is_char or p_path = 'chars/_dm.json' then perform _sheet_set_secret(skey, new_pin); end if;
  end if;

  v := encode(gen_random_bytes(12), 'hex');
  insert into sheet_files (path, content, version, updated_at) values (p_path, p_content, v, now())
  on conflict (path) do update set content = excluded.content, version = excluded.version, updated_at = now();
  return jsonb_build_object('version', v);
end $$;

-- Delete a file: its own PIN (characters) or the DM PIN. Returns {"ok": true}
-- or {"error": 403|404|409|429, "message": ...}; wrong PINs count toward the lockout.
drop function if exists public.sheet_delete(text, text, text[]);
create or replace function public.sheet_delete(p_path text, p_expected text, p_pins text[])
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare cur_version text; skey text := _sheet_secret_key(p_path);
  fkey text := case when _sheet_is_char(p_path) or p_path = 'chars/_dm.json' then _sheet_secret_key(p_path) else 'group' end;
begin
  perform pg_advisory_xact_lock(hashtext(p_path));
  if (select count(*) from sheet_pin_fails where key = fkey and at > now() - interval '15 minutes') >= 10 then
    return jsonb_build_object('error', 429, 'message', 'Too many wrong PINs. Try again in 15 minutes.');
  end if;
  if not (_sheet_pin_matches('dm', p_pins) or (_sheet_is_char(p_path) and _sheet_pin_matches(skey, p_pins))) then
    if coalesce(array_length(p_pins, 1), 0) > 0 then insert into sheet_pin_fails (key) values (fkey); end if;
    return jsonb_build_object('error', 403, 'message', 'Not allowed: the DM PIN (or this character''s PIN) is needed');
  end if;
  select version into cur_version from sheet_files where path = p_path;
  if cur_version is null then return jsonb_build_object('error', 404, 'message', 'Not found'); end if;
  if p_expected is not null and p_expected <> cur_version then
    return jsonb_build_object('error', 409, 'message', 'Changed elsewhere - reload and try again');
  end if;
  delete from sheet_files where path = p_path;
  if _sheet_is_char(p_path) then delete from sheet_secrets where key = skey; end if;
  return jsonb_build_object('ok', true);
end $$;

-- Check a PIN (login, DM panel). True or false; 429 when locked out.
create or replace function public.sheet_check_pin(p_path text, p_hash text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare skey text := _sheet_secret_key(p_path); ok boolean;
begin
  perform _sheet_lockout(skey);
  ok := _sheet_pin_matches(skey, array[p_hash]);
  if not ok then insert into sheet_pin_fails (key) values (skey); end if;
  return ok;
end $$;

-- Used by the sheet's "Connect" button to confirm the setup ran.
create or replace function public.sheet_info()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'schema', 1,
    'characters', (select count(*) from sheet_files where _sheet_is_char(path)),
    'dm_pin_set', exists (select 1 from sheet_secrets where key = 'dm'))
$$;

revoke all on function public._sheet_secret_key(text), public._sheet_is_char(text), public._sheet_lockout(text),
  public._sheet_pin_matches(text, text[]), public._sheet_any_member(text[]), public._sheet_set_secret(text, text) from public, anon, authenticated;
grant execute on function public.sheet_write(text, jsonb, text, text[]), public.sheet_delete(text, text, text[]),
  public.sheet_check_pin(text, text), public.sheet_info() to anon, authenticated;

-- ── dice roller: shared roll history ───────────────────────────────────
create table if not exists public.rolls (
  id uuid primary key,
  campaign text not null default '',
  char_id text,
  who text not null,
  label text,
  expr text,
  kind text,
  total integer,
  detail text,
  crit text,
  at timestamptz not null default now()
);
create index if not exists rolls_campaign_at on public.rolls (campaign, at desc);
alter table public.rolls enable row level security;
drop policy if exists "rolls read" on public.rolls;
drop policy if exists "rolls add" on public.rolls;
drop policy if exists "rolls remove" on public.rolls;
create policy "rolls read" on public.rolls for select to anon using (true);
create policy "rolls add" on public.rolls for insert to anon with check (true);
create policy "rolls remove" on public.rolls for delete to anon using (true);

-- ── pictures: public bucket, small images only ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sheet-images', 'sheet-images', true, 2097152,
        array['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "sheet images read" on storage.objects;
drop policy if exists "sheet images add" on storage.objects;
drop policy if exists "sheet images replace" on storage.objects;
create policy "sheet images read" on storage.objects for select to anon
  using (bucket_id = 'sheet-images');
create policy "sheet images add" on storage.objects for insert to anon
  with check (bucket_id = 'sheet-images' and (storage.foldername(name))[1] in ('tokens', 'item-images', 'summon-images', 'templates'));
create policy "sheet images replace" on storage.objects for update to anon
  using (bucket_id = 'sheet-images')
  with check (bucket_id = 'sheet-images' and (storage.foldername(name))[1] in ('tokens', 'item-images', 'summon-images', 'templates'));
