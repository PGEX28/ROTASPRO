-- Credit deduction monitoring.
-- Apply only after reviewing this migration in the deployment workflow.
create table if not exists public.credit_processing_audit (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  status text not null default 'pending'
    check (status in ('pending', 'deducted', 'failed')),
  failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

create index if not exists credit_processing_audit_status_created_idx
  on public.credit_processing_audit (status, created_at desc);

alter table public.credit_processing_audit enable row level security;

-- This is an internal server-only table. No browser role receives access.
revoke all on table public.credit_processing_audit from anon, authenticated;
grant all on table public.credit_processing_audit to service_role;

comment on table public.credit_processing_audit is
  'Server-side audit trail for completed processing attempts and credit deduction outcomes. Does not authorize automatic balance adjustments.';
