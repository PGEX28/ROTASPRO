-- Atomic Mercado Pago approval processing.
-- Apply this SQL to the production Supabase project BEFORE deploying the matching
-- webhook code. This file is intentionally staged in the isolated Git branch only.
--
-- The function runs as the caller (SECURITY INVOKER). Only service_role receives
-- EXECUTE, and service_role already has the required table privileges and RLS bypass.

create or replace function public.process_approved_purchase(
  p_purchase_id uuid,
  p_paid_amount numeric
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_credits integer;
  v_expected_amount numeric;
  v_status text;
begin
  select user_id, credits_added, amount_paid, status
    into v_user_id, v_credits, v_expected_amount, v_status
  from public.purchases
  where id = p_purchase_id
  for update;

  if not found then
    return 'not_found';
  end if;

  if v_status = 'paid' then
    return 'already_processed';
  end if;

  if v_status <> 'pending' then
    return 'not_pending';
  end if;

  if p_paid_amount is null or p_paid_amount <= 0
     or p_paid_amount <> v_expected_amount then
    return 'amount_mismatch';
  end if;

  if v_credits is null or v_credits <= 0 then
    return 'invalid_credits';
  end if;

  update public.profiles
     set credits = coalesce(credits, 0) + v_credits
   where id = v_user_id
     and coalesce(credits, 0) <= 2147483647 - v_credits;

  if not found then
    raise exception 'Profile missing for purchase %', p_purchase_id;
  end if;

  update public.purchases
     set status = 'paid'
   where id = p_purchase_id
     and status = 'pending';

  if not found then
    raise exception 'Purchase state changed while processing %', p_purchase_id;
  end if;

  return 'processed';
end;
$$;

revoke all on function public.process_approved_purchase(uuid, numeric)
  from public, anon, authenticated;
grant execute on function public.process_approved_purchase(uuid, numeric)
  to service_role;
