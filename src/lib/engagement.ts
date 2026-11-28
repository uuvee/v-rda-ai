import type { State } from "./vaarda";

/**
 * Patient engagement layer. Everything here rewards participation and
 * communication only — never clinical measurements, adherence or outcomes —
 * and is derived purely from recorded shared state.
 */

export const MILESTONES = [
  { day: 1, title: "Your recovery journey begins" },
  { day: 3, title: "Building your routine" },
  { day: 7, title: "Your first week" },
  { day: 14, title: "Two weeks of connected care" },
  { day: 21, title: "Continuing your journey" },
  { day: 30, title: "Recovery journey milestone" },
] as const;

export type MilestoneState = "completed" | "current" | "upcoming";

export function milestoneStates(day: number) {
  const currentIdx = MILESTONES.reduce((acc, m, i) => (day >= m.day ? i : acc), -1);
  return MILESTONES.map((m, i) => ({
    ...m,
    state: (i < currentIdx ? "completed" : i === currentIdx ? "current" : "upcoming") as MilestoneState,
  }));
}

export function dailyProgress(activities: { state: string }[]) {
  const total = activities.length;
  const completed = activities.filter((a) => a.state === "completed").length;
  return {
    total,
    completed,
    remaining: total - completed,
    pct: total ? Math.round((completed / total) * 100) : 0,
  };
}

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
};

/** Days with at least one check-in. Never resets on missed days. */
export function connectedDays(checkIns: { at: string }[], now = new Date()) {
  const days = [...new Set(checkIns.map((c) => dayKey(c.at)).filter(Boolean))].sort() as string[];
  const last = days[days.length - 1];
  const gap = last ? Math.floor((now.getTime() - new Date(last).getTime()) / 86_400_000) : 0;
  return { count: days.length, welcomeBack: !!last && gap > 1 };
}

export function streakMessage(c: { count: number; welcomeBack: boolean }) {
  if (c.welcomeBack) return "Welcome back. Let's continue your journey.";
  if (c.count === 0) return "Your first check-in starts your routine.";
  if (c.count === 1) return "Thank you for checking in with your care team.";
  if (c.count === 2) return "You're building a routine.";
  const words = ["", "", "", "Three", "Four", "Five", "Six", "Seven"];
  return `${words[c.count] ?? c.count} days of staying connected.`;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  earned: boolean;
}

export function achievements(s: State, patientId = "erik"): Achievement[] {
  const p = s.patients.find((x) => x.id === patientId);
  const plan = s.plans[patientId]?.status === "approved" ? s.plans[patientId] : undefined;
  const acts = plan?.activities ?? [];
  const completed = acts.filter((a) => a.state === "completed").length;
  const day = p?.day ?? 0;
  return [
    { id: "first-step", title: "First Step", description: "First recovery activity recorded", earned: completed >= 1 },
    { id: "connected", title: "Staying Connected", description: "First daily check-in submitted", earned: s.checkIns.length >= 1 },
    { id: "routine", title: "Finding Your Routine", description: "Took part in three scheduled activities", earned: completed >= 3 },
    { id: "charge", title: "Taking Charge", description: "First measurement recorded", earned: s.checkIns.some((c) => c.weight !== undefined || !!c.bp) },
    { id: "support", title: "Asking for Support", description: "Used the help option", earned: acts.some((a) => a.state === "help") },
    { id: "week", title: "First Week", description: "Reached the seven-day milestone", earned: day >= 7 },
    { id: "journey", title: "Journey Milestone", description: "Reached the end of the initial follow-up period", earned: day >= 30 },
  ];
}

/**
 * Supportive message. When the latest check-in needs review, it never
 * celebrates — it points to the care team instead of reassuring.
 */
export function supportMessage(s: State, activities: { state: string }[]) {
  const latest = s.checkIns[s.checkIns.length - 1];
  if (latest && latest.status !== "green") return "Your care team is here to support you.";
  if (activities.some((a) => a.state === "help")) return "Thank you for asking. Your care team is here to support you.";
  const missed = activities.filter((a) => a.state === "missed").length;
  if (missed) return "It's okay to have difficult days. Every small step matters.";
  const { completed, total } = dailyProgress(activities);
  if (total && completed === total) return "You've completed today's activities. Thank you for taking part.";
  if (completed >= 2) return "You've completed several activities today.";
  if (latest) return "Thank you for checking in with your care team.";
  return "Every small step matters.";
}

/** Non-clinical personalisation suggestions. Never touch prescribed schedules or monitoring. */
export type SuggestionAction = "simple" | "largeText" | "voice" | "reminder" | "contact";
export interface Suggestion { id: SuggestionAction; text: string; cta: string }

export function adaptiveSuggestions(s: State, patientId = "erik"): Suggestion[] {
  const plan = s.plans[patientId]?.status === "approved" ? s.plans[patientId] : undefined;
  const acts = plan?.activities ?? [];
  const out: Suggestion[] = [];
  if (acts.some((a) => a.state === "help"))
    out.push({ id: "contact", text: "You asked for help. Your care team can talk it through with you.", cta: "Contact care team" });
  const confused = s.checkIns.some((c) => c.signals.some((x) => /confusion/i.test(x)));
  if (confused && !s.simple)
    out.push({ id: "simple", text: "Some instructions felt unclear. Would simpler wording help?", cta: "Use simple language" });
  const missedEvening = acts.some((a) => a.state === "missed" && /^(1[7-9]|2\d)/.test(a.time));
  if (missedEvening)
    out.push({ id: "reminder", text: "Evenings can be busy. A reminder at another time might suit you better.", cta: "Choose reminder time" });
  if (!s.largeText) out.push({ id: "largeText", text: "Larger text can make reading easier.", cta: "Turn on large text" });
  if (s.channel !== "voice") out.push({ id: "voice", text: "You can listen to instructions read aloud.", cta: "Use voice" });
  return out;
}

/** Engagement facts for clinicians. Participation only; never used for risk or priority. */
export function engagementSummary(s: State, patientId = "erik") {
  const plan = s.plans[patientId]?.status === "approved" ? s.plans[patientId] : undefined;
  const acts = plan?.activities ?? [];
  const ci = patientId === "erik" ? s.checkIns : [];
  return {
    checkIns: ci.length,
    connectedDays: connectedDays(ci).count,
    completed: acts.filter((a) => a.state === "completed").map((a) => a.title),
    missed: acts.filter((a) => a.state === "missed").map((a) => a.title),
    help: acts.filter((a) => a.state === "help").map((a) => a.title),
    barriers: [...new Set(ci.flatMap((c) => c.signals.filter((x) => /confusion/i.test(x))))],
    preferences: [
      `language ${s.lang}`,
      `channel ${s.channel}`,
      s.largeText ? "large text" : "",
      s.simple ? "simple language" : "",
      s.gamification === false ? "encouragement off" : "",
    ].filter(Boolean),
  };
}

/** Monday-first week of the patient's recovery days with check-in participation. */
export function weekCalendar(day: number, checkIns: { at: string }[], now = new Date()) {
  const has = new Set(checkIns.map((c) => c.at.slice(0, 10)));
  const start = Math.floor((day - 1) / 7) * 7 + 1;
  return Array.from({ length: 7 }, (_, i) => {
    const d = start + i;
    const date = new Date(now.getTime() - (day - d) * 86_400_000).toISOString().slice(0, 10);
    return { day: d, state: d > day ? "upcoming" : has.has(date) ? "checked" : d === day ? "today" : "open" };
  });
}
