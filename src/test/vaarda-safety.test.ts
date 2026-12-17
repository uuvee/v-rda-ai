import { describe, expect, it, beforeEach } from "vitest";
import {
  parseDischarge,
  initialState,
  ERIK_NOTE,
  DEMO_MESSAGE,
  evaluate,
  extractSignals,
  buildBrief,
  fhirBundle,
  actions,
  setState,
  sameDataset,
} from "@/lib/vaarda";
import { SYNTHEA_PROFILES } from "@/lib/synthea-cohort";

describe("vårda AI safety and care rules", () => {
  beforeEach(() => actions.reset());
  it("uses exactly five synthetic patients with Mr. Lindqvist aged 74 on day 3", () => {
    const s = initialState();
    expect(s.patients).toHaveLength(5);
    expect(s.patients.find((p) => p.id === "erik")).toMatchObject({ name: "Nils Lindqvist", age: 74, day: 3 });
    expect(s.patients.find((p) => p.id === "merle")?.status).toBe("red");
    expect(s.patients.find((p) => p.id === "karine")?.status).toBe("grey");
  });
  it("takes the four other patients from Synthea, keeping their alerts", () => {
    const s = initialState();
    const others = s.patients.filter((p) => p.id !== "erik");
    expect(others.map((p) => p.source)).toEqual(["synthea", "synthea", "synthea", "synthea"]);
    others.forEach((p) =>
      expect(p.weights[0]).toBe(
        SYNTHEA_PROFILES[p.id as keyof typeof SYNTHEA_PROFILES].baselineWeight.value,
      ),
    );
    expect(s.alerts.map((a) => [a.patientId, a.level])).toEqual([
      ["merle", "red"],
      ["karine", "grey"],
      ["darius", "amber"],
    ]);
    expect(s.alerts.every((a) => s.patients.some((p) => p.id === a.patientId))).toBe(true);
  });
  it("recognises only saved sessions from the current dataset", () => {
    expect(sameDataset(initialState())).toBe(true);
    const old = { patients: ["erik", "ingrid", "ahmed", "maria", "lars"].map((id) => ({ id })) };
    expect(sameDataset(old as never)).toBe(false);
  });
  it("every generated plan starts as a draft", () => {
    expect(parseDischarge(ERIK_NOTE).status).toBe("draft");
  });
  it("blocks activation until all ambiguities have been reviewed", () => {
    actions.generate();
    actions.approve();
    let status = "";
    setState((s) => {
      status = s.plans["erik"]?.status ?? "";
      return s;
    });
    expect(status).toBe("draft");
  });
  it("does not invent schedules, doses or thresholds for an unfamiliar note", () => {
    const p = parseDischarge(
      "Patient is asked to weigh themselves each morning. Blood pressure frequency is unclear.",
    );
    expect(p.rules).toEqual([]);
    expect(p.activities.every((a) => a.flag === "confirm")).toBe(true);
    expect(p.activities.some((a) => a.source.includes("40 mg"))).toBe(false);
  });
  it("extracts the exact demonstration concern without diagnosing", () => {
    const signals = extractSignals(DEMO_MESSAGE);
    expect(signals.map((s) => s.key)).toContain("breathing_lying_down");
    expect(signals.map((s) => s.label).join(" ")).not.toMatch(
      /orthopnea|fluid overload|worsening heart failure/i,
    );
  });
  it("routes extra-pillows symptoms to the source-approved same-day review", () => {
    const p = parseDischarge(ERIK_NOTE);
    const r = evaluate(["breathing_lying_down"], [], p.rules);
    expect(r.status).toBe("amber");
    expect(r.hits[0]?.id).toBe("r-orth");
  });
  it("routes chest pain to urgent instructions containing Swedish emergency number 112", () => {
    const p = parseDischarge(ERIK_NOTE);
    const r = evaluate(["urgent", "breathing_lying_down"], [], p.rules);
    expect(r.status).toBe("red");
    expect(r.hits.find((x) => x.level === "red")?.instruction).toContain("112");
  });
  it("uses only the explicitly prescribed 2 kg over 3 days threshold", () => {
    const p = parseDischarge(ERIK_NOTE);
    expect(evaluate([], [82, 82.5, 83, 84], p.rules).status).toBe("amber");
    expect(evaluate([], [82, 82.5, 83, 83.9], p.rules).status).toBe("green");
    expect(evaluate([], [82, 85], []).status).toBe("green");
  });
  it("does not execute rules that have not been clinician-approved", () => {
    actions.generate();
    const r = actions.checkIn(DEMO_MESSAGE);
    expect(r.hits).toHaveLength(0);
    expect(r.status).toBe("grey");
  });
  it("does not treat an empty check-in as safety", () => {
    expect(actions.checkIn("").status).toBe("grey");
  });
  it("preserves exact original statements and dynamically records completion in the brief", () => {
    const s = initialState();
    const p = parseDischarge(ERIK_NOTE);
    p.status = "approved";
    p.approvedBy = "Dr Sara Holm";
    p.activities = p.activities.map(({ flag, ...a }) => ({ ...a, state: "completed" }));
    setState(() => ({ ...s, plans: { erik: p } }));
    actions.checkIn(DEMO_MESSAGE);
    let brief = "";
    setState((s) => {
      brief = buildBrief(s, "erik");
      expect(s.checkIns.at(-1)?.text).toBe(DEMO_MESSAGE);
      return s;
    });
    expect(brief).toContain(DEMO_MESSAGE);
    expect(brief).toContain(`${p.activities.length} of ${p.activities.length}`);
  });
  it("FHIR example uses real recorded patient measurements", () => {
    const s = initialState();
    const bundle = fhirBundle(s);
    expect(bundle.resourceType).toBe("Bundle");
    expect(JSON.stringify(bundle)).toContain("82.7");
  });
  it("reset removes reported symptoms, generated plans and saved briefs", () => {
    actions.generate();
    actions.checkIn(DEMO_MESSAGE);
    actions.genBrief();
    actions.reset();
    setState((s) => {
      expect(s.checkIns).toHaveLength(0);
      expect(s.plans).toEqual({});
      expect(s.brief).toBeUndefined();
      return s;
    });
  });
});
