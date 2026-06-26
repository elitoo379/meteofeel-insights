import { supabaseAdmin } from "@/integrations/supabase/client.server";

const STATION = "15614";

export async function refreshWeatherCache(): Promise<{ ok: boolean; error?: string }> {
  const live = await fetchSynopFromOgimet();
  if (!live.ok) {
    await supabaseAdmin
      .from("weather_cache")
      .upsert(
        { station: STATION, payload: {}, last_error: live.error, fetched_at: new Date().toISOString() },
        { onConflict: "station", ignoreDuplicates: true },
      );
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

type Observed = { temp: number; pressure: number; humidity: number; wind: number; time: string };
type LiveResult = { ok: true; observed: Observed } | { ok: false; error: string };

async function fetchSynopFromOgimet(): Promise<LiveResult> {
  try {
    const end = new Date();
    const begin = new Date(end.getTime() - 12 * 3600 * 1000);
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}00`;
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

function pad(n: number) { return String(n).padStart(2, "0"); }
function round1(n: number) { return Math.round(n * 10) / 10; }
