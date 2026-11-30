-- Atomic correction telemetry and auto-disable transitions.
-- Apply this migration before deploying the matching API route.
-- This file is staged on the isolated security branch only; it has NOT been
-- applied to the production Supabase project.

create or replace function public.increment_correction_usage(
  p_metrics jsonb
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_metric record;
  v_current record;
  v_risk text;
  v_usage_count integer;
  v_suspect_count integer;
  v_invalid_count integer;
  v_success_count integer;
  v_fail_count integer;
  v_becoming_blacklisted boolean;
  v_updated_count integer := 0;
begin
  if p_metrics is null or jsonb_typeof(p_metrics) <> 'array' then
    raise exception 'Metrics must be a JSON array';
  end if;

  if jsonb_array_length(p_metrics) = 0 then
    return 0;
  end if;

  if jsonb_array_length(p_metrics) > 100 then
    raise exception 'Too many correction metrics';
  end if;

  -- Validate and process each correction once. Route-level validation also
  -- deduplicates IDs and retains the highest risk observed for each one.
  for v_metric in
    select metric->>'id' as id, coalesce(metric->>'risk', 'OK') as risk
      from jsonb_array_elements(p_metrics) as metrics(metric)
  loop
    if coalesce(v_metric.id, '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
       or v_metric.risk not in ('OK', 'SUSPECT', 'INVALID') then
      raise exception 'Invalid correction metric';
    end if;

    v_risk := v_metric.risk;

    select usage_count, suspect_count, invalid_count, success_count,
           fail_count, is_active, blacklisted, last_auto_action
      into v_current
      from public.address_corrections
     where id = v_metric.id::uuid
     for update;

    if not found then
      continue;
    end if;

    v_usage_count := coalesce(v_current.usage_count, 0) + 1;
    v_suspect_count := coalesce(v_current.suspect_count, 0)
      + case when v_risk = 'SUSPECT' then 1 else 0 end;
    v_invalid_count := coalesce(v_current.invalid_count, 0)
      + case when v_risk = 'INVALID' then 1 else 0 end;
    v_success_count := coalesce(v_current.success_count, 0)
      + case when v_risk = 'OK' then 1 else 0 end;
    v_fail_count := coalesce(v_current.fail_count, 0)
      + case when v_risk <> 'OK' then 1 else 0 end;

    -- Preserve the previous behavior: inactive or blacklisted corrections
    -- continue collecting telemetry but are not transitioned again.
    if not coalesce(v_current.is_active, false)
       or coalesce(v_current.blacklisted, false) then
      update public.address_corrections
         set usage_count = v_usage_count,
             suspect_count = v_suspect_count,
             invalid_count = v_invalid_count,
             success_count = v_success_count,
             fail_count = v_fail_count,
             last_used_at = now()
       where id = v_metric.id::uuid;
      v_updated_count := v_updated_count + 1;
      continue;
    end if;

    -- Mirrors shouldAutoDisable(): fail_count >= 3 OR invalid_count >= 2.
    if v_fail_count >= 3 or v_invalid_count >= 2 then
      v_becoming_blacklisted := coalesce(v_current.last_auto_action = 'AUTO_DISABLED', false);

      update public.address_corrections
         set usage_count = v_usage_count,
             suspect_count = v_suspect_count,
             invalid_count = v_invalid_count,
             success_count = v_success_count,
             fail_count = v_fail_count,
             last_used_at = now(),
             is_active = false,
             auto_disabled = true,
             auto_disabled_at = now(),
             auto_disabled_reason = 'LOW_CONFIDENCE_RUNTIME',
             blacklisted = v_becoming_blacklisted,
             last_auto_action = case
               when v_becoming_blacklisted then 'BLACKLISTED'
               else 'AUTO_DISABLED'
             end
       where id = v_metric.id::uuid;
    else
      update public.address_corrections
         set usage_count = v_usage_count,
             suspect_count = v_suspect_count,
             invalid_count = v_invalid_count,
             success_count = v_success_count,
             fail_count = v_fail_count,
             last_used_at = now()
       where id = v_metric.id::uuid;
    end if;

    v_updated_count := v_updated_count + 1;
  end loop;

  return v_updated_count;
end;
$$;

revoke all on function public.increment_correction_usage(jsonb)
  from public, anon, authenticated;
grant execute on function public.increment_correction_usage(jsonb)
  to service_role;
