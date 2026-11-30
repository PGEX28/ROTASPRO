-- Atomic administrative credit adjustment with an audit record.
-- Staged on the isolated security branch. NOT applied to Supabase production.
-- The caller must authenticate the admin session before invoking this RPC.
-- The function independently verifies the actor's admin flag and performs
-- the balance mutation plus admin_logs insert in one database transaction.

create or replace function public.admin_adjust_credits(
  p_admin_id uuid,
  p_target_email text,
  p_action text,
  p_amount integer default 0,
  p_auth_method text default 'SESSION'
)
returns table (
  target_user_id uuid,
  previous_credits integer,
  new_credits integer
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_is_admin boolean;
  v_target_id uuid;
  v_previous integer;
  v_new integer;
begin
  if p_target_email is null or length(trim(p_target_email)) = 0 then
    raise exception 'Target email is required';
  end if;

  if p_auth_method is null or p_auth_method not in ('SESSION', 'ADMIN_SECRET') then
    raise exception 'Invalid administrator authentication method';
  end if;

  if p_auth_method = 'SESSION' and p_admin_id is null then
    raise exception 'Admin identity is required for session authorization';
  end if;

  if p_auth_method = 'ADMIN_SECRET' and p_admin_id is not null then
    raise exception 'Secret authorization must not provide an admin identity';
  end if;

  if p_action is null or p_action not in ('manual_credit_add', 'manual_credit_reset') then
    raise exception 'Unsupported credit action';
  end if;

  if p_action = 'manual_credit_add' and (p_amount is null or p_amount <= 0) then
    raise exception 'Credit amount must be a positive integer';
  end if;

  if p_action = 'manual_credit_reset' and coalesce(p_amount, 0) <> 0 then
    raise exception 'Reset action does not accept a credit amount';
  end if;

  if p_auth_method = 'SESSION' then
    select is_admin into v_is_admin
      from public.profiles
     where id = p_admin_id;

    if coalesce(v_is_admin, false) is not true then
      raise exception 'Administrator permission required';
    end if;
  end if;

  select id, coalesce(credits, 0)
    into v_target_id, v_previous
    from public.profiles
   where email = trim(p_target_email)
   for update;

  if not found then
    raise exception 'Target user not found';
  end if;

  if p_action = 'manual_credit_add' then
    if v_previous > 2147483647 - p_amount then
      raise exception 'Credit balance exceeds the supported limit';
    end if;
    v_new := v_previous + p_amount;
  else
    v_new := 0;
  end if;

  update public.profiles
     set credits = v_new
   where id = v_target_id;

  insert into public.admin_logs (
    admin_id, target_user_id, action_type, amount, metadata, created_at
  ) values (
    p_admin_id,
    v_target_id,
    p_action,
    case when p_action = 'manual_credit_add' then p_amount else 0 end,
    jsonb_build_object(
      'target_email', trim(p_target_email),
      'previous_credits', v_previous,
      'new_credits', v_new,
      'auth_method', p_auth_method
    ),
    now()
  );

  return query select v_target_id, v_previous, v_new;
end;
$$;

revoke all on function public.admin_adjust_credits(uuid, text, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.admin_adjust_credits(uuid, text, text, integer, text)
  to service_role;
