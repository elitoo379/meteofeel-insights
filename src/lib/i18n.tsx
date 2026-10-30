import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "bg" | "en";

type Dict = Record<string, { bg: string; en: string }>;

export const STRINGS = {
  // Brand & nav
  brand: { bg: "Метеочувствителност", en: "Meteosensitivity" },
  tagline: {
    bg: "Анонимно проучване за метеочувствителност",
    en: "Anonymous meteosensitivity survey",
  },
  nav_home: { bg: "Начало", en: "Home" },
  nav_survey: { bg: "Проучване", en: "Survey" },
  nav_learn: { bg: "Научете повече", en: "Learn more" },
  nav_dashboard: { bg: "Табло", en: "Dashboard" },
  nav_diary: { bg: "Моят дневник", en: "My diary" },
  nav_signin: { bg: "Вход", en: "Sign in" },
  nav_signout: { bg: "Изход", en: "Sign out" },

  // Hero
  hero_title: {
    bg: "Как влияе\u00a0времето на вашето тяло и себеусещане?",
    en: "How does the weather affect your body and sense of self?",
  },
  hero_sub: {
    bg: "Споделете как се чувствате днес. Анонимно и кратко - ще бъде използвано за научен проект. Помогнете ни да изследваме влиянието на атмосферните условия върху човека.",
    en: "Register your subjective state for the day. Anonymous, brief - it will be used in a scientific project. Your contribution supports the study of the link between atmospheric variability and the state of the human body.",
  },
  cta_take_survey: { bg: "Започнете проучването", en: "Take the survey" },
  cta_learn_more: { bg: "Научете повече", en: "Learn more" },

  // Survey
  survey_title: { bg: "Дневник на метеочувствителността", en: "Wellbeing diary" },
  survey_intro: {
    bg: "Оценете моментното си себеусещането по следните признаци:\u00a0",
    en: "Rate your current sense of self based on the following indicators:",
  },
  survey_scale_hint: {
    bg: "0 - нормално, както обикновено; отместване наляво към -10 показва силно влошено субективно състояние; отместване надясно към +10 показва силно подобрено субективно състояние.",
    en: "0 – normal, as usual; a shift to the left towards -10 indicates a severely worsened subjective state; a shift to the right towards +10 indicates a significantly improved subjective state.",
  },
  survey_demographics: { bg: "Демографски данни", en: "Demographics" },
  field_sex: { bg: "Пол", en: "Sex" },
  sex_male: { bg: "Мъж", en: "Male" },
  sex_female: { bg: "Жена", en: "Female" },
  sex_na: { bg: "Предпочитам да не отговоря", en: "Prefer not to say" },
  field_age: { bg: "Възраст", en: "Age" },
  field_email: { bg: "Имейл (по желание)", en: "Email (optional)" },
  field_email_hint: {
    bg: "Използва се единствено за дневни напомняния и не се предоставя на трети страни. Напомнянията за деня се преустановяват автоматично след подаване на отговора. (в процес на разработка)",
    en: "For daily reminders only. Never shared. Today's reminders stop automatically once you submit. (in progress)",
  },
  survey_desease: { bg: "Имате ли придружаващи заболявания?", en: "Do you have any co-existing conditions?" },
  ans_yes: { bg: "Да", en: "Yes" },
  ans_no: { bg: "Не", en: "No" },
  field_comment: {
    bg: "Споделете допълнителна информация от значение за Вашите резултати.",
    en: "Share additional information relevant to your results.",
  },
  field_comment_optional: { bg: "(по желание)", en: "(optional)" },
  reminder_optin_label: {
    bg: "Желая да получавам дневни напомняния по имейл",
    en: "I agree to receive daily email reminders",
  },
  reminder_optin_hint: {
    bg: "Отбележете, за да въведете адрес. Без отбелязано съгласие адресът не се регистрира.",
    en: "Check the box to enter an email. Without it, no email is stored.",
  },
  submit: { bg: "Изпрати", en: "Submit" },
  submitting: { bg: "Изпращане…", en: "Submitting…" },
  thanks_title: { bg: "Благодарим ви!", en: "Thank you!" },
  thanks_body: {
    bg: "Отговорите ви са регистрирани. Възможно е повторно дневно участие. Очакваме Ви утре!",
    en: "Your response has been recorded anonymously. You may participate again any day.",
  },
  submit_another: { bg: "Нов отговор", en: "Submit another" },
  back_home: { bg: "Към началото", en: "Back home" },
  validation_age: { bg: "Възрастта трябва да е между 1 и 120.", en: "Age must be between 1 and 120." },
  validation_sex: { bg: "Моля изберете пол.", en: "Please select an option." },
  validation_has_conditions: { bg: "Моля отговорете дали имате придружаващи заболявания.", en: "Please answer whether you have any co-existing conditions." },
  validation_email: { bg: "Невалиден имейл.", en: "Invalid email." },
  auth_email: { bg: "Имейл", en: "Email" },
  error_submit: { bg: "Възникна грешка. Опитайте отново.", en: "Submission failed. Please retry." },

  // Weather panel
  weather_title: { bg: "Времето в София", en: "Weather in Sofia" },
  weather_today: { bg: "Днес", en: "Today" },
  weather_norm: { bg: "Многогодишна норма", en: "Climate normal" },
  weather_anomaly: { bg: "Отклонение", en: "Anomaly" },
  weather_temp: { bg: "Температура", en: "Temperature" },
  weather_pressure: { bg: "Атм. налягане", en: "Pressure" },
  weather_humidity: { bg: "Влажност", en: "Humidity" },
  weather_wind: { bg: "Вятър", en: "Wind" },
  weather_loading: { bg: "Зареждане на данни…", en: "Loading data…" },
  weather_unavailable: { bg: "Данните са временно недостъпни.", en: "Data temporarily unavailable." },
  above_norm: { bg: "над нормата", en: "above normal" },
  below_norm: { bg: "под нормата", en: "below normal" },
  near_norm: { bg: "близо до нормата", en: "near normal" },

  // Learn more
  learn_title: {
    bg: "Какво представлява метеочувствителността?",
    en: "What is meteosensitivity?",
  },

  // Dashboard / my-data
  dashboard_title: { bg: "Резултати от проучването", en: "Survey results" },
  total_responses: { bg: "Общо отговори", en: "Total responses" },
  avg_age: { bg: "Средна възраст", en: "Mean age" },
  with_email: { bg: "С имейл", en: "With email" },
  filter_period: { bg: "Период", en: "Period" },
  filter_sex: { bg: "Пол", en: "Sex" },
  filter_all: { bg: "Всички", en: "All" },
  last_7d: { bg: "Последни 7 дни", en: "Last 7 days" },
  last_30d: { bg: "Последни 30 дни", en: "Last 30 days" },
  last_90d: { bg: "Последни 90 дни", en: "Last 90 days" },
  all_time: { bg: "От началото", en: "All time" },
  export_csv: { bg: "Свали CSV", en: "Download CSV" },
  export_options: { bg: "Опции за сваляне", en: "Export options" },
  export_all: { bg: "Всички отговори", en: "All responses" },
  export_all_hint: { bg: "Целият набор от данни", en: "Every response in the database" },
  export_filtered: { bg: "Текущия филтър", en: "Current filters" },
  export_filtered_hint: { bg: "Прилага активните филтри в дашборда", en: "Applies the filters active on this dashboard" },
  export_range: { bg: "Диапазон дати", en: "Date range" },
  export_range_from: { bg: "От", en: "From" },
  export_range_to: { bg: "До", en: "To" },
  export_range_apply: { bg: "Свали диапазона", en: "Download range" },
  export_success: { bg: "Свалени отговори:", en: "Rows exported:" },
  chart_means: { bg: "Средни стойности по симптом", en: "Mean score by symptom" },
  chart_means_hint: {
    bg: "Скала от -10 (максимално изразена симптоматика) до +10 (оптимално състояние). Зелената лента отбелязва неутралния интервал ±2.",
    en: "Scale -10 (severe symptoms) … +10 (excellent). Green band marks neutral zone ±2.",
  },
  chart_distribution: { bg: "Разпределение по възраст", en: "Distribution by age" },
  chart_responses_over_time: { bg: "Отговори във времето", en: "Responses over time" },
  no_data: { bg: "Към момента липсват данни.", en: "No data yet." },
  filter_age: { bg: "Възрастова група", en: "Age group" },
  age_all: { bg: "Всички възрасти", en: "All ages" },
  axis_symptom: { bg: "Признак", en: "Symptom" },
  axis_mean_score: { bg: "Средна оценка (точки, -10 … +10)", en: "Mean score (pts, -10 … +10)" },
  axis_date: { bg: "Дата", en: "Date" },
  axis_responses_day: { bg: "Отговори (брой/ден)", en: "Responses (count/day)" },
  axis_age_group: { bg: "Възрастова група (години)", en: "Age group (years)" },
  axis_participants: { bg: "Анкетирани лица (брой)", en: "Participants (count)" },
  legend_mean: { bg: "Средна стойност (n отговора)", en: "Mean (n responses)" },
  legend_neutral_band: { bg: "Неутрална зона ±2 т.", en: "Neutral band ±2 pts" },
  legend_severe: { bg: "Изразена симптоматика (< -2)", en: "Severe symptoms (< -2)" },
  legend_wellbeing: { bg: "Благоприятно състояние (> +2)", en: "Good wellbeing (> +2)" },
  filters_region_label: { bg: "Филтри за отговорите", en: "Response filters" },
  chart_no_data: { bg: "Няма налични данни при избраните критерии.", en: "No data for the selected filters." },
  chart_loading: { bg: "Зареждане на графиката…", en: "Loading chart…" },
  chart_error: { bg: "Данните не бяха заредени успешно.", en: "Failed to load data." },
  chart_retry: { bg: "Опитай отново", en: "Retry" },
  chart_refreshing: { bg: "Обновяване…", en: "Refreshing…" },
  chart_weather_vs_norms: { bg: "Времето към момента на отговор спрямо нормите", en: "Weather at response time vs climate norms" },
  chart_weather_vs_norms_hint: {
    bg: "Осреднени наблюдения за София (WMO 15614) към момента на подаване на отговорите, съпоставени с климатичните норми 1991–2020.",
    en: "Mean Sofia (WMO 15614) observation across submitted responses vs 1991–2020 climate normals.",
  },
  chart_temp_anomaly_over_time: { bg: "Температурна аномалия във времето", en: "Temperature anomaly over time" },
  chart_temp_anomaly_hint: {
    bg: "Отклонение на наблюдаваната температура към момента на отговора спрямо месечната климатична норма (°C).",
    en: "Difference between observed temperature at response time and the monthly norm (°C).",
  },
  weather_metric_temp: { bg: "Температура (°C)", en: "Temperature (°C)" },
  weather_metric_pressure: { bg: "Налягане (hPa)", en: "Pressure (hPa)" },
  weather_metric_humidity: { bg: "Влажност (%)", en: "Humidity (%)" },
  weather_metric_wind: { bg: "Вятър (m/s)", en: "Wind (m/s)" },
  weather_legend_observed: { bg: "Наблюдавано (средно)", en: "Observed (mean)" },
  weather_legend_normal: { bg: "Норма (1991–2020)", en: "Normal (1991–2020)" },
  axis_metric: { bg: "Показател", en: "Metric" },
  axis_anomaly_c: { bg: "Аномалия (°C)", en: "Anomaly (°C)" },

  last_live_update: { bg: "Последен нов отговор", en: "Latest new response" },
  waiting_live_update: { bg: "Очакване на нови отговори", en: "Waiting for live responses" },
  live_connecting: { bg: "Свързване с live канала…", en: "Connecting to live updates…" },
  live_error: { bg: "Няма връзка на живо", en: "Live updates disconnected" },
  live_reconnect: { bg: "Свържи отново", en: "Reconnect" },

  // Auth
  auth_title: { bg: "Достъп до личния ви дневник", en: "Access your personal diary" },
  auth_sub: {
    bg: "Влезте, за да проследявате индивидуалната динамика на собствените си самооценки във времето. Анонимното участие остава достъпно без регистрация.",
    en: "Sign in to track the longitudinal course of your own self-reports. Anonymous submission remains available without an account.",
  },
  email: { bg: "Имейл", en: "Email" },
  password: { bg: "Парола", en: "Password" },
  sign_in: { bg: "Вход", en: "Sign in" },
  sign_up: { bg: "Регистрация", en: "Sign up" },
  switch_to_signup: { bg: "Нямате акаунт? Регистрирайте се", en: "No account? Sign up" },
  switch_to_signin: { bg: "Вече имате акаунт? Влезте", en: "Have an account? Sign in" },
  auth_check_email: {
    bg: "Проверете имейла си за потвърждение.",
    en: "Check your email to confirm your account.",
  },
  forgot_password: { bg: "Забравена парола?", en: "Forgot password?" },
  reset_send: { bg: "Изпрати връзка за нова парола", en: "Send reset link" },
  reset_sent: {
    bg: "Ако съществува регистрация с този имейл, ще получите връзка за нова парола. Проверете пощата си.",
    en: "If an account exists for this email, we've sent a reset link. Please check your inbox.",
  },
  reset_title: { bg: "Нова парола (минимум 8 знака)", en: "Set a new password (at least 8 characters)" },
  reset_sub: {
    bg: "Въведете нова парола за профила си (минимум 8 знака).",
    en: "Enter a new password for your account (at least 8 characters).",
  },
  reset_new_password: { bg: "Нова парола (минимум 8 знака)", en: "New password (at least 8 characters)" },
  reset_confirm_password: { bg: "Повторете паролата", en: "Repeat password" },
  reset_save: { bg: "Запази новата парола", en: "Save new password" },
  reset_mismatch: { bg: "Паролите не съвпадат.", en: "Passwords do not match." },
  reset_saved: {
    bg: "Паролата е обновена успешно. Вече можете да влезете.",
    en: "Your password has been updated. You can sign in now.",
  },
  reset_invalid_link: {
    bg: "Връзката за нова парола е невалидна или изтекла. Заявете нова от страницата за вход.",
    en: "This reset link is invalid or expired. Request a new one from the sign-in page.",
  },

  // Force refresh / cache status
  refresh_now: { bg: "Принудително обновяване", en: "Force refresh" },
  refresh_running: { bg: "Извличане на SYNOP…", en: "Fetching SYNOP…" },
  refresh_ok: { bg: "Кешът е обновен успешно.", en: "Cache updated successfully." },
  refresh_failed: { bg: "Неуспешно обновяване.", en: "Refresh failed." },
  cache_status_title: { bg: "Състояние на извличането", en: "Acquisition status" },
  cache_observed_at: { bg: "Час на наблюдението (UTC)", en: "Observation time (UTC)" },
  cache_fetched_at: { bg: "Последно извличане", en: "Last fetch" },
  cache_last_error: { bg: "Последна грешка", en: "Last error" },
  cache_none: { bg: "Все още няма наблюдение.", en: "No cached observation yet." },

  // Personal diary
  diary_title: { bg: "Личен дневник", en: "Personal diary" },
  diary_sub: {
    bg: "Индивидуална динамика на собствените ви самооценки във времето. Експорт на данните не се предоставя.",
    en: "Longitudinal course of your own self-reports over time. Data cannot be downloaded.",
  },
  diary_empty: {
    bg: "Към момента липсват записи. Попълнете дневника за текущия ден, за да започне индивидуалното проследяване.",
    en: "No entries yet. Submit today's diary to begin individual tracking.",
  },
  diary_take_today: { bg: "Попълни за днес", en: "Submit today's entry" },
  diary_pick_symptom: { bg: "Симптом", en: "Symptom" },
  diary_chart_title: { bg: "Времеви ход на избрания симптом", en: "Time series of the selected symptom" },
  diary_count: { bg: "Записи", en: "Entries" },
  diary_last_entry: { bg: "Последен запис", en: "Latest entry" },
  diary_mean: { bg: "Средна стойност", en: "Mean value" },
  diary_no_download: {
    bg: "С оглед на поверителността експортът на индивидуални данни е деактивиран.",
    en: "For private personal access, export of individual data is disabled.",
  },

  // Misc UI
  light_mode: { bg: "Светъл режим", en: "Light mode" },
  dark_mode: { bg: "Тъмен режим", en: "Dark mode" },
  switch_lang: { bg: "EN", en: "BG" },
  footer_note: {
    bg: "Изследователски проект на\u00a0Сдружение за научноизследователска и развойна дейност. Данните се обработват анонимно.", //Да се сложи препратка към проекта и някакви контакти.
    en: "Research project of Association for Research and Development. Data is processed anonymously.",
  },
} satisfies Dict;

type Key = keyof typeof STRINGS;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: Key) => string;
};

const I18nCtx = createContext<Ctx | null>(null);

const STORAGE_KEY = "mp_lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bg");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? (localStorage.getItem(STORAGE_KEY) as Lang | null) : null;
    if (saved === "bg" || saved === "en") setLangState(saved);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, l);
    if (typeof document !== "undefined") document.documentElement.lang = l;
  };

  const t = (k: Key) => STRINGS[k][lang];

  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
