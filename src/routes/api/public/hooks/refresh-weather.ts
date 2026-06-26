import { createFileRoute } from "@tanstack/react-router";
import { refreshWeatherCache } from "@/lib/weather.functions";

/**
 * Scheduled refresh of the OGIMET SYNOP cache for Sofia.
 * Called by pg_cron every 30 minutes; safe to invoke manually for testing.
 *
 * Under /api/public/* so it bypasses the published-site auth gate. The
 * handler is idempotent and only writes to a single cache row.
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
  const result = await refreshWeatherCache();
  return new Response(JSON.stringify({ ...result, at: new Date().toISOString() }), {
    status: result.ok ? 200 : 502,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
