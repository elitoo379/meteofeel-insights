import { createServerFn } from "@tanstack/react-start";

/**
 * Sofia, Bulgaria — 1991-2020 monthly climate normals (reference period).
 * Source: BG NIMH / WMO climatological standards. Temperatures in °C,
 * pressure in hPa (MSL), humidity in %, wind in m/s.
 */
const SOFIA_NORMALS: Record<number, { temp: number; pressure: number; humidity: number; wind: number }> = {
  1:  { temp: -0.4, pressure: 1019, humidity: 81, wind: 2.1 },
  2:  { temp:  1.5, pressure: 1017, humidity: 76, wind: 2.4 },
  3:  { temp:  5.7, pressure: 1015, humidity: 70, wind: 2.6 },
  4:  { temp: 10.7, pressure: 1013, humidity: 64, wind: 2.6 },
  5:  { temp: 15.6, pressure: 1012, humidity: 65, wind: 2.4 },
  6:  { temp: 19.4, pressure: 1012, humidity: 63, wind: 2.3 },
  7:  { temp: 22.1, pressure: 1011, humidity: 58, wind: 2.3 },
  8:  { temp: 22.0, pressure: 1012, humidity: 58, wind: 2.1 },
  9:  { temp: 17.2, pressure: 1015, humidity: 65, wind: 2.0 },
  10: { temp: 11.3, pressure: 1017, humidity: 73, wind: 2.0 },
  11: { temp:  5.4, pressure: 1018, humidity: 80, wind: 2.0 },
  12: { temp:  1.0, pressure: 1019, humidity: 83, wind: 2.0 },
};

const STATION = "15614";
const STALE_AFTER_MIN = 240;
// Refresh the OGIMET cache on read when it is older than this, so every page
// load serves fresh conditions instead of waiting for the cron refresh.
const REFRESH_ON_READ_MIN = 15;

export type Observed = { temp: number; pressure: number; humidity: number; wind: number; time: string };
export type WeatherPanel = {
  ok: boolean;
  observed?: Observed;
  normal?: { temp: number; pressure: number; humidity: number; wind: number };
  anomaly?: { temp: number; pressure: number; humidity: number; wind: number };
  source?: { name: string; station: string; url: string; normalsNote: string };
  fetchedAt?: string;
  stale?: boolean;
  staleAfterMin?: number;
  lastError?: string;
  error?: string;
};

/**
 * Reads the cached SYNOP from `weather_cache` (refreshed every 30 min by the
 * /api/public/hooks/refresh-weather cron job) and marks it stale when the
 * observation is older than STALE_AFTER_MIN minutes. On cold start with an
 * empty cache, falls through with an error and the UI shows the unavailable
 * banner; the next scheduled refresh will populate the cache.
 */
export const getSofiaWeather = createServerFn({ method: "GET" }).handler(async (): Promise<WeatherPanel> => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const missing = [
    ...(!supabaseUrl ? ["SUPABASE_URL"] : []),
    ...(!supabaseServiceRoleKey ? ["SUPABASE_SERVICE_ROLE_KEY"] : []),
  ];

  if (missing.length) {
    const message = `Missing server environment variable(s): ${missing.join(", ")}`;
    console.error(`[Weather] ${message}`);
    return { ok: false, error: message };
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const supabase = supabaseAdmin;

  const readCache = async () =>
    supabase
      .from("weather_cache")
      .select("payload, observed_at, fetched_at, last_error")
      .eq("station", STATION)
      .maybeSingle();

  let { data: row, error } = await readCache();

  // On page load: refresh straight from OGIMET when the cache is missing, the
  // last fetch failed, or it is older than REFRESH_ON_READ_MIN — so reloading
  // the site always brings the latest Sofia observation.
  const fetchedAgeMin = row?.fetched_at
    ? (Date.now() - new Date(row.fetched_at as string).getTime()) / 60000
    : Infinity;
  if (error || !row?.payload || (row.last_error as string | null) || fetchedAgeMin > REFRESH_ON_READ_MIN) {
    const { refreshWeatherCache } = await import("@/lib/weather-refresh.server");
    await refreshWeatherCache();
    const reread = await readCache();
    row = reread.data;
    error = reread.error;
  }

  if (error) return { ok: false, error: `cache read failed: ${error.message}` };
  if (!row || !row.payload || !(row.payload as Observed).time) {
    return { ok: false, error: "no cached observation yet", lastError: (row?.last_error as string | null) ?? undefined };
  }

  const observed = row.payload as Observed;
  const month = new Date(observed.time).getUTCMonth() + 1;
  const n = SOFIA_NORMALS[month];
  const ageMin = (Date.now() - new Date(observed.time).getTime()) / 60000;
  return {
    ok: true,
    observed,
    normal: n,
    anomaly: {
      temp: round1(observed.temp - n.temp),
      pressure: Math.round(observed.pressure - n.pressure),
      humidity: Math.round(observed.humidity - n.humidity),
      wind: round1(observed.wind - n.wind),
    },
    source: {
      name: "OGIMET SYNOP (FM-12)",
      station: "Sofia · WMO 15614",
      url: `https://www.ogimet.com/cgi-bin/getsynop?block=${STATION}`,
      normalsNote: "Climate normals 1991–2020 (WMO reference period)",
    },
    fetchedAt: row.fetched_at as string,
    stale: ageMin > STALE_AFTER_MIN,
    staleAfterMin: STALE_AFTER_MIN,
    lastError: (row.last_error as string | null) ?? undefined,
  };
});

function round1(n: number) { return Math.round(n * 10) / 10; }
