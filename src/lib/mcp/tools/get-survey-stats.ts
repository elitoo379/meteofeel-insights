import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";

const SYMPTOM_KEYS = [
  "energy", "headache", "dizziness", "heartbeat", "respiration",
  "muscle_pain", "joint_pain", "sleep", "digestion", "concentration",
];

export default defineTool({
  name: "get_survey_stats",
  title: "Get MeteoPulse survey stats",
  description:
    "Aggregate anonymous stats over MeteoPulse survey responses: total count, average age, sex breakdown, language breakdown, and mean score per symptom (1-5 scale). No PII returned.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: false, openWorldHint: false },
  handler: async () => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data, error } = await supabase
      .from("survey_responses")
      .select("sex,age,answers,language,created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    const rows = data ?? [];
    const total = rows.length;
    const sex: Record<string, number> = {};
    const language: Record<string, number> = {};
    const symptomSums: Record<string, { sum: number; n: number }> = {};
    let ageSum = 0, ageN = 0;
    for (const r of rows) {
      sex[r.sex] = (sex[r.sex] ?? 0) + 1;
      language[r.language] = (language[r.language] ?? 0) + 1;
      if (typeof r.age === "number") { ageSum += r.age; ageN++; }
      const ans = (r.answers ?? {}) as Record<string, number>;
      for (const k of SYMPTOM_KEYS) {
        const v = ans[k];
        if (typeof v === "number") {
          symptomSums[k] ??= { sum: 0, n: 0 };
          symptomSums[k].sum += v;
          symptomSums[k].n += 1;
        }
      }
    }
    const symptom_means: Record<string, number> = {};
    for (const k of SYMPTOM_KEYS) {
      const s = symptomSums[k];
      if (s && s.n > 0) symptom_means[k] = Math.round((s.sum / s.n) * 100) / 100;
    }
    const result = {
      total_responses: total,
      average_age: ageN ? Math.round((ageSum / ageN) * 10) / 10 : null,
      sex_breakdown: sex,
      language_breakdown: language,
      symptom_means,
      latest_response_at: rows[0]?.created_at ?? null,
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  },
});
