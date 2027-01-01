-- Allow recording a user's decision from the first-entry consent prompt.
alter table public.marketing_consent_events
  drop constraint if exists marketing_consent_events_source_check;

alter table public.marketing_consent_events
  add constraint marketing_consent_events_source_check
  check (source in ('signup', 'account_settings', 'dashboard_prompt'));
