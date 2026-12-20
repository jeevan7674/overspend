-- Overspend database schema for Supabase (PostgreSQL).
-- Run this once in the Supabase SQL Editor before deploying with
-- SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set.
--
-- Row Level Security is enabled with NO public policies, so only the
-- server-side service role key can read or write rows. Public share pages
-- (/report/[id]) read via the server and strip all PII before rendering.

create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  lines jsonb not null,
  current_monthly numeric not null,
  optimised_monthly numeric not null,
  monthly_saving numeric not null,
  annual_saving numeric not null,
  prices_checked_on text not null
);

create table if not exists public.leads (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  email text not null,
  company text,
  kind text not null check (kind in ('report_link', 'meterline_cta', 'price_drop_alert')),
  report_id text references public.reports(id) on delete set null,
  monthly_saving numeric not null,
  annual_saving numeric not null,
  ip_hash text
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_report_id_idx on public.leads (report_id);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
