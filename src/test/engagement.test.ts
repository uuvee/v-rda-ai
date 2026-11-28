import { describe, it, expect } from "vitest";
import { initialState, type State } from "@/lib/vaarda";
import { achievements, connectedDays, dailyProgress, milestoneStates, streakMessage, supportMessage } from "@/lib/engagement";

describe("engagement layer", () => {
  it("daily progress comes from recorded activity completion", () => {
    expect(dailyProgress([{ state: "completed" }, { state: "pending" }, { state: "missed" }, { state: "completed" }])).toEqual({ total: 4, completed: 2, remaining: 2, pct: 50 });
  });
  it("milestones mark day 7 as current on day 8", () => {
    const m = milestoneStates(8);
    expect(m.find((x) => x.day === 7)?.state).toBe("current");
    expect(m.find((x) => x.day === 3)?.state).toBe("completed");
    expect(m.find((x) => x.day === 14)?.state).toBe("upcoming");
  });
  it("missed days never reset the connected-days count", () => {
    const now = new Date("2026-11-20T12:00:00Z");
    const c = connectedDays([{ at: "2026-11-10T08:00:00Z" }, { at: "2026-11-11T08:00:00Z" }, { at: "2026-11-15T08:00:00Z" }], now);
    expect(c.count).toBe(3);
    expect(streakMessage(c)).toBe("Welcome back. Let's continue your journey.");
    expect(streakMessage({ count: 3, welcomeBack: false })).toBe("Three days of staying connected.");
  });
  it("missed activities get a compassionate message", () => {
    expect(supportMessage(initialState(), [{ state: "missed" }])).toMatch(/difficult days/);
  });
  it("never celebrates when the latest check-in needs review", () => {
    const s: State = { ...initialState(), checkIns: [{ id: "c", at: new Date().toISOString(), text: "breathless", signals: [], status: "red" }] };
    expect(supportMessage(s, [{ state: "completed" }, { state: "completed" }])).toBe("Your care team is here to support you.");
  });
  it("achievements reward participation, not measurement values", () => {
    const base = initialState();
    const s: State = { ...base, checkIns: [{ id: "c", at: new Date().toISOString(), text: "", signals: [], weight: 95, status: "red" }] };
    const got = achievements(s).filter((a) => a.earned).map((a) => a.id);
    expect(got).toContain("connected");
    expect(got).toContain("charge");
  });
});

import { adaptiveSuggestions, engagementSummary } from "@/lib/engagement";
import { buildBrief, parseDischarge, ERIK_NOTE } from "@/lib/vaarda";
describe("adaptive engagement and clinician visibility", () => {
  const withPlan = (): State => {
    const s = initialState();
    const plan = { ...parseDischarge(ERIK_NOTE), status: "approved" as const };
    plan.activities = plan.activities.map((a, i) => (i === 0 ? { ...a, state: "help" as const } : a));
    return { ...s, plans: { erik: plan } };
  };
  it("help requests suggest contacting the care team", () => {
    expect(adaptiveSuggestions(withPlan())[0]?.id).toBe("contact");
  });
  it("suggestions never alter the prescribed plan", () => {
    const s = withPlan();
    const before = JSON.stringify(s.plans);
    adaptiveSuggestions(s);
    expect(JSON.stringify(s.plans)).toBe(before);
  });
  it("brief includes engagement marked as not used for risk", () => {
    const s = withPlan();
    expect(engagementSummary(s).help).toHaveLength(1);
    expect(buildBrief(s, "erik")).toMatch(/not used for clinical risk/);
  });
});
