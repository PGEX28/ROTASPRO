-- Tighten the role targets while preserving the existing per-user predicates.
-- Apply only after reviewing the migration plan; this file has not been run.
ALTER POLICY "Users can insert own processing history"
  ON public.processing_history
  TO authenticated;

ALTER POLICY "Users can view own processing history"
  ON public.processing_history
  TO authenticated;
