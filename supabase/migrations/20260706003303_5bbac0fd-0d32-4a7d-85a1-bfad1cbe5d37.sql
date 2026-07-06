ALTER TABLE public.survey_responses
  ADD COLUMN IF NOT EXISTS email_opt_in boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reminder_completed_on date;

-- Backfill: any existing row with an email is treated as opted-in;
-- mark reminder_completed_on = the date the response was submitted so any
-- future reminder job skips those addresses for that day.
UPDATE public.survey_responses
   SET email_opt_in = true
 WHERE email IS NOT NULL AND email_opt_in = false;

UPDATE public.survey_responses
   SET reminder_completed_on = (created_at AT TIME ZONE 'Europe/Sofia')::date
 WHERE reminder_completed_on IS NULL;

-- Index so a future daily reminder job can quickly ask
-- "which opted-in emails have NOT completed today's survey?"
CREATE INDEX IF NOT EXISTS survey_responses_reminder_lookup_idx
  ON public.survey_responses (email, reminder_completed_on)
  WHERE email_opt_in = true AND email IS NOT NULL;