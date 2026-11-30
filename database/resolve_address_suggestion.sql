-- Atomically resolve a pending address suggestion.
-- Manual actions verify the administrator in the database. Automatic approval
-- is callable only by service_role and is still guarded by the pending-state lock.
-- Staged on the isolated security branch; NOT applied to production.

create or replace function public.resolve_address_suggestion(
  p_suggestion_id uuid,
  p_action text,
  p_admin_id uuid default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_is_admin boolean;
  v_suggestion record;
  v_existing_blacklisted boolean;
begin
  if p_suggestion_id is null
     or p_action is null
     or p_action not in ('APPROVE', 'REJECT', 'AUTO_APPROVE') then
    raise exception 'Invalid suggestion action';
  end if;

  if p_action in ('APPROVE', 'REJECT') then
    if p_admin_id is null then
      raise exception 'Administrator identity is required';
    end if;

    select is_admin into v_is_admin
      from public.profiles
     where id = p_admin_id;

    if coalesce(v_is_admin, false) is not true then
      raise exception 'Administrator permission required';
    end if;
  elsif p_admin_id is not null then
    raise exception 'Automatic approval cannot provide an administrator identity';
  end if;

  select id, normalized_address, last_google_lat, last_google_lng,
         confidence_score, status
    into v_suggestion
    from public.address_suggestions
   where id = p_suggestion_id
   for update;

  if not found then
    return 'not_found';
  end if;

  if v_suggestion.status <> 'PENDING' then
    return 'already_resolved';
  end if;

  if p_action = 'REJECT' then
    update public.address_suggestions
       set status = 'REJECTED',
           updated_at = now()
     where id = p_suggestion_id;

    insert into public.admin_logs (
      admin_id, action_type, metadata, created_at
    ) values (
      p_admin_id,
      'suggestion_rejected',
      jsonb_build_object('suggestion_id', p_suggestion_id),
      now()
    );

    return 'rejected';
  end if;

  if v_suggestion.normalized_address is null
     or v_suggestion.last_google_lat is null
     or v_suggestion.last_google_lng is null
     or v_suggestion.last_google_lat < -90
     or v_suggestion.last_google_lat > 90
     or v_suggestion.last_google_lng < -180
     or v_suggestion.last_google_lng > 180 then
    raise exception 'Suggestion has invalid coordinates or address';
  end if;

  if p_action = 'AUTO_APPROVE' then
    select blacklisted into v_existing_blacklisted
      from public.address_corrections
     where normalized_address = v_suggestion.normalized_address
     for update;

    if coalesce(v_existing_blacklisted, false) then
      return 'blacklisted';
    end if;

    if found then
      return 'correction_exists';
    end if;

    insert into public.address_corrections (
      normalized_address, corrected_lat, corrected_lng, confidence,
      is_active, auto_approved, auto_approved_at, last_auto_action
    ) values (
      v_suggestion.normalized_address,
      v_suggestion.last_google_lat,
      v_suggestion.last_google_lng,
      round(coalesce(v_suggestion.confidence_score, 0))::integer,
      true,
      true,
      now(),
      'AUTO_APPROVED'
    );
  else
    insert into public.address_corrections (
      normalized_address, corrected_lat, corrected_lng, confidence,
      source, usage_count
    ) values (
      v_suggestion.normalized_address,
      v_suggestion.last_google_lat,
      v_suggestion.last_google_lng,
      round(coalesce(v_suggestion.confidence_score, 0))::integer,
      'SUGGESTION_APPROVAL',
      0
    )
    on conflict (normalized_address) do update
      set corrected_lat = excluded.corrected_lat,
          corrected_lng = excluded.corrected_lng,
          confidence = excluded.confidence,
          source = excluded.source,
          usage_count = excluded.usage_count;
  end if;

  update public.address_suggestions
     set status = case when p_action = 'AUTO_APPROVE' then 'AUTO_APPROVED' else 'APPROVED' end,
         updated_at = now()
   where id = p_suggestion_id;

  insert into public.admin_logs (
    admin_id, action_type, metadata, created_at
  ) values (
    p_admin_id,
    case when p_action = 'AUTO_APPROVE' then 'AUTO_APPROVE' else 'suggestion_approved' end,
    jsonb_build_object(
      'suggestion_id', p_suggestion_id,
      'normalized_address', v_suggestion.normalized_address,
      'confidence_score', v_suggestion.confidence_score,
      'approval_type', p_action
    ),
    now()
  );

  if p_action = 'AUTO_APPROVE' then
    return 'auto_approved';
  end if;

  return 'approved';
end;
$$;

revoke all on function public.resolve_address_suggestion(uuid, text, uuid)
  from public, anon, authenticated;
grant execute on function public.resolve_address_suggestion(uuid, text, uuid)
  to service_role;
