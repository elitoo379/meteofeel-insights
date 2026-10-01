import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMyDiary, type DiaryEntry } from "@/lib/diary.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { QUESTIONS } from "@/lib/survey-questions";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ClipboardList, Loader2, Lock, NotebookPen } from "lucide-react";
import {
  CartesianGrid, Legend, Line, LineChart, ReferenceArea, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const Route = createFileRoute("/my-diary")({
  head: () => ({ meta: [
    { title: "Личен дневник · Метеочувствителност" },
    { name: "description", content: "Личен преглед на записаните симптоми във времето." },
    { property: "og:title", content: "Личен дневник · Метеочувствителност" },
    { property: "og:description", content: "Личен преглед на записаните симптоми във времето." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: MyDiary,
});

function MyDiary() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setAuthed(!!data.session);
      setAuthChecked(true);
      if (!data.session) navigate({ to: "/auth" });
    });
  }, [navigate]);

  const fn = useServerFn(listMyDiary);
  const q = useQuery({
    queryKey: ["my-diary"],
    queryFn: () => fn(),
    enabled: authed,
    retry: false,
  });

  const [symptom, setSymptom] = useState<string>(QUESTIONS[0].key);

  const series = useMemo(() => {
    const rows = (q.data ?? []) as DiaryEntry[];
    return rows
      .map((r) => ({
        date: new Date(r.created_at).toISOString().slice(0, 10),
        value: Number(r.answers?.[symptom] ?? 0),
        ts: new Date(r.created_at).getTime(),
      }))
      .sort((a, b) => a.ts - b.ts);
  }, [q.data, symptom]);

  const count = q.data?.length ?? 0;
  const mean =
    series.length
      ? (series.reduce((s, p) => s + p.value, 0) / series.length).toFixed(2)
      : "—";
  const last = q.data?.[0]?.created_at
    ? new Date(q.data[0].created_at).toLocaleDateString(lang === "bg" ? "bg-BG" : "en-GB")
    : "—";

  if (!authChecked || q.isLoading) {
    return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <section className="mx-auto max-w-5xl px-3 py-8 sm:px-4 sm:py-10">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          <span className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 break-words">
            <NotebookPen className="mt-1 h-7 w-7 shrink-0 text-primary" />
            {t("diary_title")}
          </span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{t("diary_sub")}</p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Lock className="h-3 w-3" /> {t("diary_no_download")}
        </p>
      </header>

      {count === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <p className="text-sm text-muted-foreground">{t("diary_empty")}</p>
          <Link to="/survey" className="mt-4 inline-block">
            <Button className="gap-2"><ClipboardList className="h-4 w-4" />{t("diary_take_today")}</Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Stat label={t("diary_count")} value={String(count)} />
            <Stat label={t("diary_last_entry")} value={last} />
            <Stat label={t("diary_mean")} value={String(mean)} />
          </div>

          <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:flex sm:flex-wrap sm:items-end">
            <div className="min-w-0 sm:min-w-[240px]">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">{t("diary_pick_symptom")}</Label>
              <Select value={symptom} onValueChange={setSymptom}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUESTIONS.map((qq) => (
                    <SelectItem key={qq.key} value={qq.key}>{lang === "bg" ? qq.bg : qq.en}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:ml-auto">
              <Link to="/survey">
                 <Button variant="outline" className="w-full gap-2 sm:w-auto"><ClipboardList className="h-4 w-4" />{t("diary_take_today")}</Button>
              </Link>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-5">
            <h3 className="font-display text-lg font-semibold">{t("diary_chart_title")}</h3>
            <div className="mt-4 h-[360px] w-full">
              <ResponsiveContainer>
                <LineChart data={series} margin={{ left: 0, right: 16, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis
                    domain={[-10, 10]} ticks={[-10, -5, 0, 5, 10]}
                    stroke="hsl(var(--muted-foreground))" fontSize={11}
                    label={{ value: lang === "bg" ? "оценка (-10 … +10)" : "score (-10 … +10)", angle: -90, position: "insideLeft", fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                  />
                  <ReferenceArea y1={-2} y2={2} fill="hsl(var(--norm))" fillOpacity={0.12} />
                  <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone" dataKey="value"
                    name={lang === "bg" ? QUESTIONS.find((qq) => qq.key === symptom)?.bg : QUESTIONS.find((qq) => qq.key === symptom)?.en}
                    stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
