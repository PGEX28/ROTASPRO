-- Credit deduction monitoring.
-- Internal table is intentionally not exposed to browser roles or the Data API.
create table if not exists public.credit_processing_audit (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  status text not null default 'pending'
    check (status in ('pending', 'deducted', 'failed')),
  failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

create index if not exists credit_processing_audit_status_created_idx
  on public.credit_processing_audit (status, created_at desc);

alter table public.credit_processing_audit enable row level security;

revoke all on table public.credit_processing_audit from anon, authenticated;
grant all on table public.credit_processing_audit to service_role;

-- Use narrowly granted RPCs so the internal table does not need Data API exposure.
create or replace function public.record_credit_processing_attempt(
  p_user_id uuid,
  p_request_id uuid
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.credit_processing_audit (user_id, request_id, status, failure_code)
  values (p_user_id, p_request_id, 'pending', null)
  on conflict (user_id, request_id) do nothing;
$$;

create or replace function public.set_credit_processing_audit_status(
  p_user_id uuid,
  p_request_id uuid,
  p_status text,
  p_failure_code text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.credit_processing_audit
     set status = p_status,
         failure_code = p_failure_code,
         updated_at = now()
   where user_id = p_user_id
     and request_id = p_request_id;
$$;

create or replace function public.get_credit_processing_audit(p_limit integer default 100)
returns table (
  user_id uuid,
  request_id uuid,
  status text,
  failure_code text,
  created_at timestamptz,
  updated_at timestamptz,
  debit_confirmed boolean
)
language sql
security invoker
set search_path = ''
as $$
  select
    a.user_id,
    a.request_id,
    a.status,
    a.failure_code,
    a.created_at,
    a.updated_at,
    exists (
      select 1
        from public.credit_deduction_requests d
       where d.user_id = a.user_id
         and d.request_id = a.request_id
    ) as debit_confirmed
  from public.credit_processing_audit a
  order by a.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 100);
$$;

-- New PostgreSQL functions grant EXECUTE to PUBLIC by default; restrict every RPC.
revoke all on function public.record_credit_processing_attempt(uuid, uuid) from public, anon, authenticated;
revoke all on function public.set_credit_processing_audit_status(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.get_credit_processing_audit(integer) from public, anon, authenticated;

grant execute on function public.record_credit_processing_attempt(uuid, uuid) to service_role;
grant execute on function public.set_credit_processing_audit_status(uuid, uuid, text, text) to service_role;
grant execute on function public.get_credit_processing_audit(integer) to service_role;

comment on table public.credit_processing_audit is
  'Server-only audit trail for processing attempts and credit deduction outcomes. Never authorizes automatic balance adjustments.';
