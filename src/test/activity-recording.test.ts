import { describe, expect, it, beforeEach } from "vitest";
import { actions, setState, parseMeasurement, extractSignals, DEMO_MESSAGE, buildBrief, fhirBundle, type State } from "@/lib/vaarda";

const snap = () => {
  let out!: State;
  setState((s) => ((out = s), s));
  return out;
};
const approvedPlan = () => {
  actions.generate();
  setState((s) => {
    const p = s.plans["erik"]!;
    return { ...s, plans: { ...s.plans, erik: { ...p, activities: p.activities.map(({ flag, ...a }) => a) } } };
  });
  actions.approve();
  return snap().plans["erik"]!;
};
const act = (title: RegExp) => snap().plans["erik"]!.activities.find((a) => title.test(a.title))!;

describe("one-step activity recording", () => {
  beforeEach(() => actions.reset());

  it("accepts decimal commas and points, rejects empty or non-numeric entries", () => {
    expect(parseMeasurement("82,4")).toBe(82.4);
    expect(parseMeasurement("82.4")).toBe(82.4);
    expect(parseMeasurement("")).toBeNull();
    expect(parseMeasurement("abc")).toBeNull();
  });

  it("saving a weight stores the value, completes the activity and updates the trend", () => {
    approvedPlan();
    const before = snap().patients.find((p) => p.id === "erik")!.weights.length;
    actions.recordWeight(act(/weight/).id, 82.9);
    const w = act(/weight/);
    expect(w.state).toBe("completed");
    expect(w.record?.value).toBe("82.9 kg");
    expect(snap().patients.find((p) => p.id === "erik")!.weights).toHaveLength(before + 1);
    expect(buildBrief(snap(), "erik")).toContain("82.9 kg");
    expect(JSON.stringify(fhirBundle(snap()))).toContain(`Task/${w.id}`);
  });

  it("a correction replaces the measurement and keeps a record of the earlier value", () => {
    approvedPlan();
    const id = act(/weight/).id;
    actions.recordWeight(id, 92.9);
    actions.recordWeight(id, 82.9);
    const p = snap().patients.find((x) => x.id === "erik")!;
    expect(p.weights.at(-1)).toBe(82.9);
    expect(p.weights).not.toContain(92.9);
    expect(act(/weight/).record?.corrections[0]?.value).toBe("92.9 kg");
  });

  it("an implausible weight is not saved and the activity stays open", () => {
    approvedPlan();
    expect(actions.recordWeight(act(/weight/).id, 8)).toBeNull();
    expect(act(/weight/).state).toBe("pending");
  });

  it("a recorded weight is evaluated against the approved 2 kg over 3 days rule", () => {
    approvedPlan();
    const r = actions.recordWeight(act(/weight/).id, 83.3);
    expect(r?.hits.map((h) => h.id)).toContain("r-weight");
    expect(snap().alerts.some((a) => a.patientId === "erik" && a.level === "amber")).toBe(true);
  });

  it("being unable to measure is recorded as missing information, not completed", () => {
    approvedPlan();
    actions.unableToMeasure(act(/weight/).id, "I don't have access to a scale");
    expect(act(/weight/).state).toBe("missed");
    expect(act(/weight/).record?.kind).toBe("unavailable");
  });

  it("medication is only marked taken when the patient reports taking it", () => {
    approvedPlan();
    actions.respond(act(/medication/).id, "missed", "Not taken");
    expect(act(/medication/).state).toBe("missed");
  });

  it("pitch statement extracts weight change and pillows without diagnosing", () => {
    const labels = extractSignals(DEMO_MESSAGE).map((s) => s.label).join(" ");
    expect(labels).toMatch(/weight increase/i);
    expect(labels).toMatch(/pillows/i);
    expect(labels).not.toMatch(/orthopn/i);
  });
});
