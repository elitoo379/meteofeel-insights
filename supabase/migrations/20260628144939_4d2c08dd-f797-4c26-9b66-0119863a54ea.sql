
ALTER TABLE public.survey_responses
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_survey_responses_user_id
  ON public.survey_responses(user_id);

CREATE INDEX IF NOT EXISTS idx_survey_responses_user_created_at
  ON public.survey_responses(user_id, created_at DESC);

DROP POLICY IF EXISTS "Users can view their own responses" ON public.survey_responses;
CREATE POLICY "Users can view their own responses"
  ON public.survey_responses
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid());
