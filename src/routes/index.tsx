import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { MeteoBackdrop } from "@/components/meteo-backdrop";
import { WeatherPanel } from "@/components/weather-panel";
import { ArrowRight, BookOpen, ClipboardList, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const { t } = useI18n();
  return (
    <div>
      <section className="relative overflow-hidden">
        <MeteoBackdrop />
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-16 sm:pt-24">
          <div className="mb-10">
            <WeatherPanel />
          </div>

          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted-foreground backdrop-blur-sm">
              <ShieldCheck className="h-3 w-3" />
              {t("tagline")}
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              {t("hero_title")}
            </h1>
            <p className="mt-5 text-lg text-muted-foreground sm:text-xl">{t("hero_sub")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/survey">
                <Button size="lg" className="gap-2">
                  <ClipboardList className="h-4 w-4" />
                  {t("cta_take_survey")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/learn-more">
                <Button size="lg" variant="outline" className="gap-2">
                  <BookOpen className="h-4 w-4" />
                  {t("cta_learn_more")}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-3">
          <FeatureCard
            title={{ bg: "Анонимно", en: "Anonymous" }}
            body={{
              bg: "Не събираме самоличност. Имейлът е по желание – само за дневни напомняния.",
              en: "We collect no identity. Email is optional — used only for daily reminders.",
            }}
          />
          <FeatureCard
            title={{ bg: "Кратко", en: "Brief" }}
            body={{
              bg: "10 плъзгача от -10 до +10. Отнема около минута.",
              en: "10 sliders from -10 to +10. About one minute.",
            }}
          />
          <FeatureCard
            title={{ bg: "Научно", en: "Scientific" }}
            body={{
              bg: "Симптомите се сравняват с атмосферни данни за София (норма 1991–2020).",
              en: "Symptoms are compared with Sofia atmospheric data (1991–2020 normals).",
            }}
          />
        </div>
      </section>
    </div>
  );
}

function FeatureCard({
  title, body,
}: {
  title: { bg: string; en: string };
  body: { bg: string; en: string };
}) {
  const { lang } = useI18n();
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h3 className="font-display text-lg font-semibold">{title[lang]}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body[lang]}</p>
    </div>
  );
}
