import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listResponses, exportResponsesCsv, forceRefreshWeather, getWeatherCacheStatus, checkResearchAccess,
  type AdminResponse, type CacheStatus,
} from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { QUESTIONS } from "@/lib/survey-questions";
import { WeatherPanel } from "@/components/weather-panel";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Activity, AlertTriangle, CalendarRange, CheckCircle2, ChevronDown, Clock, Download, Filter, Loader2, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  ReferenceArea, ReferenceLine, LineChart, Line, Legend, Cell,
} from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/my-data")({
  head: () => ({ meta: [
    { title: "Резултати · Метеочувствителност" },
    { name: "description", content: "Защитено изследователско табло с резултати и метеорологични съпоставки." },
    { property: "og:title", content: "Резултати · Метеочувствителност" },
    { property: "og:description", content: "Защитено изследователско табло с резултати и метеорологични съпоставки." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: MyData,
});

type Period = "7" | "30" | "90" | "all";
type SexFilter = "all" | "male" | "female" | "prefer_not_to_say";
type AgeFilter = "all" | "<18" | "18-24" | "25-34" | "35-44" | "45-54" | "55-64" | "65+";

function ageBucket(a: number): Exclude<AgeFilter, "all"> {
  return a < 18 ? "<18" : a < 25 ? "18-24" : a < 35 ? "25-34" : a < 45 ? "35-44" : a < 55 ? "45-54" : a < 65 ? "55-64" : "65+";
}

// Map an AgeFilter bucket to the equivalent inclusive [minAge, maxAge] range,
// so the server can filter without knowing the UI bucket labels.
function ageBucketRange(b: AgeFilter): { minAge?: number; maxAge?: number } {
  switch (b) {
    case "all": return {};
    case "<18": return { minAge: 1, maxAge: 17 };
    case "18-24": return { minAge: 18, maxAge: 24 };
    case "25-34": return { minAge: 25, maxAge: 34 };
    case "35-44": return { minAge: 35, maxAge: 44 };
    case "45-54": return { minAge: 45, maxAge: 54 };
    case "55-64": return { minAge: 55, maxAge: 64 };
    case "65+": return { minAge: 65, maxAge: 120 };
  }
}

function MyData() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [authChecked, setAuthChecked] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [lastRealtimeAt, setLastRealtimeAt] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "live" | "error">("connecting");
  const [rtReconnectNonce, setRtReconnectNonce] = useState(0);


  useEffect(() => {
    let unsub: (() => void) | undefined;
    supabase.auth.getSession().then(({ data }) => {
      setAuthed(!!data.session);
      setAuthChecked(true);
      if (!data.session) navigate({ to: "/auth" });
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setAuthed(!!s));
    unsub = () => data.subscription.unsubscribe();
    return () => unsub?.();
  }, [navigate]);

  // Server-validated researcher role: the dashboard renders only for authorised
  // accounts; every data call is independently authorised server-side.
  const accessQuery = useQuery({
    queryKey: ["research-access"],
    queryFn: () => checkResearchAccess(),
    enabled: authed,
    retry: false,
    staleTime: 60_000,
  });

  const responsesQuery = useQuery({
    queryKey: ["admin-responses"],
    queryFn: () => listResponses(),
    enabled: authed && accessQuery.data?.allowed === true,
    retry: false,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  // Auto-refresh charts when a new anonymous or signed-in response is inserted,
  // so the dashboard stays in sync with the survey without a manual reload.
  useEffect(() => {
    if (!authed) return;
    setRealtimeStatus("connecting");
    const channel = supabase
      .channel(`survey_responses_dashboard_${rtReconnectNonce}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "survey_responses" },
        () => {
          setLastRealtimeAt(new Date().toISOString());
          queryClient.invalidateQueries({ queryKey: ["admin-responses"] });
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setRealtimeStatus("error");
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [authed, queryClient, rtReconnectNonce]);

  const reconnectRealtime = () => setRtReconnectNonce((n) => n + 1);


  type ExportArgs = {
    startDate?: string;
    endDate?: string;
    sex?: "male" | "female" | "prefer_not_to_say";
    minAge?: number;
    maxAge?: number;
  };

  const exportMutation = useMutation({
    mutationFn: (args: ExportArgs) => exportResponsesCsv({ data: args }),
    onSuccess: (res) => {
      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = res.filename; a.click();
      URL.revokeObjectURL(url);
      toast.success(`${t("export_success")} ${res.rowCount}`);
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const [period, setPeriod] = useState<Period>("30");
  const [sexFilter, setSexFilter] = useState<SexFilter>("all");
  const [ageFilter, setAgeFilter] = useState<AgeFilter>("all");
  const [rangeStart, setRangeStart] = useState<string>("");
  const [rangeEnd, setRangeEnd] = useState<string>("");

  // Build a filter payload matching the current dashboard filters,
  // so "Current filters" export mirrors what the user actually sees.
  const currentFilterPayload = (): ExportArgs => {
    const payload: ExportArgs = {};
    if (period !== "all") {
      const cutoff = new Date(Date.now() - Number(period) * 86400000);
      payload.startDate = cutoff.toISOString();
    }
    if (sexFilter !== "all") payload.sex = sexFilter;
    Object.assign(payload, ageBucketRange(ageFilter));
    return payload;
  };

  const exportAll = () => exportMutation.mutate({});
  const exportFiltered = () => exportMutation.mutate(currentFilterPayload());
  const exportRange = () => {
    if (!rangeStart && !rangeEnd) {
      toast.error(t("export_range"));
      return;
    }
    if (rangeStart && rangeEnd && rangeStart > rangeEnd) {
      toast.error(t("export_range"));
      return;
    }
    exportMutation.mutate({
      ...(rangeStart ? { startDate: rangeStart } : {}),
      ...(rangeEnd ? { endDate: rangeEnd } : {}),
    });
  };

  const filtered = useMemo(() => {
    const all = responsesQuery.data ?? [];
    const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
    return all.filter((r) => {
      if (cutoff && new Date(r.created_at).getTime() < cutoff) return false;
      if (sexFilter !== "all" && r.sex !== sexFilter) return false;
      if (ageFilter !== "all" && ageBucket(r.age) !== ageFilter) return false;
      return true;
    });
  }, [responsesQuery.data, period, sexFilter, ageFilter]);


  if (!authChecked || !authed || (accessQuery.isPending && !accessQuery.isError)) {
    return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (accessQuery.isError || !accessQuery.data?.allowed) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-anomaly" />
        <h1 className="mt-4 font-display text-2xl font-semibold">
          {lang === "bg" ? "Ограничен достъп" : "Restricted access"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === "bg"
            ? "Изследователското табло, индивидуалните записи и експортите са достъпни единствено за упълномощени изследователи."
            : "The research dashboard, individual responses, and exports are available only to authorised researchers."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/my-diary"><Button variant="outline">{lang === "bg" ? "Моят дневник" : "My diary"}</Button></Link>
          <Link to="/"><Button variant="outline">{t("back_home")}</Button></Link>
        </div>
      </div>
    );
  }
  if (responsesQuery.error) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-anomaly" />
        <h1 className="mt-4 font-display text-2xl font-semibold">{lang === "bg" ? "Нямате достъп" : "Access denied"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{(responsesQuery.error as Error).message}</p>
        <Link to="/" className="mt-6 inline-block"><Button variant="outline">{t("back_home")}</Button></Link>
      </div>
    );
  }


  const total = filtered.length;
  const meanAge = total ? (filtered.reduce((s, r) => s + r.age, 0) / total).toFixed(1) : "—";
  const withEmail = filtered.filter((r) => r.email).length;

  return (
    <section className="mx-auto max-w-6xl px-3 py-8 sm:px-4 sm:py-10">
      <header className="mb-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h1 className="min-w-0 break-words font-display text-2xl font-bold sm:text-4xl">{t("dashboard_title")}</h1>
          <LiveStatusChip
            status={realtimeStatus}
            lastRealtimeAt={lastRealtimeAt}
            lang={lang}
            t={t}
            onReconnect={reconnectRealtime}
          />
        </div>
        <WeatherPanel />
      </header>

      <div className="mb-8">
        <CacheStatusPanel authed={authed} />
      </div>



      <div
        role="region"
        aria-label={t("filters_region_label")}
        className="mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-border bg-card p-4 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-end"
      >
        <div className="min-w-0 sm:min-w-[180px]">
          <Label htmlFor="filter-period" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("filter_period")}
          </Label>
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger id="filter-period" aria-label={t("filter_period")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">{t("last_7d")}</SelectItem>
              <SelectItem value="30">{t("last_30d")}</SelectItem>
              <SelectItem value="90">{t("last_90d")}</SelectItem>
              <SelectItem value="all">{t("all_time")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 sm:min-w-[180px]">
          <Label htmlFor="filter-sex" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("filter_sex")}
          </Label>
          <Select value={sexFilter} onValueChange={(v) => setSexFilter(v as SexFilter)}>
            <SelectTrigger id="filter-sex" aria-label={t("filter_sex")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("filter_all")}</SelectItem>
              <SelectItem value="female">{t("sex_female")}</SelectItem>
              <SelectItem value="male">{t("sex_male")}</SelectItem>
              <SelectItem value="prefer_not_to_say">{t("sex_na")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 sm:min-w-[180px]">
          <Label htmlFor="filter-age" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("filter_age")}
          </Label>
          <Select value={ageFilter} onValueChange={(v) => setAgeFilter(v as AgeFilter)}>
            <SelectTrigger id="filter-age" aria-label={t("filter_age")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("age_all")}</SelectItem>
              <SelectItem value="<18">&lt;18</SelectItem>
              <SelectItem value="18-24">18–24</SelectItem>
              <SelectItem value="25-34">25–34</SelectItem>
              <SelectItem value="35-44">35–44</SelectItem>
              <SelectItem value="45-54">45–54</SelectItem>
              <SelectItem value="55-64">55–64</SelectItem>
              <SelectItem value="65+">65+</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 min-[360px]:col-span-2 sm:ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                disabled={exportMutation.isPending}
                className="w-full gap-2 sm:w-auto"
                aria-label={t("export_options")}
              >
                {exportMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {t("export_csv")}
                <ChevronDown className="h-4 w-4 opacity-70" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>{t("export_options")}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={exportAll} className="flex flex-col items-start gap-0.5">
                <span className="flex items-center gap-2 font-medium">
                  <Download className="h-4 w-4" aria-hidden="true" /> {t("export_all")}
                </span>
                <span className="text-xs text-muted-foreground">{t("export_all_hint")}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={exportFiltered} className="flex flex-col items-start gap-0.5">
                <span className="flex items-center gap-2 font-medium">
                  <Filter className="h-4 w-4" aria-hidden="true" /> {t("export_filtered")}
                </span>
                <span className="text-xs text-muted-foreground">{t("export_filtered_hint")}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <div
                className="px-2 py-2"
                // Keep the menu open while the user picks dates and hits the range button.
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
              >
                <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                  <CalendarRange className="h-4 w-4" aria-hidden="true" /> {t("export_range")}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="export-start" className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {t("export_range_from")}
                    </Label>
                    <Input
                      id="export-start"
                      type="date"
                      value={rangeStart}
                      max={rangeEnd || undefined}
                      onChange={(e) => setRangeStart(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="export-end" className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {t("export_range_to")}
                    </Label>
                    <Input
                      id="export-end"
                      type="date"
                      value={rangeEnd}
                      min={rangeStart || undefined}
                      onChange={(e) => setRangeEnd(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  size="sm"
                  className="mt-3 w-full gap-2"
                  onClick={exportRange}
                  disabled={exportMutation.isPending || (!rangeStart && !rangeEnd)}
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> {t("export_range_apply")}
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>


      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label={t("total_responses")} value={String(total)} />
        <Stat label={t("avg_age")} value={String(meanAge)} unit={lang === "bg" ? "години" : "yrs"} />
        <Stat label={t("with_email")} value={`${withEmail}/${total || 0}`} />
      </div>

      <SymptomMeansChart
        data={filtered}
        lang={lang}
        t={t}
        loading={responsesQuery.isLoading}
        error={responsesQuery.error as Error | null}
        onRetry={() => responsesQuery.refetch()}
      />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <WeatherVsNormsChart
          data={filtered}
          lang={lang}
          t={t}
          loading={responsesQuery.isLoading}
          error={responsesQuery.error as Error | null}
          onRetry={() => responsesQuery.refetch()}
        />
        <TempAnomalyOverTimeChart
          data={filtered}
          lang={lang}
          t={t}
          loading={responsesQuery.isLoading}
          error={responsesQuery.error as Error | null}
          onRetry={() => responsesQuery.refetch()}
        />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ResponsesOverTimeChart
          data={filtered}
          lang={lang}
          t={t}
          loading={responsesQuery.isLoading}
          error={responsesQuery.error as Error | null}
          onRetry={() => responsesQuery.refetch()}
        />
        <AgeDistributionChart
          data={filtered}
          lang={lang}
          t={t}
          loading={responsesQuery.isLoading}
          error={responsesQuery.error as Error | null}
          onRetry={() => responsesQuery.refetch()}
        />
      </div>

      <PerResponseWeatherTable
        data={filtered}
        lang={lang}
        loading={responsesQuery.isLoading}
        error={responsesQuery.error as Error | null}
        onRetry={() => responsesQuery.refetch()}
      />
    </section>
  );
}

function LiveStatusChip({
  status, lastRealtimeAt, lang, t, onReconnect,
}: {
  status: "connecting" | "live" | "error";
  lastRealtimeAt: string | null;
  lang: "bg" | "en";
  t: (k: any) => string;
  onReconnect: () => void;
}) {
  const tone =
    status === "live" ? "text-norm"
    : status === "error" ? "text-anomaly"
    : "text-muted-foreground";
  const Icon = status === "error" ? WifiOff : Activity;
  const spin = status === "connecting" ? "animate-pulse" : "";
  const label =
    status === "connecting" ? t("live_connecting")
    : status === "error" ? t("live_error")
    : lastRealtimeAt
      ? `${t("last_live_update")}: ${relative(lastRealtimeAt, lang)}`
      : t("waiting_live_update");
  return (
    <div
      className="inline-flex max-w-full items-start gap-2 self-start rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground"
      title={lastRealtimeAt ? fmtLocal(lastRealtimeAt, lang) : undefined}
      role="status"
      aria-live="polite"
    >
      <Icon className={`h-4 w-4 ${tone} ${spin}`} aria-hidden="true" />
      <span className="min-w-0 break-words">{label}</span>
      {status === "error" && (
        <button
          type="button"
          onClick={onReconnect}
          className="ml-1 rounded-full border border-border/70 px-2 py-0.5 text-xs font-medium text-foreground hover:bg-accent"
        >
          {t("live_reconnect")}
        </button>
      )}
    </div>
  );
}

function CacheStatusPanel({ authed }: { authed: boolean }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const statusFn = useServerFn(getWeatherCacheStatus);
  const refreshFn = useServerFn(forceRefreshWeather);

  const status = useQuery<CacheStatus>({
    queryKey: ["weather-cache-status"],
    queryFn: () => statusFn(),
    enabled: authed,
    retry: false,
    refetchInterval: 60_000,
  });

  const refresh = useMutation({
    mutationFn: () => refreshFn(),
    onSuccess: (res) => {
      if (res.ok) toast.success(t("refresh_ok"));
      else toast.error(`${t("refresh_failed")}${res.error ? `: ${res.error}` : ""}`);
      qc.invalidateQueries({ queryKey: ["weather-cache-status"] });
      qc.invalidateQueries({ queryKey: ["sofia-weather"] });
    },
    onError: (e) => toast.error(`${t("refresh_failed")}: ${(e as Error).message}`),
  });

  const s = status.data ?? null;
  const hasError = !!s?.last_error;

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold">{t("cache_status_title")}</h3>
        <Button
          size="sm"
          onClick={() => refresh.mutate()}
          disabled={refresh.isPending}
          className="gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refresh.isPending ? "animate-spin" : ""}`} />
          {refresh.isPending ? t("refresh_running") : t("refresh_now")}
        </Button>
      </div>

      {!s ? (
        <p className="text-sm text-muted-foreground">{t("cache_none")}</p>
      ) : (
        <dl className="grid gap-3 sm:grid-cols-3">
          <Field icon={<Clock className="h-3.5 w-3.5" />} label={t("cache_observed_at")}
            value={s.observed_at ? fmtUtc(s.observed_at) : "—"} />
          <Field icon={<Clock className="h-3.5 w-3.5" />} label={t("cache_fetched_at")}
            value={`${fmtLocal(s.fetched_at, lang)} · ${relative(s.fetched_at, lang)}`} />
          <Field
            icon={hasError ? <AlertTriangle className="h-3.5 w-3.5 text-anomaly" /> : <CheckCircle2 className="h-3.5 w-3.5 text-norm" />}
            label={t("cache_last_error")}
            value={s.last_error ?? (lang === "bg" ? "няма" : "none")}
            tone={hasError ? "error" : "ok"}
          />
        </dl>
      )}
    </div>
  );
}

function Field({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: "error" | "ok" }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-3">
      <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">{icon}{label}</dt>
      <dd className={`mt-1 font-mono text-[12px] tabular-nums ${tone === "error" ? "text-anomaly" : "text-foreground"}`}>{value}</dd>
    </div>
  );
}

function fmtUtc(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}
function fmtLocal(iso: string, lang: "bg" | "en") {
  return new Date(iso).toLocaleString(lang === "bg" ? "bg-BG" : "en-GB");
}
function relative(iso: string, lang: "bg" | "en") {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return lang === "bg" ? "току-що" : "just now";
  if (m < 60) return lang === "bg" ? `преди ${m} мин` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return lang === "bg" ? `преди ${h} ч` : `${h} h ago`;
  const d = Math.round(h / 24);
  return lang === "bg" ? `преди ${d} дни` : `${d} d ago`;
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-3xl font-bold tabular-nums">
        {value}
        {unit && <span className="ml-1 text-base font-medium text-muted-foreground">{unit}</span>}
      </div>
    </div>
  );
}

function ChartCard({
  title, hint, children, ariaLabel, empty, loading, error, onRetry,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  ariaLabel?: string;
  empty?: boolean;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  return (
    <figure
      role="group"
      aria-label={ariaLabel ?? title}
      className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-5"
    >
      <figcaption className="mb-4">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </figcaption>
      <div className="h-[300px] min-w-0 w-full sm:h-[340px]" role="img" aria-label={ariaLabel ?? title}>
        {loading ? (
          <div
            className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
            aria-live="polite"
            aria-busy="true"
          >
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
            <span>{t("chart_loading")}</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-sm"
          >
            <AlertTriangle className="h-6 w-6 text-anomaly" aria-hidden="true" />
            <div className="text-foreground">{t("chart_error")}</div>
            <p className="max-w-sm text-xs text-muted-foreground break-words">{error.message}</p>
            {onRetry && (
              <Button size="sm" variant="outline" onClick={onRetry} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {t("chart_retry")}
              </Button>
            )}
          </div>
        ) : empty ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {t("chart_no_data")}
          </div>
        ) : (
          children
        )}
      </div>
    </figure>
  );
}

const tooltipStyle = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
};

function SymptomMeansChart({ data, lang, t, loading, error, onRetry }: { data: AdminResponse[]; lang: "bg" | "en"; t: (k: any) => string; loading?: boolean; error?: Error | null; onRetry?: () => void }) {
  const chartData = QUESTIONS.map((q) => {
    const vals = data.map((r) => Number(r.answers?.[q.key] ?? 0));
    const n = vals.length;
    const mean = n ? vals.reduce((a, b) => a + b, 0) / n : 0;
    const variance = n ? vals.reduce((s, v) => s + (v - mean) ** 2, 0) / n : 0;
    return {
      name: lang === "bg" ? q.bg : q.en,
      key: q.key,
      mean: Number(mean.toFixed(2)),
      sd: Number(Math.sqrt(variance).toFixed(2)),
      n,
    };
  });
  const empty = data.length === 0;
  const meanLabel = lang === "bg" ? "средно" : "mean";
  const sdLabel = lang === "bg" ? "ст. откл." : "SD";
  const nLabel = lang === "bg" ? "n" : "n";
  const unit = lang === "bg" ? "т." : "pts";
  return (
    <ChartCard title={t("chart_means")} hint={t("chart_means_hint")} empty={empty} loading={loading} error={error} onRetry={onRetry}>
      <ResponsiveContainer>
        <BarChart data={chartData} layout="vertical" margin={{ left: 24, right: 30, top: 8, bottom: 36 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            type="number"
            domain={[-10, 10]}
            ticks={[-10, -5, -2, 0, 2, 5, 10]}
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            label={{
              value: t("axis_mean_score"),
              position: "insideBottom",
              offset: -18,
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={160}
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            label={{
              value: t("axis_symptom"),
              angle: -90,
              position: "insideLeft",
              offset: 10,
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <ReferenceArea x1={-2} x2={2} fill="hsl(var(--norm))" fillOpacity={0.12}
            label={{ value: t("legend_neutral_band"), position: "insideTop", fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
          <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(_v: number, _k: string, entry: any) => {
              const p = entry?.payload ?? {};
              return [`${p.mean} ${unit}  ·  ${sdLabel} ${p.sd}  ·  ${nLabel}=${p.n}`, meanLabel];
            }}
          />
          <Legend
            verticalAlign="top"
            height={28}
            wrapperStyle={{ fontSize: 12 }}
            payload={[
              { value: t("legend_severe"), type: "square", color: "hsl(var(--anomaly))" },
              { value: t("legend_neutral_band"), type: "square", color: "hsl(var(--primary))" },
              { value: t("legend_wellbeing"), type: "square", color: "hsl(var(--norm))" },
            ]}
          />
          <Bar dataKey="mean" name={t("legend_mean")} radius={[0, 6, 6, 0]}>
            {chartData.map((d, i) => (
              <Cell key={i} fill={d.mean < -2 ? "hsl(var(--anomaly))" : d.mean > 2 ? "hsl(var(--norm))" : "hsl(var(--primary))"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function ResponsesOverTimeChart({ data, lang, t, loading, error, onRetry }: { data: AdminResponse[]; lang: "bg" | "en"; t: (k: any) => string; loading?: boolean; error?: Error | null; onRetry?: () => void }) {
  const map = new Map<string, number>();
  for (const r of data) {
    const d = new Date(r.created_at).toISOString().slice(0, 10);
    map.set(d, (map.get(d) ?? 0) + 1);
  }
  const chart = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date,
      shortDate: date.slice(5), // MM-DD
      count,
    }));
  const empty = chart.length === 0;
  const unit = lang === "bg" ? "бр." : "n";
  return (
    <ChartCard
      title={t("chart_responses_over_time")}
      hint={lang === "bg" ? "Брой подадени анкети за денонощие." : "Number of submitted responses per day."}
      empty={empty}
      loading={loading}
      error={error}
      onRetry={onRetry}
    >
      <ResponsiveContainer>
        <LineChart data={chart} margin={{ left: 8, right: 16, top: 8, bottom: 36 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="shortDate"
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            label={{
              value: t("axis_date"),
              position: "insideBottom",
              offset: -18,
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <YAxis
            allowDecimals={false}
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            width={56}
            label={{
              value: t("axis_responses_day"),
              angle: -90,
              position: "insideLeft",
              offset: 10,
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(_l, payload) => (payload && payload[0] ? (payload[0].payload as any).date : _l)}
            formatter={(v: number) => [`${v} ${unit}`, lang === "bg" ? "Отговори" : "Responses"]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="count"
            name={lang === "bg" ? "Отговори / ден" : "Responses / day"}
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function AgeDistributionChart({ data, lang, t, loading, error, onRetry }: { data: AdminResponse[]; lang: "bg" | "en"; t: (k: any) => string; loading?: boolean; error?: Error | null; onRetry?: () => void }) {
  const buckets = ["<18", "18–24", "25–34", "35–44", "45–54", "55–64", "65+"];
  const counts = Object.fromEntries(buckets.map((b) => [b, 0])) as Record<string, number>;
  for (const r of data) {
    const a = r.age;
    const b = a < 18 ? "<18" : a < 25 ? "18–24" : a < 35 ? "25–34" : a < 45 ? "35–44" : a < 55 ? "45–54" : a < 65 ? "55–64" : "65+";
    counts[b]++;
  }
  const total = data.length;
  const chart = buckets.map((b) => ({
    bucket: b,
    count: counts[b],
    pct: total ? Math.round((counts[b] / total) * 100) : 0,
  }));
  const empty = total === 0;
  const unit = lang === "bg" ? "лице" : "n";
  return (
    <ChartCard
      title={t("chart_distribution")}
      hint={lang === "bg" ? "Разпределение на анкетираните лица по възрастови групи (години)." : "Age groups (years)."}
      empty={empty}
      loading={loading}
      error={error}
      onRetry={onRetry}
    >
      <ResponsiveContainer>
        <BarChart data={chart} margin={{ left: 8, right: 16, top: 8, bottom: 36 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="bucket"
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            label={{
              value: t("axis_age_group"),
              position: "insideBottom",
              offset: -18,
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <YAxis
            allowDecimals={false}
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            width={56}
            label={{
              value: t("axis_participants"),
              angle: -90,
              position: "insideLeft",
              offset: 10,
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(_v: number, _k, entry: any) => {
              const p = entry?.payload ?? {};
              return [`${p.count} ${unit} (${p.pct}%)`, lang === "bg" ? "анкетирани лица" : "Participants"];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar
            dataKey="count"
            name={lang === "bg" ? "анкетирани лица (брой)" : "Participants (count)"}
            fill="hsl(var(--primary))"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// Sofia climate normals 1991–2020 (WMO reference period). Mirrors the values
// used server-side in src/lib/weather.functions.ts so anomaly maths on the
// dashboard match the homepage weather panel.
const SOFIA_NORMALS: Record<number, { temp: number; pressure: number; humidity: number; wind: number }> = {
  1: { temp: -0.4, pressure: 1019, humidity: 81, wind: 2.1 },
  2: { temp: 1.5, pressure: 1017, humidity: 76, wind: 2.4 },
  3: { temp: 5.7, pressure: 1015, humidity: 70, wind: 2.6 },
  4: { temp: 10.7, pressure: 1013, humidity: 64, wind: 2.6 },
  5: { temp: 15.6, pressure: 1012, humidity: 65, wind: 2.4 },
  6: { temp: 19.4, pressure: 1012, humidity: 63, wind: 2.3 },
  7: { temp: 22.1, pressure: 1011, humidity: 58, wind: 2.3 },
  8: { temp: 22.0, pressure: 1012, humidity: 58, wind: 2.1 },
  9: { temp: 17.2, pressure: 1015, humidity: 65, wind: 2.0 },
  10: { temp: 11.3, pressure: 1017, humidity: 73, wind: 2.0 },
  11: { temp: 5.4, pressure: 1018, humidity: 80, wind: 2.0 },
  12: { temp: 1.0, pressure: 1019, humidity: 83, wind: 2.0 },
};

function normalFor(dateIso: string) {
  const m = new Date(dateIso).getUTCMonth() + 1;
  return SOFIA_NORMALS[m];
}

function withWeather(rows: AdminResponse[]) {
  return rows.filter((r) => {
    const w = r.weather_snapshot;
    return !!w && typeof w.temp === "number";
  });
}

function WeatherVsNormsChart({ data, lang: _lang, t, loading, error, onRetry }: { data: AdminResponse[]; lang: "bg" | "en"; t: (k: any) => string; loading?: boolean; error?: Error | null; onRetry?: () => void }) {
  const rows = withWeather(data);
  const n = rows.length;
  const sum = { temp: 0, pressure: 0, humidity: 0, wind: 0 };
  const norm = { temp: 0, pressure: 0, humidity: 0, wind: 0 };
  for (const r of rows) {
    const w = r.weather_snapshot!;
    const nn = normalFor(w.time || r.created_at);
    sum.temp += Number(w.temp ?? 0);
    sum.pressure += Number(w.pressure ?? 0);
    sum.humidity += Number(w.humidity ?? 0);
    sum.wind += Number(w.wind ?? 0);
    norm.temp += nn.temp;
    norm.pressure += nn.pressure;
    norm.humidity += nn.humidity;
    norm.wind += nn.wind;
  }
  const mean = (v: number) => (n ? v / n : 0);
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const chart = [
    { metric: t("weather_metric_temp"), observed: r1(mean(sum.temp)), normal: r1(mean(norm.temp)) },
    { metric: t("weather_metric_pressure"), observed: Math.round(mean(sum.pressure)), normal: Math.round(mean(norm.pressure)) },
    { metric: t("weather_metric_humidity"), observed: Math.round(mean(sum.humidity)), normal: Math.round(mean(norm.humidity)) },
    { metric: t("weather_metric_wind"), observed: r1(mean(sum.wind)), normal: r1(mean(norm.wind)) },
  ];
  return (
    <ChartCard
      title={t("chart_weather_vs_norms")}
      hint={`${t("chart_weather_vs_norms_hint")} · n=${n}`}
      empty={n === 0}
      loading={loading}
      error={error}
      onRetry={onRetry}
    >
      <ResponsiveContainer>
        <BarChart data={chart} margin={{ left: 8, right: 16, top: 8, bottom: 36 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="metric"
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            interval={0}
            label={{ value: t("axis_metric"), position: "insideBottom", offset: -18, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          />
          <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} width={56} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="observed" name={t("weather_legend_observed")} fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
          <Bar dataKey="normal" name={t("weather_legend_normal")} fill="hsl(var(--norm))" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function TempAnomalyOverTimeChart({ data, lang, t, loading, error, onRetry }: { data: AdminResponse[]; lang: "bg" | "en"; t: (k: any) => string; loading?: boolean; error?: Error | null; onRetry?: () => void }) {
  const rows = withWeather(data);
  // Bucket per day: mean temperature anomaly across responses submitted that day.
  const byDay = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    const w = r.weather_snapshot!;
    const day = new Date(r.created_at).toISOString().slice(0, 10);
    const nn = normalFor(w.time || r.created_at);
    const anom = Number(w.temp) - nn.temp;
    const cur = byDay.get(day) ?? { sum: 0, n: 0 };
    cur.sum += anom;
    cur.n += 1;
    byDay.set(day, cur);
  }
  const chart = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date,
      shortDate: date.slice(5),
      anomaly: Number((v.sum / v.n).toFixed(2)),
      n: v.n,
    }));
  const unit = "°C";
  return (
    <ChartCard
      title={t("chart_temp_anomaly_over_time")}
      hint={t("chart_temp_anomaly_hint")}
      empty={chart.length === 0}
      loading={loading}
      error={error}
      onRetry={onRetry}
    >
      <ResponsiveContainer>
        <LineChart data={chart} margin={{ left: 8, right: 16, top: 8, bottom: 36 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="shortDate"
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            label={{ value: t("axis_date"), position: "insideBottom", offset: -18, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            width={56}
            label={{ value: t("axis_anomaly_c"), angle: -90, position: "insideLeft", offset: 10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          />
          <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(_l: any, payload: any) => (payload && payload[0] ? (payload[0].payload as any).date : _l)}
            formatter={(v: any, _k: any, entry: any) => {
              const p = entry?.payload ?? {};
              return [`${Number(v) > 0 ? "+" : ""}${v} ${unit} · n=${p.n}`, lang === "bg" ? "Аномалия" : "Anomaly"];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="anomaly"
            name={lang === "bg" ? "Средна температурна аномалия" : "Mean temperature anomaly"}
            stroke="hsl(var(--anomaly))"
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/**
 * Per-response pairing table: each participant's submission is shown next to the
 * SYNOP observation captured at submission time (weather_snapshot), with the
 * month-specific 1991–2020 anomaly, rather than the dashboard's live snapshot.
 */
function PerResponseWeatherTable({
  data, lang, loading, error, onRetry,
}: {
  data: AdminResponse[];
  lang: "bg" | "en";
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}) {
  const [limit, setLimit] = useState(25);
  const rows = useMemo(
    () => [...data].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    [data],
  );
  const shown = rows.slice(0, limit);

  const head = lang === "bg"
    ? ["Подаден на", "Пол", "Възраст", "Ср. симптом", "T (°C)", "Δ T", "P (hPa)", "Δ P", "RH (%)", "Вятър (m/s)", "Наблюдение"]
    : ["Submitted", "Sex", "Age", "Mean symptom", "T (°C)", "Δ T", "P (hPa)", "Δ P", "RH (%)", "Wind (m/s)", "Observation"];

  const sexLabel = (s: AdminResponse["sex"]) =>
    lang === "bg"
      ? s === "male" ? "мъж" : s === "female" ? "жена" : "без отговор"
      : s === "male" ? "male" : s === "female" ? "female" : "n/a";

  return (
    <figure role="group" className="mt-6 min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-5">
      <figcaption className="mb-4">
        <h3 className="font-display text-lg font-semibold">
          {lang === "bg" ? "Отговор ↔ метеорологични условия" : "Response ↔ weather pairing"}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {lang === "bg"
            ? "Всеки ред съпоставя индивидуалния отговор със SYNOP наблюдението, регистрирано към момента на подаване (WMO 15614), и отклонението му от съответната месечна норма 1991–2020."
            : "Each row pairs an individual response with the SYNOP observation captured at submission (WMO 15614) and its departure from the month's 1991–2020 normal."}
        </p>
      </figcaption>

      {loading ? (
        <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground" aria-busy="true">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          {lang === "bg" ? "Зареждане…" : "Loading…"}
        </div>
      ) : error ? (
        <div role="alert" className="flex h-40 flex-col items-center justify-center gap-3 text-center text-sm">
          <AlertTriangle className="h-6 w-6 text-anomaly" aria-hidden="true" />
          <p className="max-w-sm text-xs text-muted-foreground break-words">{error.message}</p>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> {lang === "bg" ? "Опитай отново" : "Retry"}
            </Button>
          )}
        </div>
      ) : shown.length === 0 ? (
        <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
          {lang === "bg" ? "Няма налични данни при избраните критерии." : "No data for the selected filters."}
        </div>
      ) : (
        <>
          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <caption className="sr-only">
                {lang === "bg" ? "Индивидуални отговори с метеорологични условия" : "Individual responses with weather conditions"}
              </caption>
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  {head.map((h) => (
                    <th key={h} scope="col" className="py-2 pr-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const w = r.weather_snapshot;
                  const obsTime = w?.time ?? w?.observed_at ?? r.created_at;
                  const n = normalFor(obsTime);
                  const vals = QUESTIONS.map((q) => Number(r.answers?.[q.key] ?? 0));
                  const meanSym = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
                  const dT = typeof w?.temp === "number" ? w.temp - n.temp : null;
                  const dP = typeof w?.pressure === "number" ? w.pressure - n.pressure : null;
                  return (
                    <tr key={r.id} className="border-b border-border/50 tabular-nums last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">{fmtUtc(r.created_at)}</td>
                      <td className="py-2 pr-3">{sexLabel(r.sex)}</td>
                      <td className="py-2 pr-3">{r.age}</td>
                      <td className={`py-2 pr-3 font-medium ${meanSym < -2 ? "text-anomaly" : meanSym > 2 ? "text-norm" : ""}`}>
                        {meanSym > 0 ? "+" : ""}{meanSym.toFixed(1)}
                      </td>
                      <td className="py-2 pr-3">{fmtNum(w?.temp, 1)}</td>
                      <td className={`py-2 pr-3 ${anomalyTone(dT, 1.5)}`}>{fmtDelta(dT, 1)}</td>
                      <td className="py-2 pr-3">{fmtNum(w?.pressure, 0)}</td>
                      <td className={`py-2 pr-3 ${anomalyTone(dP, 5)}`}>{fmtDelta(dP, 0)}</td>
                      <td className="py-2 pr-3">{fmtNum(w?.humidity, 0)}</td>
                      <td className="py-2 pr-3">{fmtNum(w?.wind, 1)}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-xs text-muted-foreground">
                        {w?.time ? fmtUtc(w.time) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:flex sm:items-center sm:justify-between">
            <span>
              {lang === "bg"
                ? `Показани ${shown.length} от ${rows.length} отговора`
                : `Showing ${shown.length} of ${rows.length} responses`}
            </span>
            {shown.length < rows.length && (
              <Button size="sm" variant="outline" onClick={() => setLimit((l) => l + 50)}>
                {lang === "bg" ? "Покажи още" : "Show more"}
              </Button>
            )}
          </div>
        </>
      )}
    </figure>
  );
}

function anomalyTone(d: number | null, tol: number) {
  if (d === null) return "";
  if (Math.abs(d) <= tol) return "text-norm";
  return d > 0 ? "text-above" : "text-below";
}

function fmtNum(v: unknown, digits: number) {
  return typeof v === "number" ? v.toFixed(digits) : "—";
}

function fmtDelta(d: number | null, digits: number) {
  if (d === null) return "—";
  return `${d > 0 ? "+" : ""}${d.toFixed(digits)}`;
}



