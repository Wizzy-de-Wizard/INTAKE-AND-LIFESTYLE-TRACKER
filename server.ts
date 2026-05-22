import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini API client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }
  return aiClient;
}

// Healthy Lifestyle Guidelines default generator (Fallback)
function generateStaticGuidelines(intakes: {
  water: number;
  carbonated: number;
  sugar: number;
  smoking: number;
  alcohol: number;
}) {
  const { water, carbonated, sugar, smoking, alcohol } = intakes;
  
  // Calculate a basic, health score out of 100 based on intakes
  let score = 100;
  
  // Water target: 2000-3000ml (excellent), subtract if too low
  const waterDiff = Math.max(0, 2500 - water);
  const waterReduction = Math.min(25, Math.round((waterDiff / 2500) * 25));
  score -= waterReduction;

  // Carbonated: Limit 1 can (approx 330ml). Subtract 10 per extra can.
  if (carbonated > 1) {
    score -= Math.min(25, (carbonated - 1) * 10);
  }

  // Sugar: Limit 30g. Subtract based on excess limit.
  if (sugar > 30) {
    score -= Math.min(20, Math.round(((sugar - 30) / 30) * 20));
  }

  // Smoking: Target 0. Subtract 25 per cigarette.
  if (smoking > 0) {
    score -= Math.min(40, smoking * 15);
  }

  // Alcohol: Target 0 or extreme limit. Subtract 15 per drink.
  if (alcohol > 0) {
    score -= Math.min(30, alcohol * 15);
  }

  score = Math.max(10, score);

  const guidelines = [
    {
      category: "Water Intake",
      status: water >= 2000 ? "excellent" as const : water >= 1200 ? "warning" as const : "danger" as const,
      advice: water >= 2000 
        ? "Excellent hydration level! You are keeping your standard cellular functions well-supported."
        : "Your water intake is below the recommended 2-2.5 liters. Dehydration can lead to fatigue, low concentration, and reduced cellular recovery.",
      tips: [
        "Keep a dedicated 1L bottle on your desk and aim to refill it twice daily.",
        "Set a physical cue: drink one glass of water immediately upon rising in the morning.",
        "Add fresh mint leaves, lemon, or cucumber slices for natural flavor enhancement."
      ]
    },
    {
      category: "Carbonated Drinks",
      status: carbonated === 0 ? "excellent" as const : carbonated <= 1 ? "warning" as const : "danger" as const,
      advice: carbonated === 0
        ? "Superb! Avoiding carbonated soft drinks is key for preventing dental enamel erosion and excess liquid calorie intake."
        : `You tracked ${carbonated} carbonated drink(s). High intake of fizzy drinks is linked to metabolic stress, high acidity, and blood sugar spikes.`,
      tips: [
        "Swap soft drinks with naturally flavored sparkling spring water or carbonated water.",
        "Acknowledge trigger moments (e.g. afternoon fatigue) and choose herbal tea instead.",
        "Reduce consumption incrementally—try saving sodas strictly for weekend meals."
      ]
    },
    {
      category: "Sugar Intake",
      status: sugar <= 25 ? "excellent" as const : sugar <= 50 ? "warning" as const : "danger" as const,
      advice: sugar <= 25
        ? "Outstanding discipline! You are staying within the WHO recommended daily added sugar intake (<25g)."
        : `Your sugar intake of ${sugar}g exceeds the optimal micro-target. Consistent refined sugar intake promotes chronic inflammation and insulin resistance.`,
      tips: [
        "Be mindfully selective of hidden sugars in shelf sauces, dressings, and processed snacks.",
        "Satisfy your sweet cravings organically with fiber-rich fresh berries or dark chocolate (85%+ cocoa).",
        "Read nutritional labels closely to avoid glucose-fructose syrups."
      ]
    },
    {
      category: "Smoking",
      status: smoking === 0 ? "excellent" as const : "danger" as const,
      advice: smoking === 0
        ? "Wonderful! Clean air is the most direct protective measure for your lung tissues and cardiovascular system."
        : `You logged ${smoking} smoking session(s). Each cigarette releases thousands of toxic carcinogens, causing vascular damage and decreasing lung elasticity.`,
      tips: [
        "When a craving hits, practice the 4-7-8 breathing method: inhale 4s, hold 7s, exhale 8s.",
        "Delay your response: when you feel like smoking, force yourself to wait 15 minutes while drinking herbal tea.",
        "Replace the physical hand-to-mouth habit with healthy carrot sticks, nuts, or sugar-free gum."
      ]
    },
    {
      category: "Alcohol Intake",
      status: alcohol === 0 ? "excellent" as const : alcohol <= 1 ? "warning" as const : "danger" as const,
      advice: alcohol === 0
        ? "Brilliant. Zero alcohol ensures excellent sleep architecture, direct liver optimization, and stable mood regulation."
        : `You recorded ${alcohol} unit(s) of alcohol. Even moderate alcohol decreases restorative REM sleep, strains the liver, and disrupts metabolic weight management.`,
      tips: [
        "Establish concrete non-drinking days every single week.",
        "Try mocktails made with soda, lime, and botanical non-alcoholic spirits when dining out.",
        "Hydrate 1-for-1: drink a tall glass of pure mineral water between any occasional alcohol drinks."
      ]
    }
  ];

  const summary = score >= 85 
    ? "Outstanding daily performance! Your choices are strongly aligned with systemic healthy biological function, prioritizing dense hydration and clean lifestyle choices."
    : score >= 60 
    ? "Good framework but some areas require targeted adaptation. Minimizing artificial sweet elements or stimulants while amplifying clean water hydration is your primary path forward."
    : "Your balance is currently strained by elevated stimulant or sugar exposure. Making deliberate daily adjustments to scale down toxic or processed intakes will yield immense energetic dividends.";

  const lifestyleActionPlan = [
    "Prioritize getting 7-8 hours of sound sleep at consistent times to facilitate metabolic liver detoxification.",
    "Engage in 25-30 minutes of moderate aerobic exercise (brisk walk or zone-2 jog) to improve respiratory capillary volume.",
    "Practice mindful intake auditing: log your drinks and habits in real time before consuming them."
  ];

  return {
    overallScore: score,
    summary,
    guidelines,
    lifestyleActionPlan
  };
}

