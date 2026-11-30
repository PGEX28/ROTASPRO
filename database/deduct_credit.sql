-- Secure server-side credit deduction.
-- The browser must not execute this privileged RPC directly.
-- The API route authenticates the session and supplies the user ID from auth.getUser().
-- Staged on the isolated security branch; NOT applied to Supabase production.

create or replace function public.deduct_credit(user_id_input uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_batch_id uuid;
  v_credits integer;
begin
  if user_id_input is null then
    raise exception 'User identity is required';
  end if;

  -- Preserve FIFO consumption for expiring credit batches.
  select id into v_batch_id
    from public.credit_batches
   where user_id = user_id_input
     and credits_remaining > 0
     and expires_at > now()
   order by expires_at asc
   limit 1
   for update skip locked;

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

revoke all on function public.deduct_credit(uuid) from public, anon, authenticated;
grant execute on function public.deduct_credit(uuid) to service_role;
