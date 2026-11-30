-- Record one audit occurrence with an atomic insert/increment.
-- Only service_role may call this function. Staged on the isolated branch.
create or replace function public.record_address_suggestion(
  p_normalized_address text,
  p_match_reason text,
  p_distance_km double precision,
  p_google_lat double precision,
  p_google_lng double precision,
  p_shopee_lat double precision,
  p_shopee_lng double precision
)
returns setof public.address_suggestions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hash text;
  v_street_match integer;
  v_number_mismatch integer;
  v_street_mismatch integer;
  v_result public.address_suggestions%rowtype;
begin
  if p_normalized_address is null or length(p_normalized_address) = 0 or length(p_normalized_address) > 2048
     or p_normalized_address !~ '^[A-Za-z0-9+/]+={0,2}     or p_match_reason is null or p_match_reason not in ('MATCH_STREET_ONLY', 'NUMBER_MISMATCH', 'STREET_MISMATCH')
     or p_distance_km is null or p_distance_km < 0 or p_distance_km > 1000
     or p_google_lat is null or p_google_lat < -90 or p_google_lat > 90
     or p_google_lng is null or p_google_lng < -180 or p_google_lng > 180
     or p_shopee_lat is null or p_shopee_lat < -90 or p_shopee_lat > 90
     or p_shopee_lng is null or p_shopee_lng < -180 or p_shopee_lng > 180 then
    raise exception 'Invalid address audit occurrence';
  end if;

  v_hash := p_normalized_address;

  v_street_match := case when p_match_reason = 'MATCH_STREET_ONLY' then 1 else 0 end;
  v_number_mismatch := case when p_match_reason = 'NUMBER_MISMATCH' then 1 else 0 end;
  v_street_mismatch := case when p_match_reason = 'STREET_MISMATCH' then 1 else 0 end;

  insert into public.address_suggestions (
    normalized_address, occurrences, avg_distance_km,
    street_match_count, number_mismatch_count, street_mismatch_count,
    last_google_lat, last_google_lng, last_shopee_lat, last_shopee_lng,
    confidence_score, status, updated_at
  ) values (
    v_hash, 1, p_distance_km,
    v_street_match, v_number_mismatch, v_street_mismatch,
    p_google_lat, p_google_lng, p_shopee_lat, p_shopee_lng,
    greatest(10, least(100,
      50 + 5 + case when p_distance_km <= 0.2 then 15 when p_distance_km > 2.0 then -20 else 0 end
      - least(v_street_mismatch * 10, 30)
    )),
    'PENDING', now()
  )
  on conflict (normalized_address) do update
    set occurrences = coalesce(public.address_suggestions.occurrences, 0) + 1,
        avg_distance_km = round((
          (coalesce(public.address_suggestions.avg_distance_km, 0)
            * coalesce(public.address_suggestions.occurrences, 0) + excluded.avg_distance_km)
          / (coalesce(public.address_suggestions.occurrences, 0) + 1)
        )::numeric, 3)::double precision,
        street_match_count = coalesce(public.address_suggestions.street_match_count, 0) + excluded.street_match_count,
        number_mismatch_count = coalesce(public.address_suggestions.number_mismatch_count, 0) + excluded.number_mismatch_count,
        street_mismatch_count = coalesce(public.address_suggestions.street_mismatch_count, 0) + excluded.street_mismatch_count,
        last_google_lat = excluded.last_google_lat,
        last_google_lng = excluded.last_google_lng,
        last_shopee_lat = excluded.last_shopee_lat,
        last_shopee_lng = excluded.last_shopee_lng,
        confidence_score = greatest(10, least(100,
          50
          + least((coalesce(public.address_suggestions.occurrences, 0) + 1) * 5, 25)
          + case
              when round((
                (coalesce(public.address_suggestions.avg_distance_km, 0)
                  * coalesce(public.address_suggestions.occurrences, 0) + excluded.avg_distance_km)
                / (coalesce(public.address_suggestions.occurrences, 0) + 1)
              )::numeric, 3) <= 0.2 then 15
              when round((
                (coalesce(public.address_suggestions.avg_distance_km, 0)
                  * coalesce(public.address_suggestions.occurrences, 0) + excluded.avg_distance_km)
                / (coalesce(public.address_suggestions.occurrences, 0) + 1)
              )::numeric, 3) > 2.0 then -20
              else 0
            end
          - least(
              (coalesce(public.address_suggestions.street_mismatch_count, 0) + excluded.street_mismatch_count) * 10,
              30
            )
        )),
        updated_at = now()
    where public.address_suggestions.status = 'PENDING'
  returning * into v_result;

  if not found then
    return;
  end if;

  return next v_result;
