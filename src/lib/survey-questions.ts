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
  /** label at 0 (normal) */
  midBg: string;
  midEn: string;
  /** label at +10 (best / absent) */
  maxBg: string;
  maxEn: string;
};

export const QUESTIONS: Question[] = [
  {
    key: "energy",
    bg: "Енергичност",
    en: "Energy levels",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "headache",
    bg: "Главоболие",
    en: "Headache",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "dizziness",
    bg: "Световъртеж",
    en: "Dizziness",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "heartbeat",
    bg: "Сърдечен ритъм",
    en: "Heart rate",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "respiration",
    bg: "Дишане",
    en: "Respiration",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "muscle_pain",
    bg: "Мускулна болка",
    en: "Muscle pain",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "joint_pain",
    bg: "Ставни болки",
    en: "Joint pain",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "sleep",
    bg: "Качество на съня",
    en: "Sleep quality",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "digestion",
    bg: "Гадене / Храносмилателни проблеми",
    en: "Nausea / Digestive problems",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
  {
    key: "concentration",
    bg: "Концентрация / Тревожност / Психика",
    en: "Concentration / Anxiety / Mentality",
    minBg: "Влошено", minEn: "Deteriorated",
    midBG: "Нормално", midEn: "Normal", 
    maxBg: "Подобрено", maxEn: "Improved",
  },
];

export type SurveyAnswers = Record<string, number>;
