import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSofiaWeather } from "@/lib/weather.functions";
import { useI18n } from "@/lib/i18n";
import { AlertTriangle, Clock, Droplets, Gauge, MapPin, RefreshCw, Thermometer, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";

const REFRESH_MS = 15 * 60 * 1000;

export function WeatherPanel() {
  const { t, lang } = useI18n();
  const fn = useServerFn(getSofiaWeather);
  const qc = useQueryClient();
  const { data, isLoading, isFetching, refetch, error } = useQuery({
    queryKey: ["sofia-weather"],
    queryFn: () => fn(),
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const hardError = !!error || (data && !data.ok);
  const stale = !!data?.ok && !!data.stale;
  const showBanner = hardError || stale || !!data?.lastError;

  // Force a real refresh: hit the public refresh hook so OGIMET is re-queried
  // and the cache row is rewritten before we re-read it.
  const handleRefresh = useCallback(async () => {
    try {
      await fetch("/api/public/hooks/refresh-weather", {
        method: "POST",
        headers: { "Cache-Control": "no-store" },
      });
    } catch {
      // Non-fatal: still refetch — if OGIMET is down we'll show the banner.
    }
    await qc.invalidateQueries({ queryKey: ["sofia-weather"] });
    await refetch();
    // Weather-vs-norms charts on /my-data derive from the same observations.
    await qc.invalidateQueries({ queryKey: ["admin-responses"] });
    await qc.invalidateQueries({ queryKey: ["weather-cache-status"] });
  }, [qc, refetch]);

  // Automatic server-side refresh on the same 15 min cadence as the query,
  // so the panel pulls a new SYNOP without any manual click.
  useEffect(() => {
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void handleRefresh();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [handleRefresh]);

  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card/90 p-3 shadow-sm backdrop-blur-sm sm:p-5">
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h3 className="font-display text-base font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" />
            {t("weather_title")}
          </span>
        </h3>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <span className="hidden text-[11px] uppercase tracking-wider text-muted-foreground min-[360px]:inline">
            {lang === "bg" ? "Норма 1991–2020" : "Normal 1991–2020"}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 gap-1.5 px-0 text-[11px] sm:h-7 sm:w-auto sm:px-2"
            onClick={handleRefresh}
            disabled={isFetching}
            aria-label={lang === "bg" ? "Обнови" : "Refresh"}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{lang === "bg" ? "Обнови" : "Refresh"}</span>
          </Button>
        </div>
      </div>


      {showBanner && (
        <div
          role="status"
          className={`mb-4 flex items-start gap-2 rounded-xl border px-3 py-2 text-[12px] leading-relaxed ${
            hardError
              ? "border-anomaly/40 bg-anomaly/10 text-anomaly"
              : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          }`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            {hardError && (
              <p className="font-medium">
                {lang === "bg"
                  ? "Източникът OGIMET е временно недостъпен. Моля, опитайте отново по-късно."
                  : "OGIMET is temporarily unavailable. Please retry shortly."}
              </p>
            )}
            {!hardError && stale && (
              <p className="font-medium">
                {lang === "bg"
                  ? `Показваме последно известно наблюдение. Очаквана честота: 3 ч. Стане ли стара над ${data!.staleAfterMin} мин — данните се маркират като остарели.`
                  : `Showing last known observation. SYNOP reports are 3-hourly; values older than ${data!.staleAfterMin} min are flagged as stale.`}
              </p>
            )}
            {data?.lastError && (
              <p className="mt-0.5 opacity-80">
                {lang === "bg" ? "Последна грешка: " : "Last error: "}
                <code className="font-mono text-[11px]">{data.lastError}</code>
              </p>
            )}
            {error && (
              <p className="mt-0.5 opacity-80">
                <code className="font-mono text-[11px]">{(error as Error).message}</code>
              </p>
            )}
          </div>
        </div>
      )}

      {isLoading && <p className="text-sm text-muted-foreground">{t("weather_loading")}</p>}

      {data?.ok && data.observed && data.normal && data.anomaly && (
        <div className={`grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-4 sm:gap-3 ${stale ? "opacity-70" : ""}`}>
          <Metric icon={<Thermometer className="h-4 w-4" />} label={t("weather_temp")}
            value={`${data.observed.temp}°C`} normal={`${data.normal.temp}°C`}
            anomaly={data.anomaly.temp} unit="°C" tolerance={1.5} />
          <Metric icon={<Gauge className="h-4 w-4" />} label={t("weather_pressure")}
            value={`${data.observed.pressure} hPa`} normal={`${data.normal.pressure} hPa`}
            anomaly={data.anomaly.pressure} unit=" hPa" tolerance={5} />
          <Metric icon={<Droplets className="h-4 w-4" />} label={t("weather_humidity")}
            value={`${data.observed.humidity}%`} normal={`${data.normal.humidity}%`}
            anomaly={data.anomaly.humidity} unit="%" tolerance={8} />
          <Metric icon={<Wind className="h-4 w-4" />} label={t("weather_wind")}
            value={`${data.observed.wind} m/s`} normal={`${data.normal.wind} m/s`}
            anomaly={data.anomaly.wind} unit=" m/s" tolerance={1.5} />
        </div>
      )}

      {data?.ok && data.source && (
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          {lang === "bg" ? "Източник: " : "Source: "}
          <a href={data.source.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted hover:text-foreground">
            {data.source.name}
          </a>
          {" · "}{data.source.station}
          {data.observed?.time && (
            <> · <Clock className="-mt-0.5 inline h-3 w-3" /> {lang === "bg" ? "наблюдение" : "obs"} {fmtUtc(data.observed.time)}</>
          )}
          {data.fetchedAt && (
            <> · {lang === "bg" ? "обновено" : "fetched"} {relative(data.fetchedAt, lang)}</>
          )}
          <br />
          {data.source.normalsNote}
          {lang === "bg" ? " · влажност, изчислена от T и Td (Magnus–Tetens)." : " · humidity derived from T and Td (Magnus–Tetens)."}
        </p>
      )}
    </div>
  );
}

function fmtUtc(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

function relative(iso: string, lang: "bg" | "en") {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.round(diff / 60000);
  if (m < 1) return lang === "bg" ? "току-що" : "just now";
  if (m < 60) return lang === "bg" ? `преди ${m} мин` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return lang === "bg" ? `преди ${h} ч` : `${h} h ago`;
  const d = Math.round(h / 24);
  return lang === "bg" ? `преди ${d} дни` : `${d} d ago`;
}

function Metric({
  icon, label, value, normal, anomaly, unit, tolerance,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  normal: string;
  anomaly: number;
  unit: string;
  tolerance: number;
}) {
  const { t } = useI18n();
  const abs = Math.abs(anomaly);
  let tone: "above" | "below" | "norm" = "norm";
  let txt = t("near_norm");
  if (abs > tolerance) {
    if (anomaly > 0) { tone = "above"; txt = t("above_norm"); }
    else { tone = "below"; txt = t("below_norm"); }
  }
  const colorClass = tone === "above" ? "text-above" : tone === "below" ? "text-below" : "text-norm";
  const sign = anomaly > 0 ? "+" : "";
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-background/60 p-3">
      <div className="flex min-w-0 items-center gap-1.5 break-words text-[10px] uppercase tracking-wide text-muted-foreground sm:text-[11px]">
        {icon}{label}
      </div>
      <div className="mt-1 break-words font-display text-lg font-semibold tabular-nums sm:text-xl">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">norm {normal}</div>
      <div className={`mt-1.5 text-[11px] font-medium tabular-nums ${colorClass}`}>
        {sign}{anomaly}{unit} · {txt}
      </div>
    </div>
  );
}
