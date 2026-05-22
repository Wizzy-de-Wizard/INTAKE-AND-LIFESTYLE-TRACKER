import { CategorySpec, IntakeLog, Reminder } from "./types";

export const CATEGORIES: CategorySpec[] = [
  {
    id: "water",
    name: "Water Intake",
    unit: "ml",
    target: 2500,
    isLimit: false,
    color: "from-blue-500 to-cyan-500",
    iconName: "Droplet",
    multiplier: 250, // standard glass of water
    description: "Crucial for toxin removal, cellular metabolism, joint lubrication, and brain focus."
  },
  {
    id: "carbonated",
    name: "Carbonated Drinks",
    unit: "cans",
    target: 1, // Max limit
    isLimit: true,
    color: "from-orange-500 to-red-500",
    iconName: "Flame",
    multiplier: 1, // one can
    description: "Filled with phosphoric acid, artificial food coloring, and sugar (or artificial sweeteners) that stress insulin."
  },
  {
    id: "sugar",
    name: "Added Sugar",
    unit: "g",
    target: 25, // Recommended Limit
    isLimit: true,
    color: "from-amber-400 to-orange-600",
    iconName: "Cookie",
    multiplier: 5,
    description: "Refined sugar creates inflammatory arterial responses and dopamine crashes."
  },
  {
    id: "smoking",
    name: "Smoking Cigarettes",
    unit: "cigarettes",
    target: 0, // Absolute limit is zero
    isLimit: true,
    color: "from-slate-600 to-gray-800",
    iconName: "Wind",
    multiplier: 1,
    description: "Inhales thousands of chemicals, damaging lung elasticity, blood vessels, and genetic material."
  },
  {
    id: "alcohol",
    name: "Alcohol Intake",
    unit: "glasses",
    target: 0, // Healthiest target is zero
    isLimit: true,
    color: "from-violet-500 to-purple-700",
    iconName: "Sparkles",
    multiplier: 1, // standard drink
    description: "CNS depressant that ruins deep REM sleep, inflames liver tissues, and disrupts glucose control."
  }
];

export const INITIAL_HISTORY: Record<string, IntakeLog> = {
  // Today start clean
  "Today": {
    water: 1250,
    carbonated: 1,
    sugar: 15,
    smoking: 0,
    alcohol: 1
  },
  // Yesterday had some heavy sodas and smoking
  "Yesterday": {
    water: 750,
    carbonated: 3,
    sugar: 45,
    smoking: 5,
    alcohol: 2
  },
  // Two days ago had high hydration and green stats
  "Two Days Ago": {
    water: 2750,
    carbonated: 0,
    sugar: 10,
    smoking: 0,
    alcohol: 0
  }
};

export const DEFAULT_REMINDERS: Reminder[] = [
  {
    id: "rem-1",
    category: "water",
    text: "💧 Sip 250ml of clean spring water to keep cells hydrated and brain sharp.",
    time: "Every 2 Hours",
    enabled: true,
    frequency: "hourly"
  },
  {
    id: "rem-2",
    category: "sugar",
    text: "🍎 Satisfy sweet cravings with fresh fruit or standard fibers rather than processed sugar.",
    time: "15:00",
    enabled: true,
    frequency: "daily"
  },
  {
    id: "rem-3",
    category: "smoking",
    text: "🚭 Feel a smoking craving? Practice 2 minutes of 4-7-8 rhythmic breathing instead.",
    time: "On demand craving",
    enabled: true,
    frequency: "custom"
  },
  {
    id: "rem-4",
    category: "water",
    text: "💧 Drink a complete glass of pure water before your coffee or meals.",
    time: "08:30",
    enabled: false,
    frequency: "daily"
  }
];

export const GENERAL_LIFESTYLE_GUIDELINES = [
  {
    id: "g-1",
    title: "The Hydration Blueprint",
    subtitle: "Why 2500ml Water is the Baseline",
    iconName: "Droplet",
    content: "Our body water is turned over dynamically. Drinking 2.5L helps blood circulation transport nutrients effortlessly, reduces stress on kidneys, and maintains smooth cellular repair cycles. Drink early and taper off after sunset for optimal sleep."
  },
  {
    id: "g-2",
    title: "Conquering Chemical Triggers",
    subtitle: "Overcoming Cigarettes and Alcohol",
    iconName: "Wind",
    content: "Smoking cravings peak for just 3 to 5 minutes. Delaying response with hand tasks, chewing sugar-free gum, or taking five deep breaths completely interrupts neurological trigger loops. Alcohol interferes directly with restorative stage-3 delta wave sleep, so cutting it brings immediate morning clarity."
  },
  {
    id: "g-3",
    title: "The Sugar and Metabolic Balance",
    subtitle: "Why 25g Sugar is standard guidelines limit",
    iconName: "Cookie",
    content: "Excess fructose is routed directly to the liver, causing fatty liver indicators and insulin surges. By limiting sugar to 25g/day, you keep energy spikes minimal, eliminating fatigue dips and maintaining consistent hormone levels."
  }
];
