-- Secure, idempotent correction-usage telemetry.
-- Apply only after reviewing the Preview branch. This file is not executed by the app.

create table if not exists public.correction_usage_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  correction_id uuid not null references public.address_corrections(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id, correction_id)
);

alter table public.correction_usage_events enable row level security;

revoke all on table public.correction_usage_events from public, anon, authenticated;
grant select, insert, update, delete on table public.correction_usage_events to service_role;

create or replace function public.record_correction_usage_once(
  p_user_id uuid,
  p_request_id uuid,
  p_correction_ids uuid[]
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_recorded integer := 0;
begin
  if p_user_id is null or p_request_id is null then
    raise exception 'User identity and processing request are required';
  end if;

  if p_correction_ids is null or pg_catalog.cardinality(p_correction_ids) = 0 then
    return 0;
  end if;

  if pg_catalog.cardinality(p_correction_ids) > 500 then
    raise exception 'Too many correction IDs';
  end if;

  -- A telemetry event is accepted only for a request that successfully
  -- passed deduct_credit_once. That function inserts this row atomically
  -- with the credit deduction, so failed deductions leave no usable request.
  if not exists (
    select 1
    from public.credit_deduction_requests r
    where r.user_id = p_user_id
      and r.request_id = p_request_id
  ) then
    raise exception 'A confirmed credit deduction is required';
  end if;

  with eligible as (
    select distinct c.id
    from public.address_corrections c
    where c.id = any(p_correction_ids)
      and c.is_active is true
      and coalesce(c.blacklisted, false) is false
  ),
  inserted as (
    insert into public.correction_usage_events (user_id, request_id, correction_id)
    select p_user_id, p_request_id, e.id
    from eligible e
    on conflict (user_id, request_id, correction_id) do nothing
    returning correction_id
  ),
  updated as (
    update public.address_corrections c
       set usage_count = coalesce(c.usage_count, 0) + 1,
           last_used_at = pg_catalog.now()
      from inserted i
     where c.id = i.correction_id
    returning c.id
  )
  select pg_catalog.count(*)::integer
    into v_recorded
    from updated;

  return v_recorded;
end;
$function$;

-- Remove the old broadly executable counter RPC. The new function is
-- callable only by the server-side service role.
revoke all on function public.increment_corrections_usage(uuid[]) from public, anon, authenticated;
grant execute on function public.increment_corrections_usage(uuid[]) to service_role;

revoke all on function public.record_correction_usage_once(uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.record_correction_usage_once(uuid, uuid, uuid[]) to service_role;
