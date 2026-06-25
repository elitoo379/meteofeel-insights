import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export type AdminResponse = {
  id: string;
  email: string | null;
  sex: "male" | "female" | "prefer_not_to_say";
  age: number;
  answers: Record<string, number>;
  language: string;
  created_at: string;
};

export const listResponses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (!roles?.some((r) => r.role === "admin")) {
      throw new Error("Forbidden");
    }
    const { data, error } = await supabase
      .from("survey_responses")
      .select("id,email,sex,age,answers,language,created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminResponse[];
  });

export const exportResponsesCsv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({}).parse(input ?? {}),
  )
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (!roles?.some((r) => r.role === "admin")) {
      throw new Error("Forbidden");
    }
    const { data, error } = await supabase
      .from("survey_responses")
      .select("id,email,sex,age,answers,language,created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as AdminResponse[];
    const symptomKeys = [
      "energy","headache","dizziness","heartbeat","respiration",
      "muscle_pain","joint_pain","sleep","digestion","concentration",
    ];
    const header = [
      "id","created_at","language","sex","age","email",
      ...symptomKeys,
    ];
    const lines = [header.join(",")];
    for (const r of rows) {
      const ans = r.answers ?? {};
      const cells = [
        r.id,
        r.created_at,
        r.language,
        r.sex,
        String(r.age),
        csvEscape(r.email ?? ""),
        ...symptomKeys.map((k) => (ans[k] !== undefined ? String(ans[k]) : "")),
      ];
      lines.push(cells.join(","));
    }
    return { csv: lines.join("\n"), filename: `meteopulse-${new Date().toISOString().slice(0,10)}.csv` };
  });

function csvEscape(s: string): string {
  if (s === "") return "";
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
