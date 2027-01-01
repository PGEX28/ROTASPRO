-- Marketing consent history for email marketing opt-in and revocation.
-- No consent is inferred for existing accounts.

create table public.marketing_consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null default 'email' check (channel = 'email'),
  purpose text not null default 'product_marketing' check (purpose = 'product_marketing'),
  action text not null check (action in ('subscribed', 'unsubscribed')),
  consent_text_version text not null,
  source text not null check (source in ('signup', 'account_settings')),
  created_at timestamptz not null default now()
);

create index marketing_consent_events_user_created_idx
  on public.marketing_consent_events (user_id, created_at desc);

alter table public.marketing_consent_events enable row level security;

-- Explicit grants are required for new public-schema tables.
revoke all on table public.marketing_consent_events from anon, authenticated;
grant select, insert on table public.marketing_consent_events to authenticated;
grant all on table public.marketing_consent_events to service_role;

create policy "Users can read their own marketing consent history"
  on public.marketing_consent_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can record their own marketing consent"
  on public.marketing_consent_events
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
