-- Einmalig im Supabase SQL Editor ausführen (Projekt -> SQL Editor -> New query -> Run).
-- Legt eine Tabelle an, die pro "Sync-Code" genau einen Datensatz speichert.
--
-- Sicherheitsprinzip: Die Tabelle selbst ist per Row Level Security komplett
-- gesperrt (keine Policy = kein Zugriff). Der einzige Weg an die Daten führt
-- über die zwei Funktionen unten, die den Sync-Code wie ein Passwort prüfen.
-- Nur wer den exakten Code kennt, bekommt die passende Zeile zurück.

create table if not exists public.sync_data (
  sync_code text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.sync_data enable row level security;

-- Kein Zugriff über die normale REST-Tabelle, auch nicht lesend.
revoke all on public.sync_data from anon, authenticated;

create or replace function public.get_sync_data(p_code text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select data from public.sync_data where sync_code = p_code;
$$;

create or replace function public.set_sync_data(p_code text, p_data jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.sync_data (sync_code, data, updated_at)
  values (p_code, p_data, now())
  on conflict (sync_code) do update
    set data = excluded.data, updated_at = now();
$$;

-- Nur diese beiden Funktionen dürfen von der App (anon-Schlüssel) aufgerufen werden.
grant execute on function public.get_sync_data(text) to anon;
grant execute on function public.set_sync_data(text, jsonb) to anon;
