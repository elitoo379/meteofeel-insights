import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { QUESTIONS } from "@/lib/survey-questions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Send } from "lucide-react";


export const Route = createFileRoute("/survey")({
  head: () => ({
    meta: [
      { title: "Проучване · Метеочувствителност" },
      { name: "description", content: "Дневник на субективното състояние — анонимно изследване на метеочувствителността." },
      { property: "og:title", content: "Проучване · Метеочувствителност" },
      { property: "og:description", content: "Дневник на субективното състояние — анонимно изследване на метеочувствителността." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SurveyPage,
});

type Sex = "male" | "female" | "prefer_not_to_say";
type YesNo = "yes" | "no";

function SurveyPage() {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, number>>(
    Object.fromEntries(QUESTIONS.map((q) => [q.key, 0])),
  );

  const [sex, setSex] = useState<Sex | "">("");
  const [age, setAge] = useState<string>("");
  const [hasConditions, setHasConditions] = useState<YesNo | "">("");
  const [email, setEmail] = useState<string>("");
  const [comment, setComment] = useState<string>("");
  const [emailOptIn, setEmailOptIn] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const schema = z.object({
  sex: z.enum(["male", "female", "prefer_not_to_say"], { message: t("validation_sex") }),
  hasCoexistingConditions: z.enum(["yes", "no"], { message: t("validation_has_conditions") }),
  age: z.coerce.number().int().min(1).max(120, { message: t("validation_age") }),
  email: z.union([z.literal(""), z.string().trim().email({ message: t("validation_email") }).max(255)]),
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Only validate the email if the user explicitly opted in; otherwise it's ignored.
    const emailForValidation = emailOptIn ? email : "";
    const parsed = schema.safeParse({ sex, age, hasCoexistingConditions: hasConditions, email: emailForValidation });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setSubmitting(true);
    const { data: sess } = await supabase.auth.getSession();
    const uid = sess.session?.user?.id ?? null;
    const storedEmail = emailOptIn && parsed.data.email !== "" ? parsed.data.email : null;
    // Sofia-local "today" so the reminder cutoff matches the survey day the respondent lives in.
    const sofiaToday = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Sofia" });
    // Snapshot the current Sofia weather (same source as the homepage panel)
    // so each response records the conditions at submit time for later analysis/export.
    let weatherSnapshot: Record<string, unknown> | null = null;
    try {
      const { data: cache } = await supabase
        .from("weather_cache")
        .select("payload, fetched_at, observed_at")
        .eq("station", "15614")
        .maybeSingle();
      if (cache?.payload) {
        weatherSnapshot = {
          ...(cache.payload as Record<string, unknown>),
          fetched_at: cache.fetched_at,
          observed_at: cache.observed_at,
        };
      }
    } catch {
      // Non-fatal: submission still succeeds without weather snapshot.
    }
    const { error } = await supabase.from("survey_responses").insert({
      sex: parsed.data.sex,
      age: parsed.data.age,
      has_coexisting_conditions: parsed.data.hasCoexistingConditions === "yes",
      email: storedEmail,
      email_opt_in: storedEmail !== null,
      reminder_completed_on: sofiaToday,
      answers,
      comment: comment.trim() !== "" ? comment.trim() : null,
      language: lang,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 200) : null,
      user_id: uid,
      weather_snapshot: weatherSnapshot as never,
    });
    setSubmitting(false);
    if (error) {
      toast.error(t("error_submit"));
      return;
    }
    setDone(true);
    // Refresh dashboards/diary so a just-submitted response appears without a manual reload.
    queryClient.invalidateQueries({ queryKey: ["admin-responses"] });
    queryClient.invalidateQueries({ queryKey: ["my-diary"] });
  };


  if (done) {
    return (
      <section className="mx-auto max-w-2xl px-3 py-14 text-center sm:px-4 sm:py-20">
        <CheckCircle2 className="mx-auto h-16 w-16 text-norm" />
        <h1 className="mt-6 font-display text-3xl font-bold">{t("thanks_title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("thanks_body")}</p>
        <div className="mt-8 grid gap-3 sm:flex sm:justify-center">
          <Button
            onClick={() => {
              setDone(false);
              setAnswers(Object.fromEntries(QUESTIONS.map((q) => [q.key, 0])));
              setSex(""); setAge(""); setEmail(""); setEmailOptIn(false);
              setComment("");
            }}
          >
            {t("submit_another")}
          </Button>
          <Link to="/"><Button variant="outline">{t("back_home")}</Button></Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-3 py-8 sm:px-4 sm:py-10">
      <header className="mb-8">
        <h1 className="break-words font-display text-2xl font-bold sm:text-4xl">{t("survey_title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("survey_intro")}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t("survey_scale_hint")}</p>
      </header>

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="rounded-2xl border border-border bg-card p-2 sm:p-4">
          {QUESTIONS.map((q, i) => {
            const label = lang === "bg" ? q.bg : q.en;
            const minLabel = lang === "bg" ? q.minBg : q.minEn;
            const midLabel = lang === "bg" ? q.midBg : q.midEn;
            const maxLabel = lang === "bg" ? q.maxBg : q.maxEn;
            const value = answers[q.key];
            const valueText =
              value === 0
                ? lang === "bg" ? "0, неутрално" : "0, neutral"
                : value > 0
                  ? `+${value} ${lang === "bg" ? "към" : "toward"} ${maxLabel}`
                  : `${value} ${lang === "bg" ? "към" : "toward"} ${minLabel}`;
            const readoutId = `readout-${q.key}`;
            return (
              <div
                key={q.key}
                className={`rounded-xl px-3 py-4 ${i % 2 === 0 ? "bg-muted/40" : ""}`}
              >
                <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <Label htmlFor={`slider-${q.key}`} className="min-w-0 break-words text-sm font-semibold sm:text-base">
                    <span className="mr-2 text-xs text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    {label}
                  </Label>
                  <span
                    id={readoutId}
                    aria-live="polite"
                    aria-atomic="true"
                    className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-sm font-semibold tabular-nums text-primary"
                  >
                    {value > 0 ? "+" : ""}{value}
                  </span>
                </div>
                <Slider
                  id={`slider-${q.key}`}
                  value={[value]}
                  min={-10}
                  max={10}
                  step={1}
                  onValueChange={(v) => setAnswers((a) => ({ ...a, [q.key]: v[0] }))}
                  thumbAriaLabel={`${label} (${lang === "bg" ? "от −10 до +10" : "from −10 to +10"})`}
                  thumbAriaValueText={valueText}
                  aria-describedby={readoutId}
                />
                {/* <div className="mt-1.5 flex justify-center gap-2 text-[10px] text-muted-foreground sm:text-[11px]"> */}
  {/* <span className="font-medium text-foreground">0 · {lang === "bg" ? "Нормално" : "Normal"}</span> */}
                {/* </div> */}
                {/* za mobilen izgled: */}
                {/* <div className="mt-1.5 grid grid-cols-3 gap-0.5 text-[9px] sm:text-[10px] text-muted-foreground sm:text-[11px]" aria-hidden="true"> */}
                <div className="mt-1.5 grid grid-cols-3 gap-1 text-[10px] text-muted-foreground sm:text-[11px]" aria-hidden="true">
                <span className="min-w-0 truncate">−10 · {minLabel}</span>
                <span className="min-w-0 truncate text-center text-foreground">0 · {lang === "bg" ? "Нормално" : "Normal"}</span>
                <span className="min-w-0 truncate text-right">+10 · {maxLabel}</span>
                </div>
              </div>
            );
          })}
        </div>

        <fieldset className="rounded-2xl border border-border bg-card p-5">
          <legend className="px-2 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {t("survey_demographics")}
          </legend>

          <div className="mt-2 space-y-5">
            <div>
              <Label className="mb-2 block">{t("field_sex")}</Label>
              <RadioGroup value={sex} onValueChange={(v) => setSex(v as Sex)} className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="female" /> {t("sex_female")}</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="male" /> {t("sex_male")}</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="prefer_not_to_say" /> {t("sex_na")}</label>
              </RadioGroup>
            </div>

            <div>
              <Label className="mb-2 block">{t("survey_desease")}</Label>
              <RadioGroup value={hasConditions} onValueChange={(v) => setHasConditions(v as YesNo)} className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="yes" /> {t("ans_yes")}</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="no" /> {t("ans_no")}</label>
              </RadioGroup>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="age">{t("field_age")}</Label>
                <Input id="age" type="number" min={1} max={120} value={age} onChange={(e) => setAge(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="email">{t("field_email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!emailOptIn}
                  aria-describedby="email-hint"
                />
                <div className="mt-2 flex items-start gap-2">
                  <Checkbox
                    id="email-opt-in"
                    checked={emailOptIn}
                    onCheckedChange={(v) => {
                      const next = v === true;
                      setEmailOptIn(next);
                      if (!next) setEmail("");
                    }}
                    className="mt-0.5"
                  />
                  <Label htmlFor="email-opt-in" className="text-xs font-normal leading-snug cursor-pointer">
                    {t("reminder_optin_label")}
                  </Label>
                </div>
                <p id="email-hint" className="mt-1 text-[11px] text-muted-foreground">{t("field_email_hint")}</p>
              </div>
            </div>
          </div>
        </fieldset>

        <div className="rounded-2xl border border-border bg-card p-5">
          <Label htmlFor="comment" className="text-sm leading-snug">
            {t("field_comment")} <span className="font-normal text-muted-foreground">{t("field_comment_optional")}</span>
          </Label>
          <Textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={4}
            className="mt-3 resize-y"
          />
        </div>

        <Button type="submit" size="lg" className="w-full gap-2" disabled={submitting}>
          <Send className="h-4 w-4" />
          {submitting ? t("submitting") : t("submit")}
        </Button>
      </form>
    </section>
  );
}
