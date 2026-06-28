import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type DiaryEntry = {
  id: string;
  created_at: string;
  answers: Record<string, number>;
};

/**
 * Returns the authenticated user's own longitudinal symptom self-reports
 * (most recent first, capped to 365 entries). RLS scopes the read to
 * `auth.uid() = user_id`; no PII or aggregate cohort data is exposed.
 */
export const listMyDiary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DiaryEntry[]> => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("survey_responses")
      .select("id,created_at,answers")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(365);
    if (error) throw new Error(error.message);
    return (data ?? []) as DiaryEntry[];
  });
