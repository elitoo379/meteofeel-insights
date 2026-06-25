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
  error?: string;
};

export const getSofiaWeather = createServerFn({ method: "GET" }).handler(async (): Promise<WeatherPanel> => {
  try {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=42.6977&longitude=23.3219" +
      "&current=temperature_2m,relative_humidity_2m,pressure_msl,wind_speed_10m" +
      "&wind_speed_unit=ms&timezone=Europe%2FSofia";
    const res = await fetch(url, { headers: { "user-agent": "MeteoPulse/1.0" } });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const json = (await res.json()) as {
      current: {
        time: string;
        temperature_2m: number;
        relative_humidity_2m: number;
        pressure_msl: number;
        wind_speed_10m: number;
      };
    };
    const c = json.current;
    const month = new Date(c.time).getMonth() + 1;
    const n = SOFIA_NORMALS[month];
    const observed = {
      temp: round1(c.temperature_2m),
      pressure: Math.round(c.pressure_msl),
      humidity: Math.round(c.relative_humidity_2m),
      wind: round1(c.wind_speed_10m),
      time: c.time,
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
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "unknown" };
  }
});

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
