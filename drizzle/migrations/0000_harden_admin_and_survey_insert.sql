CREATE OR REPLACE FUNCTION public.assign_admin_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND lower(NEW.email) IN ('elitsailieva02@gmail.com', 'elitsami@uni-sofia.bg') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assign_admin_on_signup_trigger ON auth.users;
CREATE TRIGGER assign_admin_on_signup_trigger
AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_admin_on_signup();

DELETE FROM public.user_roles ur USING auth.users u
WHERE ur.user_id = u.id AND ur.role = 'admin' AND u.email_confirmed_at IS NULL;

DROP POLICY IF EXISTS "Anyone can submit a survey response" ON public.survey_responses;
CREATE POLICY "Anyone can submit a survey response"
ON public.survey_responses FOR INSERT TO anon, authenticated
WITH CHECK (
  (user_id IS NULL OR user_id = (select auth.uid()))
  AND age BETWEEN 1 AND 120
  AND (comment IS NULL OR length(comment) <= 1000)
);