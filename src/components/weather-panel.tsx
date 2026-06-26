import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSofiaWeather } from "@/lib/weather.functions";
import { useI18n } from "@/lib/i18n";
import { Thermometer, Gauge, Droplets, Wind, MapPin } from "lucide-react";

export function WeatherPanel() {
  const { t, lang } = useI18n();
  const fn = useServerFn(getSofiaWeather);
  const { data, isLoading } = useQuery({
    queryKey: ["sofia-weather"],
    queryFn: () => fn(),
    refetchInterval: 15 * 60 * 1000,
    staleTime: 10 * 60 * 1000,
  });

  return (
    <div className="rounded-2xl border border-border bg-card/90 p-5 shadow-sm backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-base font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" />
            {t("weather_title")}
          </span>
        </h3>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {lang === "bg" ? "Норма 1991–2020" : "Normal 1991–2020"}
        </span>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">{t("weather_loading")}</p>}
      {!isLoading && (!data || !data.ok) && (
        <p className="text-sm text-muted-foreground">{t("weather_unavailable")}</p>
      )}

      {data?.ok && data.observed && data.normal && data.anomaly && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric
            icon={<Thermometer className="h-4 w-4" />}
            label={t("weather_temp")}
            value={`${data.observed.temp}°C`}
            normal={`${data.normal.temp}°C`}
            anomaly={data.anomaly.temp}
            unit="°C"
            tolerance={1.5}
          />
          <Metric
            icon={<Gauge className="h-4 w-4" />}
            label={t("weather_pressure")}
            value={`${data.observed.pressure} hPa`}
            normal={`${data.normal.pressure} hPa`}
            anomaly={data.anomaly.pressure}
            unit=" hPa"
            tolerance={5}
          />
          <Metric
            icon={<Droplets className="h-4 w-4" />}
            label={t("weather_humidity")}
            value={`${data.observed.humidity}%`}
            normal={`${data.normal.humidity}%`}
            anomaly={data.anomaly.humidity}
            unit="%"
            tolerance={8}
          />
          <Metric
            icon={<Wind className="h-4 w-4" />}
            label={t("weather_wind")}
            value={`${data.observed.wind} m/s`}
            normal={`${data.normal.wind} m/s`}
            anomaly={data.anomaly.wind}
            unit=" m/s"
            tolerance={1.5}
          />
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
            <> · {lang === "bg" ? "наблюдение" : "obs"} {new Date(data.observed.time).toUTCString().replace(":00 GMT", " UTC")}</>
          )}
          <br />
          {data.source.normalsNote}
          {lang === "bg" ? " · влажност, изчислена от T и Td (Magnus–Tetens)." : " · humidity derived from T and Td (Magnus–Tetens)."}
        </p>
      )}
    </div>
  );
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
    <div className="rounded-xl border border-border/60 bg-background/60 p-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 font-display text-xl font-semibold tabular-nums">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">norm {normal}</div>
      <div className={`mt-1.5 text-[11px] font-medium tabular-nums ${colorClass}`}>
        {sign}{anomaly}{unit} · {txt}
      </div>
    </div>
  );
}