end;
$$;

revoke all on function public.record_address_suggestion(text, text, double precision, double precision, double precision, double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.record_address_suggestion(text, text, text, double precision, double precision, double precision, double precision, double precision)
  to service_role;

     or p_match_reason is null or p_match_reason not in ('MATCH_STREET_ONLY', 'NUMBER_MISMATCH', 'STREET_MISMATCH')
     or p_distance_km is null or p_distance_km < 0 or p_distance_km > 1000
     or p_google_lat is null or p_google_lat < -90 or p_google_lat > 90
     or p_google_lng is null or p_google_lng < -180 or p_google_lng > 180
     or p_shopee_lat is null or p_shopee_lat < -90 or p_shopee_lat > 90
     or p_shopee_lng is null or p_shopee_lng < -180 or p_shopee_lng > 180 then
    raise exception 'Invalid address audit occurrence';
  end if;

  v_normalized := lower(trim(p_raw_address || '_' || coalesce(p_city, '')));
  v_normalized := translate(v_normalized,
    'áàâãäéèêëíìîïóòôõöúùûüçñ',
    'aaaaaeeeeiiiiooooouuuucn');
  v_hash := encode(convert_to(v_normalized, 'UTF8'), 'base64');

  v_street_match := case when p_match_reason = 'MATCH_STREET_ONLY' then 1 else 0 end;
  v_number_mismatch := case when p_match_reason = 'NUMBER_MISMATCH' then 1 else 0 end;
  v_street_mismatch := case when p_match_reason = 'STREET_MISMATCH' then 1 else 0 end;

  insert into public.address_suggestions (
    normalized_address, occurrences, avg_distance_km,
    street_match_count, number_mismatch_count, street_mismatch_count,
    last_google_lat, last_google_lng, last_shopee_lat, last_shopee_lng,
    confidence_score, status, updated_at
  ) values (
    v_hash, 1, p_distance_km,
    v_street_match, v_number_mismatch, v_street_mismatch,
    p_google_lat, p_google_lng, p_shopee_lat, p_shopee_lng,
    greatest(10, least(100,
      50 + 5 + case when p_distance_km <= 0.2 then 15 when p_distance_km > 2.0 then -20 else 0 end
      - least(v_street_mismatch * 10, 30)
    )),
    'PENDING', now()
  )
  on conflict (normalized_address) do update
    set occurrences = coalesce(public.address_suggestions.occurrences, 0) + 1,
        avg_distance_km = round((
          (coalesce(public.address_suggestions.avg_distance_km, 0)
            * coalesce(public.address_suggestions.occurrences, 0) + excluded.avg_distance_km)
          / (coalesce(public.address_suggestions.occurrences, 0) + 1)
        )::numeric, 3)::double precision,
        street_match_count = coalesce(public.address_suggestions.street_match_count, 0) + excluded.street_match_count,
        number_mismatch_count = coalesce(public.address_suggestions.number_mismatch_count, 0) + excluded.number_mismatch_count,
        street_mismatch_count = coalesce(public.address_suggestions.street_mismatch_count, 0) + excluded.street_mismatch_count,
        last_google_lat = excluded.last_google_lat,
        last_google_lng = excluded.last_google_lng,
        last_shopee_lat = excluded.last_shopee_lat,
        last_shopee_lng = excluded.last_shopee_lng,
        confidence_score = greatest(10, least(100,
          50
          + least((coalesce(public.address_suggestions.occurrences, 0) + 1) * 5, 25)
          + case
              when round((
                (coalesce(public.address_suggestions.avg_distance_km, 0)
                  * coalesce(public.address_suggestions.occurrences, 0) + excluded.avg_distance_km)
                / (coalesce(public.address_suggestions.occurrences, 0) + 1)
              )::numeric, 3) <= 0.2 then 15
              when round((
                (coalesce(public.address_suggestions.avg_distance_km, 0)
                  * coalesce(public.address_suggestions.occurrences, 0) + excluded.avg_distance_km)
                / (coalesce(public.address_suggestions.occurrences, 0) + 1)
              )::numeric, 3) > 2.0 then -20
              else 0
            end
          - least(
              (coalesce(public.address_suggestions.street_mismatch_count, 0) + excluded.street_mismatch_count) * 10,
              30
            )
        )),
        updated_at = now()
    where public.address_suggestions.status = 'PENDING'
  returning * into v_result;

  if not found then
    return;
  end if;

  return next v_result;
end;
$$;

revoke all on function public.record_address_suggestion(text, text, text, double precision, double precision, double precision, double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.record_address_suggestion(text, text, text, double precision, double precision, double precision, double precision, double precision)
  to service_role;
