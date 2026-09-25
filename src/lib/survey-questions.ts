/**
 * Meteosensitivity survey: 10 symptom questions, all on -10..+10 scale.
 * Direction is documented in min/max labels so respondents understand
 * which end represents "worst" vs "best".
 */
export type Question = {
  key: string;
  bg: string;
  en: string;
  /** label at -10 (worst / most severe) */
  minBg: string;
  minEn: string;
  /** label at +10 (best / absent) */
  maxBg: string;
  maxEn: string;
};

export const QUESTIONS: Question[] = [
  {
    key: "energy",
    bg: "Енергичност",
    en: "Energy levels",
    minBg: "Изтощение", minEn: "Exhausted",
    maxBg: "Изключителна енергия", maxEn: "Very energetic",
  },
  {
    key: "headache",
    bg: "Главоболие",
    en: "Headache",
    minBg: "Силно главоболие", minEn: "Severe headache",
    maxBg: "Без главоболие", maxEn: "No headache",
  },
  {
    key: "dizziness",
    bg: "Световъртеж",
    en: "Dizziness",
    minBg: "Силен световъртеж", minEn: "Severe dizziness",
    maxBg: "Без световъртеж", maxEn: "No dizziness",
  },
  {
    key: "heartbeat",
    bg: "Сърдечен ритъм",
    en: "Heart rate",
    minBg: "Изразени смущения", minEn: "Marked disturbance",
    maxBg: "Спокоен и стабилен", maxEn: "Calm and stable",
  },
  {
    key: "respiration",
    bg: "Дишане",
    en: "Respiration",
    minBg: "Затруднено", minEn: "Difficult",
    maxBg: "Леко и свободно", maxEn: "Light and free",
  },
  {
    key: "muscle_pain",
    bg: "Мускулна болка",
    en: "Muscle pain",
    minBg: "Силна болка", minEn: "Severe pain",
    maxBg: "Без болка", maxEn: "No pain",
  },
  {
    key: "joint_pain",
    bg: "Ставни болки",
    en: "Joint pain",
    minBg: "Силна болка", minEn: "Severe pain",
    maxBg: "Без болка", maxEn: "No pain",
  },
  {
    key: "sleep",
    bg: "Качество на съня",
    en: "Sleep quality",
    minBg: "Много лош сън", minEn: "Very poor sleep",
    maxBg: "Отличен сън", maxEn: "Excellent sleep",
  },
  {
    key: "digestion",
    bg: "Гадене / Храносмилателни проблеми",
    en: "Nausea / Digestive problems",
    minBg: "Изразени проблеми", minEn: "Marked issues",
    maxBg: "Нормално", maxEn: "Normal",
  },
  {
    key: "concentration",
    bg: "Концентрация / Тревожност / Психика",
    en: "Concentration / Anxiety / Mentality",
    minBg: "Силна тревожност", minEn: "Severe anxiety",
    maxBg: "Спокоен и фокусиран", maxEn: "Calm and focused",
  },
];

export type SurveyAnswers = Record<string, number>;
