-- Migration 0052: login links that last 7 days
--
-- The welcome email after a challenge sign-up (and a coach invite) carries
-- a link that signs the person in and lets them choose a password. Until
-- now that was a Supabase recovery token, which dies after 24 hours at
-- most. The challenge gives people 48 hours to get ready, so anyone who
-- opened the email on Day 1 found a dead link.
--
-- Now the email carries our own token instead, good for 7 days and
-- spent once. When the person taps Continue, the server marks it used
-- and only then makes a fresh Supabase token and signs them in with it
-- (app/auth/confirm/actions.js, lib/loginLinks.js).
--
-- Only a SHA-256 hash of the token is stored, so this table alone can't
-- be used to sign anyone in. RLS is on with no policies: only the
-- service role (the server) can read or write it.
--
-- Run in the Supabase SQL Editor. Safe to re-run.

create table if not exists public.login_links (
  token_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);

create index if not exists login_links_user_id_idx on public.login_links (user_id);

alter table public.login_links enable row level security;
revoke all on public.login_links from anon, authenticated;
