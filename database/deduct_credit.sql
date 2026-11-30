-- Idempotent, server-only credit deduction.
-- The API authenticates the session and passes the verified user ID plus a
-- per-processing request UUID. Repeated calls with the same pair are no-ops.
-- Staged on the isolated security branch; NOT applied to Supabase production.

create table if not exists public.credit_deduction_requests (
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

alter table public.credit_deduction_requests enable row level security;
revoke all on table public.credit_deduction_requests from public, anon, authenticated;
grant insert on table public.credit_deduction_requests to service_role;

-- The function runs as service_role (SECURITY INVOKER), so grant only the
-- table operations required for the debit.
grant select, update on table public.profiles, public.credit_batches to service_role;

create or replace function public.deduct_credit_once(
  user_id_input uuid,
  request_id_input uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_batch_id uuid;
  v_credits integer;
  v_inserted integer;
begin
  if user_id_input is null or request_id_input is null then
    raise exception 'User identity and request ID are required';
  end if;

  insert into public.credit_deduction_requests (user_id, request_id)
  values (user_id_input, request_id_input)
  on conflict (user_id, request_id) do nothing;

  get diagnostics v_inserted = row_count;

  -- A duplicate request means the original debit already committed.
  if v_inserted = 0 then
    return;
  end if;

  -- Preserve FIFO consumption for expiring batches. Do not SKIP LOCKED:
  -- concurrent requests for one user must wait rather than skip a locked batch.
  select id into v_batch_id
    from public.credit_batches
   where user_id = user_id_input
     and credits_remaining > 0
     and expires_at > now()
   order by expires_at asc
   limit 1
   for update;

  if found then
    update public.credit_batches
       set credits_remaining = credits_remaining - 1
     where id = v_batch_id;
  end if;

  -- The profile balance remains the authoritative gate and is updated atomically.
  update public.profiles
     set credits = credits - 1
   where id = user_id_input
     and credits > 0
   returning credits into v_credits;

  if v_credits is null then
    raise exception 'Not enough credits';
  end if;
end;
$$;

revoke all on function public.deduct_credit_once(uuid, uuid) from public, anon, authenticated;
grant execute on function public.deduct_credit_once(uuid, uuid) to service_role;
