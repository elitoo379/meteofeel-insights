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

export type WeatherPanel = {
  ok: boolean;
  observed?: { temp: number; pressure: number; humidity: number; wind: number; time: string };
  normal?: { temp: number; pressure: number; humidity: number; wind: number };
  anomaly?: { temp: number; pressure: number; humidity: number; wind: number };
  source?: {
    name: string;       // e.g. "OGIMET SYNOP"
    station: string;    // e.g. "Sofia (WMO 15614)"
    url: string;        // link to the report
    normalsNote: string;
  };
  error?: string;
};

/**
 * Fetch the latest SYNOP report for Sofia (WMO block 15614) from OGIMET
 * and parse temperature, dewpoint, MSL pressure and surface wind. Relative
 * humidity is derived from T and Td via the Magnus–Tetens formula
 * (Alduchov & Eskridge 1996 coefficients: a=17.625, b=243.04).
 *
 * SYNOP reference: WMO FM-12 code; group layout used here is
 *   AAXX YYGGiw IIiii iRixhVV Nddff 1snTTT 2snTdTdTd 3P0P0P0P0 4PPPP ...
 */
export const getSofiaWeather = createServerFn({ method: "GET" }).handler(async (): Promise<WeatherPanel> => {
  const STATION = "15614"; // Sofia (Observatory), Bulgaria
  try {
    // Pull the last ~12 h so we always have at least one report (SYNOPs are
    // issued every 3 h, sometimes with publication delay).
    const end = new Date();
    const begin = new Date(end.getTime() - 12 * 3600 * 1000);
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}${String(d.getUTCHours()).padStart(2, "0")}00`;
    const url = `https://www.ogimet.com/cgi-bin/getsynop?block=${STATION}&begin=${fmt(begin)}&end=${fmt(end)}`;
    const res = await fetch(url, { headers: { "user-agent": "MeteoPulse/1.0 (research)" } });
    if (!res.ok) return { ok: false, error: `OGIMET HTTP ${res.status}` };
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return { ok: false, error: "no SYNOP reports returned" };

    // Walk newest → oldest; take the first parseable one.
    for (let i = lines.length - 1; i >= 0; i--) {
      const parsed = parseSynopLine(lines[i]);
      if (parsed) {
        const month = parsed.time.getUTCMonth() + 1;
        const n = SOFIA_NORMALS[month];
        const observed = {
          temp: round1(parsed.temp),
          pressure: Math.round(parsed.pressure),
          humidity: Math.round(parsed.humidity),
          wind: round1(parsed.wind),
          time: parsed.time.toISOString(),
        };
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
            url,
            normalsNote: "Climate normals 1991–2020 (WMO reference period)",
          },
        };
      }
    }
    return { ok: false, error: "could not parse any SYNOP report" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "unknown" };
  }
});

type Parsed = { time: Date; temp: number; pressure: number; humidity: number; wind: number };

function parseSynopLine(line: string): Parsed | null {
  // CSV header from OGIMET: STATION,YYYY,MM,DD,HH,MIN,REPORT
  const parts = line.split(",");
  if (parts.length < 7) return null;
  const [, y, mo, d, h] = parts;
  const time = new Date(Date.UTC(+y, +mo - 1, +d, +h, 0, 0));
  const report = parts.slice(6).join(",").replace(/=+$/g, "").trim();
  const tokens = report.split(/\s+/);
  const idxStation = tokens.indexOf("15614");
  if (idxStation < 0) return null;
  const dayHourGroup = tokens[idxStation - 1]; // YYGGiw
  if (!dayHourGroup || dayHourGroup.length !== 5) return null;
  const iw = +dayHourGroup[4]; // 1 or 4 → m/s, 0 or 3 → knots

  // Section 1 groups start after iRixhVV (one after station).
  const body = tokens.slice(idxStation + 2);

  let temp: number | null = null;
  let dew: number | null = null;
  let pressure: number | null = null;
  let wind: number | null = null;

  // Nddff is the first group after iRixhVV; we already skipped iRixhVV above.
  // Actually body[0] IS Nddff. Parse it for wind speed.
  if (body[0] && body[0].length === 5 && /^[0-9/]{5}$/.test(body[0])) {
    const ff = body[0].slice(3, 5);
    if (/^\d{2}$/.test(ff)) {
      let v = +ff;
      // ff=99 → look for 00fff extension
      if (v === 99) {
        for (const g of body.slice(1, 5)) {
          if (/^00\d{3}$/.test(g)) { v = +g.slice(2); break; }
        }
      }
      wind = iw === 1 || iw === 4 ? v : v * 0.514444; // knots → m/s
    }
  }

  // Section 1 groups follow Nddff. Skip body[0] (Nddff) and stop at "333"/"555".
  for (const g of body.slice(1)) {
    if (g === "333" || g === "555" || g === "222") break;
    if (g.length !== 5) continue;
    const head = g[0];
    if (head === "1" && temp === null && /^1[01]\d{3}$/.test(g)) {
      const sn = +g[1];
      temp = (+g.slice(2)) / 10 * (sn === 1 ? -1 : 1);
    } else if (head === "2" && dew === null && /^2[01]\d{3}$/.test(g)) {
      const sn = +g[1];
      dew = (+g.slice(2)) / 10 * (sn === 1 ? -1 : 1);
    } else if (head === "4" && pressure === null && /^4\d{4}$/.test(g)) {
      // 4PPPP — MSL pressure in 0.1 hPa with implicit leading 9 or 10.
      const ppp = +g.slice(1);
      // Heuristic: first digit ≥5 → 9xxxx else 10xxxx
      pressure = (g[1] >= "5" ? 9000 + ppp : 10000 + ppp) / 10;
    }
  }

  if (temp === null || dew === null || pressure === null || wind === null) return null;
  const humidity = relativeHumidity(temp, dew);
  return { time, temp, pressure, humidity, wind };
}

/** Magnus–Tetens with Alduchov–Eskridge (1996) coefficients. */
function relativeHumidity(tC: number, tdC: number): number {
  const a = 17.625, b = 243.04;
  const e = (t: number) => Math.exp((a * t) / (b + t));
  return Math.max(0, Math.min(100, 100 * (e(tdC) / e(tC))));
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