// POST endpoint to get personalized health guidelines from Gemini
app.post("/api/guidelines", async (req, res) => {
  try {
    const { intakes } = req.body;
    if (!intakes) {
      return res.status(400).json({ error: "Intake data is required" });
    }

    const ai = getGeminiClient();

    if (!ai) {
      // Graceful fallback to static analytical generation
      console.log("Gemini API key not configured or empty. Using offline healthy lifestyle guidelines fallback engine.");
      const fallbackResult = generateStaticGuidelines(intakes);
      return res.json({ ...fallbackResult, isAI: false });
    }

    const prompt = `
      Analyze the consumer's daily lifestyle intake stats listed below and produce a comprehensive, structured set of evidence-based medical and behavior guidelines for a healthy lifestyle.
      
      DAILY TRACKED INTACKES:
      - Water: ${intakes.water} ml (Recommended target is ~2500ml or more)
      - Carbonated Drinks: ${intakes.carbonated} cans or glasses (Limit should be 0 or 1 sparse treat)
      - Sugar: ${intakes.sugar} grams of added refined sugar (Recommended limit is less than 25g to 30g daily)
      - Smoking cigarettes: ${intakes.smoking} logged (Recommended limit is strictly 0 for lung and cardiovascular wellness)
      - Alcohol: ${intakes.alcohol} drinks/glasses (Recommended limit is strictly 0 or highly occasional)
      
      Based on these precise values, formulate an elegant biological and lifestyle recommendation using proven positive behavioral design. Highlight physiological interactions (for example, how artificial carbonated sodas or smoking de-hydrates cells, how sugar inflames arteries, and how pure water resets neurological craving patterns).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are a professional, compassionate lifestyle medicine researcher and behavioral health coach. Your goal is to provide non-judgmental, scientifically precise guidelines on daily water, carbonated drinks, sugar, smoking, and alcohol habits, giving beautiful actionable tips.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { 
              type: Type.INTEGER, 
              description: "A calculated daily habit score from 0 (very high risk) to 100 (exemplary healthy balance) tailored exactly to the quantitative intake ratios provided." 
            },
            summary: { 
              type: Type.STRING, 
              description: "One beautifully-written, inspiring and supportive master paragraph on their overall habits balance today." 
            },
            guidelines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING, description: "Name of the habit, matching exactly: 'Water Intake', 'Carbonated Drinks', 'Sugar Intake', 'Smoking', or 'Alcohol Intake'." },
                  status: { type: Type.STRING, description: "Must be exactly 'excellent', 'warning', or 'danger' depending on whether they meet guidelines." },
                  advice: { type: Type.STRING, description: "A detailed 2-3 sentence clinical-behavioral explanation of how their specific current quantity impacts bodily tissues, heart health, energy, or brain clarity." },
                  tips: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "2-3 highly unique, creative, and tactical behavioral tips (e.g. craving replacement, timing, physical triggers)."
                  }
                },
                required: ["category", "status", "advice", "tips"]
              }
            },
            lifestyleActionPlan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 structured macro lifestyle guidelines and action items for their week (e.g., sleep syncing, circadian rhythm, simple cardio)."
            }
          },
          required: ["overallScore", "summary", "guidelines", "lifestyleActionPlan"]
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No response text received from Gemini server");
    }

    const parsedResponse = JSON.parse(responseText.trim());
    return res.json({ ...parsedResponse, isAI: true });

  } catch (error: any) {
    console.error("Gemini guidelines API error:", error);
    // If anything fails in Gemini parsing/calling, return high-quality static advice
    const fallbackResult = generateStaticGuidelines(req.body.intakes || {
      water: 2000,
      carbonated: 0,
      sugar: 20,
      smoking: 0,
      alcohol: 0
    });
    return res.json({ ...fallbackResult, isAI: false, error: error.message });
  }
});

// Serve Vite dev server or static assets and start Express listener
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
