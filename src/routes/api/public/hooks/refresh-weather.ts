import { createFileRoute } from "@tanstack/react-router";

/**
 * Scheduled refresh of the OGIMET SYNOP cache for Sofia. Called every 30 min
 * by pg_cron. Idempotent; only writes a single row in `weather_cache`.
 * Lives under /api/public/* so it bypasses the published-site auth gate.
 */
export const Route = createFileRoute("/api/public/hooks/refresh-weather")({
  server: {
    handlers: {
      GET: async () => handle(),
      POST: async () => handle(),
    },
  },
});

async function handle() {
  const { refreshWeatherCache } = await import("@/lib/weather-refresh.server");
  const result = await refreshWeatherCache();
  return new Response(JSON.stringify({ ...result, at: new Date().toISOString() }), {
    status: result.ok ? 200 : 502,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
