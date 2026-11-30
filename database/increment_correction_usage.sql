-- Atomic correction usage counters.
-- Apply this migration before deploying the matching API route.
-- This file is staged on the isolated security branch only; it has NOT been
-- applied to the production Supabase project.

create or replace function public.increment_correction_usage(
  p_correction_ids uuid[]
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_updated_count integer;
begin
  if p_correction_ids is null or cardinality(p_correction_ids) = 0 then
    return 0;
  end if;

  if cardinality(p_correction_ids) > 100 then
    raise exception 'Too many correction IDs';
  end if;

  update public.address_corrections
     set usage_count = coalesce(usage_count, 0) + 1,
         last_used_at = now()
   where id = any (p_correction_ids);

  get diagnostics v_updated_count = row_count;
  return v_updated_count;
end;
$$;

revoke all on function public.increment_correction_usage(uuid[])
  from public, anon, authenticated;
grant execute on function public.increment_correction_usage(uuid[])
  to service_role;
