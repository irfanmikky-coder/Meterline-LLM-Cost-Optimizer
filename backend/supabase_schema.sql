-- Run this in Supabase SQL Editor to create the reports table
create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  email text not null,
  company_name text,
  role text,
  spend_band text,
  request_follow_up boolean not null default false,
  workloads jsonb not null,
  report jsonb not null
);

create index if not exists idx_reports_created_at
  on public.reports (created_at desc);

-- Enable Row Level Security and revoke direct anon/authenticated access;
-- backend uses service_role key only.
alter table public.reports enable row level security;
revoke all on table public.reports from public, anon, authenticated;
alter table public.reports add column if not exists request_follow_up boolean not null default false;


-- Private, explicit price-alert interest. No monitoring or email is run by this table.
create table if not exists public.price_alerts (
  id text primary key,
  created_at timestamptz not null default now(),
  email text not null,
  email_normalized text not null,
  stack_hash text not null,
  workloads jsonb not null,
  unique (email_normalized, stack_hash)
);

create index if not exists idx_price_alerts_created_at
  on public.price_alerts (created_at desc);
alter table public.price_alerts enable row level security;
revoke all on table public.price_alerts from public, anon, authenticated;

-- Atomic daily LLM budget ledger. A reservation is charged before the API call;
-- reconciliation replaces it with the provider-reported (or estimated) actual.
create table if not exists public.daily_llm_spend (
  day_utc date primary key,
  spent_usd numeric(12, 6) not null default 0 check (spent_usd >= 0),
  request_count bigint not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);
alter table public.daily_llm_spend enable row level security;
revoke all on table public.daily_llm_spend from public, anon, authenticated;

create or replace function public.reserve_daily_llm_spend(
  p_day_utc date,
  p_amount_usd numeric,
  p_cap_usd numeric
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer;
begin
  if p_amount_usd <= 0 or p_cap_usd <= 0 or p_cap_usd > 5 or p_amount_usd > p_cap_usd then
    return false;
  end if;
  insert into public.daily_llm_spend (day_utc) values (p_day_utc)
    on conflict (day_utc) do nothing;
  update public.daily_llm_spend
    set spent_usd = spent_usd + p_amount_usd,
        request_count = request_count + 1,
        updated_at = now()
    where day_utc = p_day_utc and spent_usd + p_amount_usd <= p_cap_usd;
  get diagnostics changed = row_count;
  return changed = 1;
end;
$$;

create or replace function public.reconcile_daily_llm_spend(
  p_day_utc date,
  p_reserved_usd numeric,
  p_actual_usd numeric
) returns void
language sql
security definer
set search_path = ''
as $$
  update public.daily_llm_spend
  set spent_usd = greatest(0, spent_usd - greatest(0, p_reserved_usd) + greatest(0, p_actual_usd)),
      updated_at = now()
  where day_utc = p_day_utc;
$$;

revoke all on function public.reserve_daily_llm_spend(date, numeric, numeric) from public, anon, authenticated;
revoke all on function public.reconcile_daily_llm_spend(date, numeric, numeric) from public, anon, authenticated;
grant execute on function public.reserve_daily_llm_spend(date, numeric, numeric) to service_role;
grant execute on function public.reconcile_daily_llm_spend(date, numeric, numeric) to service_role;
