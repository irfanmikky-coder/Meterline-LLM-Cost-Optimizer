-- Run this in Supabase SQL Editor to create the reports table
create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  email text not null,
  company_name text,
  role text,
  spend_band text,
  workloads jsonb not null,
  report jsonb not null
);

create index if not exists idx_reports_created_at
  on public.reports (created_at desc);

-- Enable Row Level Security and revoke direct anon/authenticated access;
-- backend uses service_role key only.
alter table public.reports enable row level security;
revoke all on table public.reports from anon, authenticated;
