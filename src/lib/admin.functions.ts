import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export type WeatherSnapshot = {
  temp?: number;
  pressure?: number;
  humidity?: number;
  wind?: number;
  time?: string;
  observed_at?: string | null;
  fetched_at?: string | null;
} | null;

export type AdminResponse = {
  id: string;
  email: string | null;
  sex: "male" | "female" | "prefer_not_to_say";
  age: number;
  answers: Record<string, number>;
  language: string;
  comment: string | null;
  created_at: string;
  weather_snapshot: WeatherSnapshot;
};

async function assertAdmin(supabase: any, userId: string) {
  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (!roles?.some((r: any) => r.role === "admin")) {
    throw new Error("Forbidden");
  }
}

export const listResponses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { data, error } = await supabase
      .from("survey_responses")
      .select("id,email,sex,age,answers,comment,language,created_at,weather_snapshot")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminResponse[];
  });

const exportFiltersSchema = z.object({
  // ISO date (YYYY-MM-DD) or full timestamp; both inclusive
  startDate: z.string().min(1).max(40).optional(),
  endDate: z.string().min(1).max(40).optional(),
  sex: z.enum(["male", "female", "prefer_not_to_say"]).optional(),
  minAge: z.number().int().min(1).max(120).optional(),
  maxAge: z.number().int().min(1).max(120).optional(),
});

export const exportResponsesCsv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    exportFiltersSchema.parse(input ?? {}),
  )
  .handler(async ({ context, data: filters }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    let q = supabase
      .from("survey_responses")
      .select("id,email,sex,age,answers,comment,language,created_at,weather_snapshot")
      .order("created_at", { ascending: true });

    if (filters.startDate) q = q.gte("created_at", filters.startDate);
    if (filters.endDate) {
      // If endDate is a plain date, extend to end-of-day so the range is inclusive.
      const end = /^\d{4}-\d{2}-\d{2}$/.test(filters.endDate)
        ? `${filters.endDate}T23:59:59.999Z`
        : filters.endDate;
      q = q.lte("created_at", end);
    }
    if (filters.sex) q = q.eq("sex", filters.sex);
    if (filters.minAge !== undefined) q = q.gte("age", filters.minAge);
    if (filters.maxAge !== undefined) q = q.lte("age", filters.maxAge);

    const { data, error } = await q;
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as (AdminResponse & { weather_snapshot: Record<string, unknown> | null })[];
    const symptomKeys = [
      "energy","headache","dizziness","heartbeat","respiration",
      "muscle_pain","joint_pain","sleep","digestion","concentration",
    ];
    const header = [
      "id","created_at","language","sex","age","email",
      ...symptomKeys,
      "comment",
      "weather_temp_c","weather_pressure_hpa","weather_humidity_pct","weather_wind_ms","weather_observed_at",
      "answers_json",
    ];
    const lines = [header.join(",")];
    for (const r of rows) {
      const ans = r.answers ?? {};
      const w = (r.weather_snapshot ?? {}) as Record<string, unknown>;
      const wv = (k: string) => (w[k] !== undefined && w[k] !== null ? String(w[k]) : "");
      const cells = [
        r.id,
        r.created_at,
        r.language,
        r.sex,
        String(r.age),
        csvEscape(r.email ?? ""),
        ...symptomKeys.map((k) => (ans[k] !== undefined ? String(ans[k]) : "")),
        csvEscape(r.comment ?? ""),
        wv("temp"),
        wv("pressure"),
        wv("humidity"),
        wv("wind"),
        csvEscape(wv("observed_at") || wv("time")),
        csvEscape(JSON.stringify(ans)),
      ];
      lines.push(cells.join(","));
    }

    // Filename hints at scope so users can tell exports apart.
    const scope = filters.startDate || filters.endDate || filters.sex || filters.minAge || filters.maxAge
      ? "filtered"
      : "all";
    return {
      csv: lines.join("\n"),
      filename: `meteopulse-${scope}-${new Date().toISOString().slice(0,10)}.csv`,
      rowCount: rows.length,
    };
  });

// Добави това в src/lib/admin.functions.ts преди функцията csvEscape

const CYRILLIC_TO_LATIN: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
  'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
  'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
  'ч': 'ch', 'ш': 'sh', 'щ': 'sht', 'ъ': 'a', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
  'я': 'ya',
  'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'Yo', 'Ж': 'Zh',
  'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O',
  'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'H', 'Ц': 'Ts',
  'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Sht', 'Ъ': 'A', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu',
  'Я': 'Ya',
};

function transliterate(text: string): string {
  return text
    .split('')
    .map(char => CYRILLIC_TO_LATIN[char] || char)
    .join('');
}

function csvEscape(s: string): string {
  if (s === "") return "";
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * Admin-only on-demand trigger of the OGIMET SYNOP cache refresh, bypassing
 * the 30-min pg_cron cadence. Returns the resulting cache status row so the
 * dashboard can render fetched_at / observed_at / last_error transparently.
 */
export const forceRefreshWeather = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { refreshWeatherCache } = await import("@/lib/weather-refresh.server");
    const result = await refreshWeatherCache();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("weather_cache")
      .select("observed_at,fetched_at,last_error,payload")
      .eq("station", "15614")
      .maybeSingle();
    return {
      ok: result.ok,
      error: result.ok ? null : result.error,
      cache: row
        ? {
            observed_at: row.observed_at as string | null,
            fetched_at: row.fetched_at as string,
            last_error: (row.last_error as string | null) ?? null,
          }
        : null,
    };
  });

export type CacheStatus = {
  observed_at: string | null;
  fetched_at: string;
  last_error: string | null;
} | null;

export const getWeatherCacheStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CacheStatus> => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { data } = await supabase
      .from("weather_cache")
      .select("observed_at,fetched_at,last_error")
      .eq("station", "15614")
      .maybeSingle();
    if (!data) return null;
    return {
      observed_at: data.observed_at as string | null,
      fetched_at: data.fetched_at as string,
      last_error: (data.last_error as string | null) ?? null,
    };
  });

/**
 * Authorisation probe for the research dashboard. Validates the bearer token
 * server-side and reports whether the caller holds the researcher (admin)
 * role, so the UI can render a restricted-access notice instead of failing
 * data calls. Authorisation itself remains enforced in every handler above
 * and by row-level security.
 */
export const checkResearchAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ allowed: boolean }> => {
    const { supabase, userId } = context;
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    return { allowed: !!roles?.some((r: any) => r.role === "admin") };
  });
