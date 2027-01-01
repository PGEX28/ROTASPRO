alter table public.marketing_consent_events
  drop constraint if exists marketing_consent_events_action_check,
  add constraint marketing_consent_events_action_check
    check (action = any (array['subscribed'::text, 'unsubscribed'::text, 'prompt_required'::text]));

alter table public.marketing_consent_events
  drop constraint if exists marketing_consent_events_source_check,
  add constraint marketing_consent_events_source_check
    check (source = any (array['signup'::text, 'account_settings'::text, 'dashboard_prompt'::text, 'admin_test_reset'::text]));
