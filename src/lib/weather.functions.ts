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

const STATION = "15614"; // Sofia (Observatory), Bulgaria — WMO block

export type Observed = { temp: number; pressure: number; humidity: number; wind: number; time: string };
export type WeatherPanel = {
  ok: boolean;
  observed?: Observed;
  normal?: { temp: number; pressure: number; humidity: number; wind: number };
  anomaly?: { temp: number; pressure: number; humidity: number; wind: number };
  source?: { name: string; station: string; url: string; normalsNote: string };
  /** Server time when the value was last successfully fetched from OGIMET. */
  fetchedAt?: string;
  /** True when the cached observation is older than `staleAfterMin` minutes. */
  stale?: boolean;
  staleAfterMin?: number;
  /** Last upstream error, if any (helpful for the UI fallback banner). */
  lastError?: string;
  error?: string;
};

/** Cache freshness budget for the observation timestamp (SYNOPs are 3-hourly). */
const STALE_AFTER_MIN = 240;

/**
 * Public read: returns the cached SYNOP from `weather_cache` and marks it
 * stale when older than STALE_AFTER_MIN. Falls back to a one-shot live
 * fetch if the cache is empty (cold start). All actual OGIMET refreshes
 * happen on a schedule via /api/public/hooks/refresh-weather.
 */
export const getSofiaWeather = createServerFn({ method: "GET" }).handler(async (): Promise<WeatherPanel> => {
  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: row } = await supabase
    .from("weather_cache")
    .select("payload, observed_at, fetched_at, last_error")
    .eq("station", STATION)
    .maybeSingle();

  if (row?.payload) {
    const observed = row.payload as Observed;
    return buildPanel(observed, row.fetched_at as string, (row.last_error as string | null) ?? undefined);
  }

  // Cold start: try live fetch once, then return error if it fails.
  const live = await fetchSynopFromOgimet();
  if (!live.ok) return { ok: false, error: live.error, lastError: live.error };
  return buildPanel(live.observed, new Date().toISOString());
});

/** Server-only: hit OGIMET, parse, and upsert the cache. Used by the cron hook. */
export async function refreshWeatherCache(): Promise<{ ok: boolean; error?: string }> {
  const { createClient } = await import("@supabase/supabase-js");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  void createClient; // keep import shape symmetric; admin client is what we need
  const live = await fetchSynopFromOgimet();
  if (!live.ok) {
    await supabaseAdmin
      .from("weather_cache")
      .upsert({ station: STATION, payload: {}, last_error: live.error, fetched_at: new Date().toISOString() }, { onConflict: "station", ignoreDuplicates: false })
      // Don't wipe a good payload on transient errors — only set last_error.
      .select();
    // If a row already exists, the upsert above would overwrite payload with {}. Re-patch:
    await supabaseAdmin
      .from("weather_cache")
      .update({ last_error: live.error })
      .eq("station", STATION);
    return { ok: false, error: live.error };
  }
  await supabaseAdmin
    .from("weather_cache")
    .upsert(
      {
        station: STATION,
        payload: live.observed,
        observed_at: live.observed.time,
        fetched_at: new Date().toISOString(),
        last_error: null,
      },
      { onConflict: "station" },
    );
  return { ok: true };
}

function buildPanel(observed: Observed, fetchedAt: string, lastError?: string): WeatherPanel {
  const month = new Date(observed.time).getUTCMonth() + 1;
  const n = SOFIA_NORMALS[month];
  const ageMin = (Date.now() - new Date(observed.time).getTime()) / 60000;
  const stale = ageMin > STALE_AFTER_MIN;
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
    fetchedAt,
    stale,
    staleAfterMin: STALE_AFTER_MIN,
    lastError,
  };
}

type LiveResult = { ok: true; observed: Observed } | { ok: false; error: string };

async function fetchSynopFromOgimet(): Promise<LiveResult> {
  try {
    const end = new Date();
    const begin = new Date(end.getTime() - 12 * 3600 * 1000);
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}${String(d.getUTCHours()).padStart(2, "0")}00`;
    const url = `https://www.ogimet.com/cgi-bin/getsynop?block=${STATION}&begin=${fmt(begin)}&end=${fmt(end)}`;
    const res = await fetch(url, {
      headers: { "user-agent": "MeteoPulse/1.0 (research)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return { ok: false, error: `OGIMET HTTP ${res.status}` };
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return { ok: false, error: "No SYNOP reports in the last 12 h" };
    for (let i = lines.length - 1; i >= 0; i--) {
      const parsed = parseSynopLine(lines[i]);
      if (parsed) {
        return {
          ok: true,
          observed: {
            temp: round1(parsed.temp),
            pressure: Math.round(parsed.pressure),
            humidity: Math.round(parsed.humidity),
            wind: round1(parsed.wind),
            time: parsed.time.toISOString(),
          },
        };
      }
    }
    return { ok: false, error: "Could not parse any SYNOP report" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return { ok: false, error: `OGIMET unreachable: ${msg}` };
  }
}

type Parsed = { time: Date; temp: number; pressure: number; humidity: number; wind: number };

function parseSynopLine(line: string): Parsed | null {
  const parts = line.split(",");
  if (parts.length < 7) return null;
  const [, y, mo, d, h] = parts;
  const time = new Date(Date.UTC(+y, +mo - 1, +d, +h, 0, 0));
  const report = parts.slice(6).join(",").replace(/=+$/g, "").trim();
  const tokens = report.split(/\s+/);
  const idxStation = tokens.indexOf(STATION);
  if (idxStation < 0) return null;
  const dayHourGroup = tokens[idxStation - 1];
  if (!dayHourGroup || dayHourGroup.length !== 5) return null;
  const iw = +dayHourGroup[4];
  const body = tokens.slice(idxStation + 2);

  let temp: number | null = null;
  let dew: number | null = null;
  let pressure: number | null = null;
  let wind: number | null = null;

  if (body[0] && body[0].length === 5 && /^[0-9/]{5}$/.test(body[0])) {
    const ff = body[0].slice(3, 5);
    if (/^\d{2}$/.test(ff)) {
      let v = +ff;
      if (v === 99) for (const g of body.slice(1, 5)) if (/^00\d{3}$/.test(g)) { v = +g.slice(2); break; }
      wind = iw === 1 || iw === 4 ? v : v * 0.514444;
    }
  }

  for (const g of body.slice(1)) {
    if (g === "333" || g === "555" || g === "222") break;
    if (g.length !== 5) continue;
    const head = g[0];
    if (head === "1" && temp === null && /^1[01]\d{3}$/.test(g)) {
      const sn = +g[1]; temp = (+g.slice(2)) / 10 * (sn === 1 ? -1 : 1);
    } else if (head === "2" && dew === null && /^2[01]\d{3}$/.test(g)) {
      const sn = +g[1]; dew = (+g.slice(2)) / 10 * (sn === 1 ? -1 : 1);
    } else if (head === "4" && pressure === null && /^4\d{4}$/.test(g)) {
      const ppp = +g.slice(1);
      pressure = (g[1] >= "5" ? 9000 + ppp : 10000 + ppp) / 10;
    }
  }

  if (temp === null || dew === null || pressure === null || wind === null) return null;
  return { time, temp, pressure, humidity: relativeHumidity(temp, dew), wind };
}

function relativeHumidity(tC: number, tdC: number): number {
  const a = 17.625, b = 243.04;
  const e = (t: number) => Math.exp((a * t) / (b + t));
  return Math.max(0, Math.min(100, 100 * (e(tdC) / e(tC))));
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
