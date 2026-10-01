import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { MeteoBackdrop } from "@/components/meteo-backdrop";
import { WeatherPanel } from "@/components/weather-panel";
import { ArrowRight, BookOpen, ClipboardList, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Метеочувствителност · Анонимно научно проучване" },
      { name: "description", content: "Споделете как времето влияе на вашето тяло в кратка анонимна анкета." },
      { property: "og:title", content: "Метеочувствителност · Анонимно научно проучване" },
      { property: "og:description", content: "Кратка анонимна анкета за връзката между времето и човешкото тяло." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useI18n();
  return (
    <div>
      <section className="relative overflow-hidden">
        <MeteoBackdrop />
        <div className="mx-auto max-w-6xl px-3 pb-10 pt-8 sm:px-4 sm:pb-12 sm:pt-24">
          <div className="mb-10">
            <WeatherPanel />
          </div>

          <div className="max-w-3xl">
            <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted-foreground backdrop-blur-sm">
              <ShieldCheck className="h-3 w-3" />
              {t("tagline")}
            </span>
            <h1 className="mt-4 break-words font-display text-3xl font-bold leading-tight tracking-tight sm:text-6xl">
              {t("hero_title")}
            </h1>
            <p className="mt-5 text-lg text-muted-foreground sm:text-xl">{t("hero_sub")}</p>

            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
              <Link to="/survey" className="min-w-0">
                <Button size="lg" className="w-full gap-2 px-4 sm:w-auto sm:px-8">
                  <ClipboardList className="h-4 w-4" />
                  {t("cta_take_survey")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/learn-more" className="min-w-0">
                <Button size="lg" variant="outline" className="w-full gap-2 px-4 sm:w-auto sm:px-8">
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
              bg: "По желание можем да работим за персонализиране на анализа по Вашите данни. Не събираме данни за Вашата самоличност.\u00a0",
              en: "Upon request, we can work on customizing the analysis based on your data. We do not collect data about your identity.\u00a0",
            }}
          />
          <FeatureCard
            title={{ bg: "Кратко", en: "Brief" }}
            body={{
              bg: "Отнема около минута - посочете субективното си състояние по 10 признака с градация от -10 до +10.",
              en: "It takes about a minute—rate your subjective state across 10 indicators on a scale from -10 to +10.",
            }}
          />
          <FeatureCard
            title={{ bg: "Научно", en: "Scientific" }}
            body={{
              bg: "Предвижда се данните от анкетите да се отнесат към моментните атмосферни условия и да се установят взаимовръзки.",
              en: "It is planned to correlate the survey data with the prevailing atmospheric conditions and to establish interrelationships.",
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
