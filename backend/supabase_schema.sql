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

-- Enable Row Level Security; backend uses service_role key only
alter table public.reports enable row level security;
