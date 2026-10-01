import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ClipboardList, FileDown, FlaskConical, Microscope, ShieldCheck, Wind } from "lucide-react";

export const Route = createFileRoute("/learn-more")({
  head: () => ({
    meta: [
      { title: "Научете повече · Метеочувствителност" },
      { name: "description", content: "Какво представлява метеочувствителността — научен преглед." },
      { property: "og:title", content: "Научете повече · Метеочувствителност" },
      { property: "og:description", content: "Научен преглед на метеочувствителността, методологията и използваните източници." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LearnMore,
});

function LearnMore() {
  const { t, lang } = useI18n();
  const sections = lang === "bg" ? sectionsBg : sectionsEn;
  return (
    <article className="mx-auto max-w-3xl px-3 py-8 sm:px-4 sm:py-12">
      <header className="mb-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <FlaskConical className="h-3 w-3" /> {lang === "bg" ? "Научен преглед" : "Scientific overview"}
        </span>
        <h1 className="mt-3 break-words font-display text-3xl font-bold tracking-tight sm:text-5xl">{t("learn_title")}</h1>
      </header>

      <div className="space-y-8 text-base leading-relaxed text-foreground/90">
        {sections.map((s) => (
          <section key={s.title}>
             <h2 className="mb-2 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 break-words font-display text-xl font-semibold">
               <s.icon className="mt-1 h-5 w-5 shrink-0 text-primary" />
              {s.title}
            </h2>
            {s.paragraphs.map((p, i) => (
              <p key={i} className="mb-3 text-muted-foreground">{p}</p>
            ))}
          </section>
        ))}

        <section className="rounded-2xl border border-border bg-card p-5">
          <h3 className="font-display text-base font-semibold">
            {lang === "bg" ? "Източници и допълнително четене" : "Sources and further reading"}
          </h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>von Mackensen S. et al. (2005). <em>Prevalence of weather sensitivity in Germany and Canada.</em> Int. J. Biometeorol. 49: 156–166.</li>
            <li>Mukamal K.J. et al. (2009). <em>Weather and air pollution as triggers of severe headaches.</em> Neurology 72: 922–927.</li>
            <li>McGregor G.R. (2012). <em>Human biometeorology.</em> Progress in Physical Geography 36: 93–109.</li>
            <li>WMO (2023). <em>Guidelines on the calculation of climate normals (1991–2020).</em></li>
            <li>WMO. <em>Manual on Codes, Vol. I.1 — FM-12 SYNOP.</em></li>
            <li>OGIMET — {lang === "bg" ? "архив на приземни SYNOP наблюдения, станция София (WMO 15614)" : "surface SYNOP observation archive, Sofia station (WMO 15614)"}.</li>
          </ul>
        </section>

         {/*{<section className="rounded-2xl border border-border bg-card p-5">  */}
           {/* <h3 className="font-display text-base font-semibold"> 
           {/* {lang === "bg" ? "Научен доклад (PDF)" : "Scientific report (PDF)"}
          {/* </h3> 
          {/* <p className="mt-1 text-sm text-muted-foreground"> 
            {/* /* {lang === "bg" */ 
              // ? "Пълен документ с методология, междинни резултати и литература."
              // : "Full document with methodology, interim results, and references."}
          // </p>
          // <div className="mt-4 grid gap-3 sm:flex sm:flex-wrap">
            // <a href="/meteopulse-paper-bg.pdf" download>
              // <Button variant="outline" className="w-full gap-2 px-3 sm:w-auto sm:px-4">
                // <FileDown className="h-4 w-4" aria-hidden="true" />
                // {lang === "bg" ? "Изтегли (български)" : "Download (Bulgarian)"}
              // </Button>
            // </a>
            // <a href="/meteopulse-paper-en.pdf" download>
              // <Button variant="outline" className="w-full gap-2 px-3 sm:w-auto sm:px-4">
                // <FileDown className="h-4 w-4" aria-hidden="true" />
                // {lang === "bg" ? "Изтегли (английски)" : "Download (English)"}
              // </Button>
            // </a>
          // </div>
        // </section>
      // </div> */

      <div className="mt-12 grid gap-3 sm:flex sm:flex-wrap">
        <Link to="/survey"><Button size="lg" className="w-full gap-2 px-4 sm:w-auto sm:px-8"><ClipboardList className="h-4 w-4" />{t("cta_take_survey")}</Button></Link>
        <Link to="/"><Button size="lg" variant="outline" className="w-full px-4 sm:w-auto sm:px-8">{t("back_home")}</Button></Link>
      </div>

    </article>
  );
}

const sectionsBg = [
  {
    icon: Microscope,
    title: "Определение",
    paragraphs: [
      "Метеочувствителността (meteosensitivity) е състояние, при което хората съобщават за повтарящи се физиологични и психоемоционални прояви, съпътстващи краткосрочната изменчивост на времето — предимно резки понижения или повишения на атмосферното налягане, преминаване на атмосферни фронтове, температурна изменчивост, усилване на вятъра и геомагнитни смущения.",
      "Популационни изследвания оценяват, че между 30% и 50% от възрастното население в Централна и Източна Европа проявява метеочувствителност в различна степен (von Mackensen et al., 2005). Възрастта, наличието на хронични заболявания и женският пол се свързват с повишена честота на проявите.",
    ],
  },
  {
    icon: Wind,
    title: "Биологични механизми",
    paragraphs: [
      "Барорецепторите във вътрешното ухо, синусите и големите кръвоносни съдове регистрират промени в атмосферното налягане и влажността. Свързаните реакции включват вазоконстрикция или вазодилатация, промени в синусовия натиск и активиране на симпатиковата нервна система.",
      "Установени са връзки между спадове на налягането (>5–8 hPa за 24 часа) и зачестяване на мигренозни пристъпи, ставни болки при остеоартрит, нарушения на съня и тревожност (Mukamal et al., 2009; McGregor, 2012).",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Защо това проучване?",
    paragraphs: [
      "Данните за метеочувствителността в България са оскъдни. Цел на настоящото проучване е да събере надеждна, анонимна и продължителна извадка от субективни оценки на симптомите, която да съпоставим с обективните метеорологични данни за София (норма 1991–2020).",
      "Резултатите ще помогнат за по-доброто разбиране на честотата и спектъра на симптомите, връзката им с конкретни атмосферни параметри и за разработването на превантивни препоръки.",
    ],
  },
  {
    icon: FlaskConical,
    title: "Методология",
    paragraphs: [
      "Всяко анкетирано лице оценява субективното си усещане по 10 показатели, като 0 е нормално или обичайно състояние; -10 отговаря на силно влошено себеусещане, а +10 на силно подобрено състояние. Регистрират се също пол и възраст на анкетираните, както и дали имат придружаващи заболявания.",
      "Анкетата се провежда изцяло анонимно. Не се съхраняват IP адреси или други идентификатори. Достъпът до резултатите е ограничен до изследователския екип. По желание данните може да се съхраняват и анализират индивидуално с цел персонализиране на приложението.",
    ],
  },
];

const sectionsEn = [
  {
    icon: Microscope,
    title: "Definition",
    paragraphs: [
      "Meteosensitivity is a state in which individuals report recurrent physiological and psycho-emotional changes related to short-term weather variability — particularly rapid drops or rises in atmospheric pressure, frontal passages, temperature contrasts, strong winds, and geomagnetic disturbances.",
      "Population surveys estimate that 30–50% of adults in Central and Eastern Europe are meteosensitive to some degree (von Mackensen et al., 2005). Age, chronic disease, and female sex increase the risk.",
    ],
  },
  {
    icon: Wind,
    title: "Biological mechanisms",
    paragraphs: [
      "Baroreceptors in the inner ear, sinuses, and large vessels detect changes in atmospheric pressure and humidity. Downstream responses include vasoconstriction or vasodilation, sinus pressure shifts, and sympathetic-nervous-system activation.",
      "Pressure drops (>5–8 hPa over 24 h) have been associated with an increased frequency of migraine attacks, osteoarthritis-related joint pain, sleep disruption, and anxiety (Mukamal et al., 2009; McGregor, 2012).",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Why this study?",
    paragraphs: [
      "Data on meteosensitivity in Bulgaria is scarce. MeteoPulse aims to collect a reliable, anonymous, longitudinal sample of self-reported symptoms to compare against objective Sofia weather data (1991–2020 climate normals).",
      "Findings will improve understanding of symptom prevalence, their links to specific atmospheric parameters, and inform preventive recommendations.",
    ],
  },
  {
    icon: FlaskConical,
    title: "Methodology",
    paragraphs: [
      "Each respondent rates their subjective state based on 10 indicators, where 0 represents a normal or usual condition; -10 corresponds to a significantly worsened state, and +10 to a significantly improved state. Data on the respondents' gender and age, as well as the presence of underlying medical conditions, are also recorded.",
      "The survey is fully anonymous. We do not store IP addresses or other identifiers. Access to the aggregated results is restricted to the research team. Optionally, data may be stored and analyzed individually for the purpose of personalizing the application.",
    ],
  },
];
