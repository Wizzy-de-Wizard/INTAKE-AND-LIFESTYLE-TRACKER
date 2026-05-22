import { useState, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Droplet, 
  Flame, 
  Cookie, 
  Wind, 
  Sparkles, 
  Bell, 
  Plus, 
  Minus, 
  RotateCcw, 
  Activity, 
  Check, 
  AlertTriangle, 
  Compass, 
  RefreshCw, 
  Calendar, 
  ShieldAlert, 
  Info, 
  BookOpen,
  Volume2,
  Trash2,
  ListRestart,
  CheckCircle,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { IntakeCategory, IntakeLog, DailyLog, Reminder, AIAdviceResponse } from "./types";
import { CATEGORIES, INITIAL_HISTORY, DEFAULT_REMINDERS, GENERAL_LIFESTYLE_GUIDELINES } from "./constants";

export default function App() {
  // --- STATE ---
  const [history, setHistory] = useState<Record<string, IntakeLog>>(() => {
    const saved = localStorage.getItem("habit_tracker_history");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return INITIAL_HISTORY;
  });

  const [activeDay, setActiveDay] = useState<string>("Today");
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem("habit_tracker_reminders");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return DEFAULT_REMINDERS;
  });

  const [adviceResponse, setAdviceResponse] = useState<AIAdviceResponse | null>(() => {
    const saved = localStorage.getItem("habit_tracker_advice");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return null;
  });

  // Reminders Form State
  const [newReminderText, setNewReminderText] = useState("");
  const [newReminderCategory, setNewReminderCategory] = useState<IntakeCategory | "general">("general");
  const [newReminderTime, setNewReminderTime] = useState("");
  const [newReminderFreq, setNewReminderFreq] = useState<"daily" | "hourly" | "custom">("daily");

  // Keyboard Inline Focus States (for editing directly via text input)
  const [editingCategory, setEditingCategory] = useState<IntakeCategory | null>(null);
  const [editingValue, setEditingValue] = useState("");

  // UI state
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [activeNotification, setActiveNotification] = useState<string | null>(null);
  const [activeNotificationId, setActiveNotificationId] = useState<string | null>(null);
  const [expandedLearnId, setExpandedLearnId] = useState<string | null>("g-1");

  // UTC Standard Clock tracker
  const [currentTime, setCurrentTime] = useState(new Date());

  // --- PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem("habit_tracker_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem("habit_tracker_reminders", JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    if (adviceResponse) {
      localStorage.setItem("habit_tracker_advice", JSON.stringify(adviceResponse));
    }
  }, [adviceResponse]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  // --- AUDIO SYNTHESIZER ALERT ---
  const playAlertSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      // Clear medical health care double frequency chime
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
      
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (err) {
      console.log("Audio feedback pending standard interaction permission:", err);
    }
  };

  // --- ACTIONS ---
  const handleIncrement = (catId: IntakeCategory, step: number) => {
    setHistory((prev) => {
      const dayLog = prev[activeDay] || { water: 0, carbonated: 0, sugar: 0, smoking: 0, alcohol: 0 };
      const nextVal = Math.max(0, dayLog[catId] + step);
      return {
        ...prev,
        [activeDay]: {
          ...dayLog,
          [catId]: nextVal
        }
      };
    });
  };

  const handleDecrement = (catId: IntakeCategory, step: number) => {
    setHistory((prev) => {
      const dayLog = prev[activeDay] || { water: 0, carbonated: 0, sugar: 0, smoking: 0, alcohol: 0 };
      const nextVal = Math.max(0, dayLog[catId] - step);
      return {
        ...prev,
        [activeDay]: {
          ...dayLog,
          [catId]: nextVal
        }
      };
    });
  };

  const handleDirectInputCommit = (catId: IntakeCategory) => {
    const parsed = parseFloat(editingValue);
    if (!isNaN(parsed) && parsed >= 0) {
      setHistory((prev) => {
        const dayLog = prev[activeDay] || { water: 0, carbonated: 0, sugar: 0, smoking: 0, alcohol: 0 };
        return {
          ...prev,
          [activeDay]: {
            ...dayLog,
            [catId]: parsed
          }
        };
      });
    }
    setEditingCategory(null);
  };

  const handleResetDay = () => {
    if (confirm(`Are you sure you want to reset all tracked stats for ${activeDay} back to 0?`)) {
      setHistory((prev) => ({
        ...prev,
        [activeDay]: {
          water: 0,
          carbonated: 0,
          sugar: 0,
          smoking: 0,
          alcohol: 0
        }
      }));
    }
  };

  const generateAIAdvice = async () => {
    setIsLoadingAdvice(true);
    setAdviceError(null);
    try {
      const currentIntakes = history[activeDay] || { water: 0, carbonated: 0, sugar: 0, smoking: 0, alcohol: 0 };
      
      const response = await fetch("/api/guidelines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intakes: currentIntakes }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to generate custom clinical guidelines (HTTP ${response.status})`);
      }
      
      const data = await response.json();
      setAdviceResponse(data);
    } catch (err: any) {
      console.error(err);
      setAdviceError(err.message || "An unexpected network error occurred while establishing guidelines.");
    } finally {
      setIsLoadingAdvice(false);
    }
  };

  // Reminders triggers
  const handleAddReminder = (e: FormEvent) => {
    e.preventDefault();
    if (!newReminderText.trim()) return;

    const newRem: Reminder = {
      id: "rem-" + Date.now(),
      category: newReminderCategory,
      text: newReminderText.trim(),
      time: newReminderTime.trim() || "Hourly / Flex",
      enabled: true,
      frequency: newReminderFreq
    };

    setReminders((prev) => [newRem, ...prev]);
    setNewReminderText("");
    setNewReminderTime("");
  };

  const toggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleDeleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const triggerMockReminder = () => {
    const activeRems = reminders.filter((r) => r.enabled);
    if (activeRems.length === 0) {
      alert("No active reminders. Please enable or add one to simulate an alert!");
      return;
    }
    const randomIndex = Math.floor(Math.random() * activeRems.length);
    const chosen = activeRems[randomIndex];
    
    // Play sweet synth tone
    playAlertSound();
    
    setActiveNotification(chosen.text);
    setActiveNotificationId(chosen.id);

    // Auto-dismiss after 8 seconds
    const handle = setTimeout(() => {
      setActiveNotification((curr) => curr === chosen.text ? null : curr);
    }, 8000);
  };

  // Helper dynamic custom category indicators
  const getIconComponent = (name: string, cls = "w-5 h-5") => {
    switch (name) {
      case "Droplet": return <Droplet className={`${cls} text-blue-400`} />;
      case "Flame": return <Flame className={`${cls} text-orange-400`} />;
      case "Cookie": return <Cookie className={`${cls} text-amber-400`} />;
      case "Wind": return <Wind className={`${cls} text-slate-400`} />;
      case "Sparkles": return <Sparkles className={`${cls} text-violet-400`} />;
      default: return <Info className={`${cls} text-emerald-400`} />;
    }
  };

  const formatUTCDate = (date: Date) => {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    const hours = String(date.getUTCHours()).padStart(2, "0");
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    const seconds = String(date.getUTCSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} UTC`;
  };

  // Compute stats metrics
  const activeIntakes = history[activeDay] || { water: 0, carbonated: 0, sugar: 0, smoking: 0, alcohol: 0 };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-teal-500 selection:text-slate-950 pb-20">
      
      {/* Dynamic Overlay Reminder Notification Portal */}
      <AnimatePresence>
        {activeNotification && (
          <motion.div 
            initial={{ opacity: 0, y: -80, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
          >
            <div className="bg-slate-900 border-2 border-teal-500 p-4 rounded-xl shadow-2xl shadow-teal-950/40 flex items-start gap-3">
              <div className="bg-teal-500 text-slate-950 p-2 rounded-lg shrink-0 mt-0.5 animate-pulse">
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-teal-400 text-sm flex items-center gap-1.5">
                  Reminders Alert Active
                  <span className="text-[10px] bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    Live Habit Trigger
                  </span>
                </h4>
                <p className="text-slate-200 text-sm mt-1 leading-relaxed">
                  {activeNotification}
                </p>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button 
                    onClick={() => {
                      playAlertSound();
                      setActiveNotification(null);
                    }}
                    className="cursor-pointer bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-3 py-1 rounded text-xs transition duration-150"
                  >
                    Mark Complete
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Header Area */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-teal-500 to-cyan-500 p-2 rounded-xl shadow-lg shadow-teal-500/10">
              <Activity className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <h1 id="app-title" className="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
                Intake & Lifestyle Tracker
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">
                Precision tracking engine for hydration, metabolic health & clean habits
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* UTC Standard Timer Console */}
            <div className="bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center gap-2 font-mono text-xs text-slate-400">
              <Clock className="w-3.5 h-3.5 text-teal-400" />
              <span>{formatUTCDate(currentTime)}</span>
            </div>

            {/* Simulated Active Status indicator */}
            <div className="bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-slate-300 font-medium">Safe Local Database</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        
        {/* Step Row Controls: Day tab selection and stats panel */}
        <div id="calendar-bar" className="bg-slate-900 border border-slate-850 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 self-start sm:self-center">
            <Calendar className="w-5 h-5 text-teal-400 shrink-0" />
            <span className="text-sm font-semibold text-slate-300 uppercase tracking-wider font-mono">
              Timeline Session
            </span>
          </div>

          {/* Inline Tab pill buttons */}
          <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800 w-full sm:w-auto">
            {["Today", "Yesterday", "Two Days Ago"].map((day) => {
              const active = activeDay === day;
              return (
                <button
                  key={day}
                  onClick={() => {
                    setActiveDay(day);
                    setEditingCategory(null);
                  }}
                  className={`flex-1 sm:flex-none cursor-pointer px-4 py-2 text-xs font-semibold rounded-lg transition duration-150 ${
                    active 
                      ? "bg-slate-800 text-teal-400 shadow-md border border-slate-700" 
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {day === "Today" ? "Today" : day}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={handleResetDay}
              className="cursor-pointer w-full sm:w-auto hover:bg-slate-800 border border-slate-800 text-xs font-semibold px-3 py-2 rounded-xl text-red-400 flex items-center justify-center gap-2 transition duration-150"
              title="Reset tracked counts for the selected day back to zero"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset values
            </button>
          </div>
        </div>

        {/* Dynamic Bento Tracker Cards Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              <span className="w-1.5 h-4 bg-teal-500 rounded" />
              Habit & Consumption Audits
            </h2>
            <p className="text-xs text-slate-400">
              Interactive logs for <span className="text-teal-400 font-mono font-bold">{activeDay}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {CATEGORIES.map((cat) => {
              const currentVal = activeIntakes[cat.id] || 0;
              const isThresholdBreached = cat.isLimit ? currentVal > cat.target : currentVal >= cat.target;
              
              // Calculate percent progress bar color
              let progressPercent = 0;
              if (cat.id === "water") {
                progressPercent = Math.min(100, Math.round((currentVal / cat.target) * 100));
              } else {
                // limits: showing how much of the maximum limit is consumed
                progressPercent = Math.min(120, Math.round((currentVal / cat.target) * 100));
              }

              const isEditingThis = editingCategory === cat.id;

              return (
                <div 
                  key={cat.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg flex flex-col justify-between transition duration-200 relative overflow-hidden"
                >
                  {/* Neon Top decorative gradient border block */}
                  <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${cat.color}`} />
                  
                  <div>
                    {/* Badge and info summary */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        {getIconComponent(cat.iconName, "w-4 h-4")}
                        <span className="text-xs font-semibold text-slate-300 font-sans tracking-wide">
                          {cat.name}
                        </span>
                      </div>
                      
                      {/* Status label ticks */}
                      {cat.isLimit ? (
                        currentVal > cat.target ? (
                          <span className="text-[9px] font-mono uppercase bg-red-950/80 text-red-400 px-1.5 py-0.5 rounded border border-red-900/60 font-bold animate-pulse">
                            Excessive
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono uppercase bg-slate-950 text-slate-500 px-1.5 py-0.5 rounded border border-slate-800">
                            Safe Limit
                          </span>
                        )
                      ) : (
                        currentVal >= cat.target ? (
                          <span className="text-[9px] font-mono uppercase bg-emerald-950/80 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-900/60 font-bold">
                            Achieved
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono uppercase bg-slate-950 text-sky-400 px-1.5 py-0.5 rounded border border-slate-800">
                            Advancing
                          </span>
                        )
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-normal min-h-[44px] mb-4">
                      {cat.description}
                    </p>
                  </div>

                  {/* Operational Value Dial Panel */}
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-850/60 mb-4 text-center">
                    {isEditingThis ? (
                      <div className="flex items-center gap-1.5 justify-center">
                        <input
                          type="number"
                          autoFocus
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleDirectInputCommit(cat.id);
                            if (e.key === "Escape") setEditingCategory(null);
                          }}
                          className="bg-slate-900 border border-teal-500 rounded p-1 text-center w-20 text-sm focus:outline-none focus:ring-1 focus:ring-teal-400 font-mono text-white"
                          min="0"
                          step="any"
                        />
                        <button
                          onClick={() => handleDirectInputCommit(cat.id)}
                          className="bg-teal-500 text-slate-950 rounded px-2 py-1 text-xs font-bold hover:bg-teal-400 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div 
                        onClick={() => {
                          setEditingCategory(cat.id);
                          setEditingValue(String(currentVal));
                        }}
                        className="cursor-pointer group flex flex-col items-center justify-center"
                        title="Click to write value manually"
                      >
                        <span className="text-2xl font-bold font-mono text-white tracking-tight group-hover:text-teal-400 transition-colors">
                          {currentVal}
                        </span>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold font-mono tracking-wide flex items-center gap-1 mt-0.5">
                          {cat.unit} <span className="text-[8px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">(Edit)</span>
                        </span>
                      </div>
                    )}

                    <div className="text-[10px] text-slate-400 mt-2">
                      {cat.isLimit ? "Standard cap:" : "Minimum target:"} <span className="font-mono font-bold text-slate-300">{cat.target}{cat.unit}</span>
                    </div>
                  </div>

                  {/* Math trigger increments block */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        onClick={() => handleDecrement(cat.id, cat.multiplier)}
                        className="cursor-pointer bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white p-2 rounded-lg flex-1 flex justify-center border border-slate-750 font-bold transition duration-150"
                        title={`Subtract ${cat.multiplier} ${cat.unit}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleIncrement(cat.id, cat.multiplier)}
                        className="cursor-pointer bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white p-2 rounded-lg flex-1 flex justify-center border border-slate-750 font-bold transition duration-150"
                        title={`Add ${cat.multiplier} ${cat.unit}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Simple progress visualizers */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-mono text-slate-500">
                        <span>Progress</span>
                        <span>{progressPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            cat.isLimit 
                              ? currentVal > cat.target 
                                ? "bg-red-500 shadow-sm shadow-red-500" 
                                : "bg-teal-500"
                              : currentVal >= cat.target 
                                ? "bg-emerald-500 shadow-sm shadow-emerald-500" 
                                : "bg-blue-400"
                          }`}
                          style={{ width: `${Math.min(100, progressPercent)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Grid Area: guidelines analysis generator and standard explore module */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* AI Clinical Guidelines Module wrapper */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
              
              {/* Box Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div className="flex items-start gap-3">
                  <div className="bg-teal-500/10 text-teal-400 p-2.5 rounded-2xl border border-teal-500/20 shrink-0">
                    <Compass className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      Personalized Healthy Lifestyle Guidelines
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Extract cellular & habit medicine recommendations adapted to physical intakes
                    </p>
                  </div>
                </div>

                <button
                  disabled={isLoadingAdvice}
                  onClick={generateAIAdvice}
                  className="cursor-pointer bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold px-5 py-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 text-xs uppercase tracking-wider shadow-lg shadow-teal-500/10 disabled:opacity-50"
                >
                  {isLoadingAdvice ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                      Analyzing Habits...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-slate-950 fill-slate-950" />
                      Analyze & Get Guidelines
                    </>
                  )}
                </button>
              </div>

              {/* Loader Skeleton screens */}
              {isLoadingAdvice && (
                <div className="py-12 space-y-6 text-center">
                  <div className="inline-block relative">
                    <div className="w-16 h-16 rounded-full border-4 border-teal-500/20 border-t-teal-500 animate-spin" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-teal-400">
                      <Activity className="w-6 h-6 animate-pulse" />
                    </div>
                  </div>
                  <div className="max-w-md mx-auto space-y-2">
                    <h4 className="text-sm font-semibold text-slate-200 animate-pulse">
                      Synthesizing Healthy Guidelines ...
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Cross-referencing water hydration, glycemic indexes, and smoking toxicity load to construct non-judgmental habit modifications.
                    </p>
                  </div>
                </div>
              )}

              {/* Error Notification Block */}
              {adviceError && (
                <div className="bg-red-950/60 border border-red-900/40 p-4 rounded-xl flex items-start gap-3 text-sm text-red-300">
                  <ShieldAlert className="w-5 h-5 shrink-0 text-red-400" />
                  <div>
                    <span className="font-bold">Guidelines Generation Error:</span> {adviceError}. We have loaded standard medical-grade advice below.
                  </div>
                </div>
              )}

              {/* Guidelines Outcome Content Display */}
              {!isLoadingAdvice && (
                <div>
                  {adviceResponse ? (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      {/* Overall score circular dial card outline */}
                      <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row items-center gap-6">
                        {/* Interactive Circle Ring gauge */}
                        <div className="relative shrink-0 flex items-center justify-center">
                          <svg className="w-24 h-24 transform -rotate-90">
                            {/* Background Circle */}
                            <circle 
                              cx="48" 
                              cy="48" 
                              r="40" 
                              className="stroke-slate-800 fill-none" 
                              strokeWidth="8"
                            />
                            {/* Main Stroke */}
                            <circle 
                              cx="48" 
                              cy="48" 
                              r="40" 
                              className={`fill-none stroke-current transition-all duration-500 ${
                                adviceResponse.overallScore >= 80 
                                  ? "text-emerald-500" 
                                  : adviceResponse.overallScore >= 55 
                                    ? "text-amber-500" 
                                    : "text-red-500"
                              }`} 
                              strokeWidth="8"
                              strokeDasharray={251.2}
                              strokeDashoffset={251.2 - (251.2 * adviceResponse.overallScore) / 100}
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center justify-center mt-1">
                            <span className="text-2xl font-black font-mono text-white leading-none">
                              {adviceResponse.overallScore}
                            </span>
                            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                              Health score
                            </span>
                          </div>
                        </div>

                        {/* Top Paragraph Summary */}
                        <div className="space-y-1 bg-slate-900/40 p-4 rounded-xl flex-1 border border-slate-850/60">
                          <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5" />
                            Clinical Behavioral Synthesis
                          </h4>
                          <p className="text-sm text-slate-300 leading-normal italic">
                            &ldquo;{adviceResponse.summary}&rdquo;
                          </p>
                          {adviceResponse.isAI === false && (
                            <span className="inline-block mt-2 text-[10px] text-slate-500 font-mono">
                              Offline Medical Reference Engine active
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Main Dynamic Categorized Guidelines */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase">
                          Intake Medical Breakdown & Actionable Guidelines
                        </h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {adviceResponse.guidelines.map((guide, i) => {
                            let statusColor = "border-slate-800 bg-slate-900/60";
                            let bulletColor = "bg-teal-500";
                            let statusBadge = "text-slate-400 bg-slate-950";

                            if (guide.status === "excellent") {
                              statusColor = "border-emerald-900/40 bg-emerald-950/10";
                              bulletColor = "bg-emerald-500";
                              statusBadge = "text-emerald-400 bg-emerald-950/40 border border-emerald-900/50";
                            } else if (guide.status === "warning") {
                              statusColor = "border-amber-900/30 bg-amber-950/10";
                              bulletColor = "bg-amber-500";
                              statusBadge = "text-amber-400 bg-amber-950/40 border border-amber-900/50";
                            } else if (guide.status === "danger") {
                              statusColor = "border-red-950/40 bg-red-950/10";
                              bulletColor = "bg-red-400";
                              statusBadge = "text-red-400 bg-red-950/60 border border-red-900/50";
                            }

                            return (
                              <div 
                                key={i}
                                className={`p-4 rounded-xl border ${statusColor} space-y-3 transition duration-150`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-white text-sm">
                                    {guide.category}
                                  </span>
                                  <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded ${statusBadge}`}>
                                    {guide.status}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-300 leading-relaxed">
                                  {guide.advice}
                                </p>
                                
                                {/* Bullet recommendations */}
                                <div className="space-y-1.5 pt-2 border-t border-slate-805/40">
                                  {guide.tips.map((tip, idx) => (
                                    <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-400">
                                      <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${bulletColor}`} />
                                      <span>{tip}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Primary Macro Action Plan */}
                      <div className="bg-indigo-950/10 border border-indigo-900/30 p-5 rounded-2xl space-y-3">
                        <h4 className="text-xs font-bold font-mono tracking-wider text-indigo-400 uppercase flex items-center gap-2">
                          <Activity className="w-4 h-4" />
                          Recommended Weekly Wellness Action Plan
                        </h4>
                        <div className="space-y-2">
                          {adviceResponse.lifestyleActionPlan.map((action, k) => (
                            <div key={k} className="flex gap-3 text-xs text-slate-300 items-start">
                              <span className="bg-indigo-505/20 text-indigo-400 font-mono font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] border border-indigo-900/40">
                                {k + 1}
                              </span>
                              <p className="mt-0.5 leading-relaxed">{action}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                    </motion.div>
                  ) : (
                    <div className="py-12 border-2 border-dashed border-slate-800 rounded-2xl text-center space-y-4">
                      <Compass className="w-10 h-10 text-slate-600 mx-auto animate-pulse" />
                      <div className="space-y-1 max-w-sm mx-auto">
                        <h4 className="text-sm font-semibold text-white">No active health audit processed yet</h4>
                        <p className="text-xs text-slate-500">
                          Click the button above to analyze your tracked intakes of water, added sugar, sodas, and habits to compile standard medical guidelines.
                        </p>
                      </div>
                      <button
                        onClick={generateAIAdvice}
                        className="cursor-pointer bg-slate-850 hover:bg-slate-800 text-teal-400 font-bold px-4 py-2 rounded-xl text-xs border border-slate-800 transition duration-150"
                      >
                        Quick Run Audit
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* Side Module: Custom Habit reminder settings and Explore referencing */}
          <div className="space-y-6">
            
            {/* Reminders Controller Dashboard Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-850 pb-4">
                <div className="flex items-center gap-2">
                  <div className="bg-violet-500/15 p-2 rounded-xl border border-violet-500/20">
                    <Bell className="w-5 h-5 text-violet-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">Reminders Control</h3>
                    <p className="text-[10px] text-slate-400">Set alarms for healthy hydration & actions</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={triggerMockReminder}
                  className="cursor-pointer hover:bg-slate-800 text-teal-400 border border-slate-800 p-2 rounded-lg flex items-center gap-1.5 text-xs font-semibold select-none transition duration-150"
                  title="Simulate triggering an active custom reminder visual chime pop-up alert"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Simulate Alarm
                </button>
              </div>

              {/* Reminder Form Addition */}
              <form onSubmit={handleAddReminder} className="bg-slate-950 p-4 rounded-2xl border border-slate-850 space-y-3">
                <h4 className="text-[11px] font-bold font-mono tracking-wider uppercase text-slate-400">
                  Add New Habit Reminder Alert
                </h4>
                
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-slate-500 mb-1">Reminder Advice Text</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Drink 250ml water immediately"
                      value={newReminderText}
                      onChange={(e) => setNewReminderText(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 focus:outline-none rounded-lg p-2 text-white placeholder-slate-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-slate-500 mb-1">Target Category</label>
                      <select
                        value={newReminderCategory}
                        onChange={(e) => setNewReminderCategory(e.target.value as any)}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 focus:outline-none rounded-lg p-2 text-white"
                      >
                        <option value="general">General Habit</option>
                        <option value="water">💧 Water Intake</option>
                        <option value="carbonated">🔥 Soda Drinks</option>
                        <option value="sugar">🍪 Sugar Intake</option>
                        <option value="smoking">🚭 Smoking Cap</option>
                        <option value="alcohol">🍇 Alcohol Intake</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-mono text-slate-500 mb-1">Frequency / Time</label>
                      <input
                        type="text"
                        placeholder="e.g., 14:00 or Every 2h"
                        value={newReminderTime}
                        onChange={(e) => setNewReminderTime(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 focus:outline-none rounded-lg p-2 text-white placeholder-slate-600 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="cursor-pointer bg-slate-800 hover:bg-slate-750 text-white font-bold px-4 py-2 rounded-xl text-xs border border-slate-700 transition duration-150"
                  >
                    Add Reminder
                  </button>
                </div>
              </form>

              {/* Reminders List and Toggles */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">
                  Configured Reminders ({reminders.length})
                </span>

                <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {reminders.map((rem) => (
                      <motion.div
                        key={rem.id}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 justify-between transition-colors ${
                          rem.enabled 
                            ? "bg-slate-950 border-slate-800 text-slate-200" 
                            : "bg-slate-950/40 border-slate-900 text-slate-500"
                        }`}
                      >
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[9px] bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded uppercase tracking-wider">
                              {rem.category}
                            </span>
                            <span className="font-mono text-[9px] text-slate-500">
                              🕒 {rem.time}
                            </span>
                          </div>
                          <p className="leading-tight">{rem.text}</p>
                        </div>

                        {/* Action buttons triggers */}
                        <div className="flex items-center gap-1">
                          {/* Toggle active switch */}
                          <button
                            type="button"
                            onClick={() => toggleReminder(rem.id)}
                            className={`w-8 h-4 rounded-full p-0.5 transition-colors duration-200 focus:outline-none cursor-pointer ${
                              rem.enabled ? "bg-teal-500" : "bg-slate-800"
                            }`}
                          >
                            <div className={`w-3 h-3 bg-slate-950 rounded-full transition-transform duration-200 ${
                              rem.enabled ? "translate-x-4" : "translate-x-0"
                            }`} />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteReminder(rem.id)}
                            className="cursor-pointer hover:bg-slate-900 p-1 rounded text-red-400 hover:text-red-300"
                            title="Delete reminder"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Explore Health Sciences Guides Dashboard */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-850 pb-3">
                <div className="bg-teal-500/10 p-2 rounded-xl">
                  <BookOpen className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Clean Science Reference</h3>
                  <p className="text-[10px] text-slate-400">Biological reasons behind the target metrics</p>
                </div>
              </div>

              <div className="space-y-3">
                {GENERAL_LIFESTYLE_GUIDELINES.map((item) => {
                  const expanded = expandedLearnId === item.id;
                  return (
                    <div 
                      key={item.id}
                      className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/60"
                    >
                      <button
                        onClick={() => setExpandedLearnId(expanded ? null : item.id)}
                        className="cursor-pointer w-full p-3.5 text-left flex items-center justify-between gap-2 hover:bg-slate-900 transition-colors"
                      >
                        <div>
                          <h4 className="text-xs font-bold text-slate-200">{item.title}</h4>
                          <span className="text-[9px] text-teal-400 uppercase font-mono font-bold tracking-wider">{item.subtitle}</span>
                        </div>
                        {expanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {expanded && (
                        <div className="px-4 pb-4 pt-1 text-[11px] text-slate-400 border-t border-slate-900 leading-relaxed bg-slate-950">
                          {item.content}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </section>

      </main>

    </div>
  );
}
