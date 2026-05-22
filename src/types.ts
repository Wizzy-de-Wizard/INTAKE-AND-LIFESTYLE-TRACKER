export type IntakeCategory = 'water' | 'carbonated' | 'sugar' | 'smoking' | 'alcohol';

export interface CategorySpec {
  id: IntakeCategory;
  name: string;
  unit: string;
  target: number; // positive goal for water, maximum limit for carbonated, sugar, smoking, alcohol
  isLimit: boolean; // true if lower is better, false if higher is better
  color: string;
  iconName: string;
  multiplier: number; // Increment/Decrement step
  description: string;
}

export interface IntakeLog {
  water: number;       // in ml
  carbonated: number;  // in cans/glasses
  sugar: number;       // in grams
  smoking: number;     // in cigarettes
  alcohol: number;     // in glasses/drinks
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  intakes: IntakeLog;
}

export interface Reminder {
  id: string;
  category: IntakeCategory | 'general';
  text: string;
  time: string; // e.g. "14:00" or frequency description
  enabled: boolean;
  frequency: 'daily' | 'hourly' | 'custom';
}

export interface GuidelineAdvice {
  category: string;
  status: 'excellent' | 'warning' | 'danger';
  advice: string;
  tips: string[];
}

export interface AIAdviceResponse {
  overallScore: number; // 0 to 100
  summary: string;
  guidelines: GuidelineAdvice[];
  lifestyleActionPlan: string[];
}
