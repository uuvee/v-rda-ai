import { useSyncExternalStore } from "react";

import { engagementSummary } from "./engagement";

import { SYNTHEA_PROFILES, efCategory } from "./synthea-cohort";

export type Status = "green" | "amber" | "red" | "grey";
export type ActivityState = "pending" | "completed" | "partial" | "missed" | "help";
/** Length of the personalised recovery programme shown to patients and clinicians. */
export const PROGRAMME_DAYS = 14;
/** A value the patient reported for an activity, kept with its correction history. */
export interface ActivityRecord {
  kind: "weight" | "bp" | "response" | "unavailable";
  value: string;
  at: string;
  corrections: { value: string; at: string }[];
}
export type Lang = "en" | "sv" | "ar" | "ur";

export interface Activity {
  id: string;
  title: string;
  category: string;
  day: number;
  time: string;
  frequency: string;
  explanation: string;
  source: string;
  monitoring: string;
  escalation: string;
  flag?: "missing" | "ambiguous" | "confirm";
  state: ActivityState;
  record?: ActivityRecord;
}
export interface Rule {
  id: string;
  signal: string;
  level: Exclude<Status, "green" | "grey">;
  criterion: string;
  instruction: string;
}
export interface CheckIn {
  id: string;
  at: string;
  text: string;
  signals: string[];
  weight?: number;
  bp?: string;
  structured?: Record<string, string>;
  status: Status;
}
export interface Alert {
  id: string;
  patientId: string;
  level: "amber" | "red" | "grey";
  at: string;
  trigger: string;
  quote: string;
  rule: string;
  acknowledged: boolean;
  resolved: boolean;
  action: string;
}
export interface Appointment {
  id: string;
  patientId: string;
  type: string;
  when: string;
  status: "required" | "booked" | "completed";
}
export interface Patient {
  id: string;
  name: string;
  age: number;
  day: number;
  discharged: string;
  lang: Lang;
  clinician: string;
  status: Status;
  lastCheckIn: string;
  weights: number[];
  completion: number;
  history: string;
  /** "synthea" = identity, diagnoses and medicines generated with Synthea (see synthea-cohort.ts). */
  source?: "synthea";
}
export interface Plan {
  patientId: string;
  version: number;
  status: "draft" | "approved";
  approvedBy?: string;
  approvedAt?: string;
  activities: Activity[];
  rules: Rule[];
  changes: string[];
}
export interface State {
  patients: Patient[];
  plans: Record<string, Plan>;
  checkIns: CheckIn[];
  alerts: Alert[];
  appointments: Appointment[];
  note: string;
  brief?: string;
  briefApproved: boolean;
  sync: string[];
  lang: Lang;
  largeText: boolean;
  contrast: boolean;
  simple: boolean;
  channel: "app" | "sms" | "voice";
  /** Optional encouragement features; undefined means on. */
  gamification?: boolean;
}

export const ERIK_NOTE = `SYNTHETIC AND ILLUSTRATIVE NOTE — NOT REAL PATIENT DATA.
Nils Lindqvist, 74, discharged after admission for heart failure decompensation. He was reviewed by Dr Sara Holm on the ward. Speaks Swedish and English; prefers SMS and voice reminders.
Continue furosemide 40 mg each morning at 08:00 and bisoprolol 2.5 mg each morning. He should weigh himself every morning after voiding and before breakfast. Please check blood pressure daily at 10:00 using the home monitor.
He may walk at a comfortable pace for 10 minutes daily around midday and should stop if unusually breathless. Blood tests for kidney function and potassium are needed on day 4; booking not yet confirmed. HF nurse telephone follow-up on day 3. Cardiology clinic follow-up in about two weeks, at the end of the 14-day plan.
Escalation agreed by Dr Holm: weight gain of 2 kg over 3 days requires nurse review the same day. New breathlessness when lying flat or needing extra pillows requires nurse review the same day. Breathlessness at rest, chest pain or fainting: call 112 immediately.
Care team: HF nurse line 08:00-16:00. Outside these hours contact 1177 or 112 if urgent. Pharmacy to confirm whether evening dose of spironolactone continues.`;

export const DEMO_MESSAGE =
  "Weight up 1.5 kg since Tuesday, slept propped up on three pillows.";

/**
 * Builds a patient from a Synthea profile. Identity, age, diagnoses, medicines and the baseline
 * weight come from Synthea; the day in the programme, home readings (baseline + offsets),
 * status and completion are the scripted demo scenario.
 */
function syntheaPatient(
  id: keyof typeof SYNTHEA_PROFILES,
  name: string,
  age: number,
  day: number,
  discharged: string,
  clinician: string,
  status: Status,
  lastCheckIn: string,
  homeWeightOffsets: number[],
  completion: number,
): Patient {
  const profile = SYNTHEA_PROFILES[id];
  const base = profile.baselineWeight.value;
  const ef = profile.ejectionFraction?.value;
  const heart =
    ef === undefined
      ? `new heart failure diagnosis, EF not yet measured`
      : `${efCategory(ef)} (EF ${ef}%)`;
  return {
    id,
    name,
    age,
    day,
    discharged,
    lang: "en",
    clinician,
    status,
    lastCheckIn,
    weights: homeWeightOffsets.map((d) => Math.round((base + d) * 10) / 10),
    completion,
    history: `Synthea: ${heart}, ${profile.conditions.length - 1} other active conditions, ${profile.medications.length} medicines.`,
    source: "synthea",
  };
}

/** Patient ids in the current demo dataset (used to validate saved sessions). */
export const PATIENT_IDS = ["erik", "lani", "merle", "karine", "darius"] as const;

/** True when a saved state holds exactly the current demo patients. */
export function sameDataset(v: Partial<State> | null | undefined): boolean {
  return (
    Array.isArray(v?.patients) &&
    v.patients.length === PATIENT_IDS.length &&
    v.patients.every((p) => (PATIENT_IDS as readonly string[]).includes(p?.id))
  );
}

const seedPatients: Patient[] = [
  {
    id: "erik",
    name: "Nils Lindqvist",
    age: 74,
    day: 3,
    discharged: "2026-11-25",
    lang: "sv",
    clinician: "Dr Sara Holm",
    status: "green",
    lastCheckIn: "Today 08:12",
    weights: [81.2, 81.9, 82.7],
    completion: 0,
    history: "Synthetic: HFrEF, hypertension, recent admission.",
  },
  syntheaPatient(
    "lani",
    "Lani Durgan",
    84,
    8,
    "2026-11-20",
    "Nurse Karin Ek",
    "green",
    "Today 07:45",
    [0, -0.1, -0.2, -0.1],
    88,
  ),
  syntheaPatient(
    "merle",
    "Merle Kohler",
    77,
    6,
    "2026-11-22",
    "Dr Sara Holm",
    "red",
    "Today 06:30",
    [0, 0.8, 1.6, 2.2],
    64,
  ),
  syntheaPatient(
    "karine",
    "Karine Wolff",
    84,
    12,
    "2026-11-16",
    "Nurse Karin Ek",
    "grey",
    "2 days ago",
    [0, -0.1, 0.1],
    41,
  ),
  syntheaPatient(
    "darius",
    "Darius Krajcik",
    84,
    2,
    "2026-11-26",
    "Dr Omar Said",
    "amber",
    "Yesterday 18:20",
    [0, 0.9],
    55,
  ),
];

export function initialState(): State {
  return {
    patients: seedPatients,
    plans: {},
    checkIns: [],
    appointments: [
      {
        id: "a1",
        patientId: "erik",
        type: "Laboratory: kidney function and potassium",
        when: "Day 4 — proposed, not yet booked",
        status: "required",
      },
      {
        id: "a2",
        patientId: "erik",
        type: "HF nurse telephone call",
        when: "Day 3",
        status: "completed",
      },
      {
        id: "a3",
        patientId: "erik",
        type: "Cardiology clinic follow-up",
        when: "Day 14 — date to confirm",
        status: "required",
      },
    ],
    alerts: [
      {
        id: "s1",
        patientId: "merle",
        level: "red",
        at: "06:30",
        trigger: "Reported breathlessness at rest",
        quote: "I'm short of breath just sitting in my chair. (synthetic)",
        rule: "Breathlessness at rest: call 112",
        acknowledged: false,
        resolved: false,
        action: "",
      },
      {
        id: "s2",
        patientId: "karine",
        level: "grey",
        at: "Yesterday",
        trigger: "Two missed check-ins",
        quote: "No response",
        rule: "Missing information is not evidence of safety",
        acknowledged: false,
        resolved: false,
        action: "",
      },
      {
        id: "s3",
        patientId: "darius",
        level: "amber",
        at: "Yesterday",
        trigger: "Reported medication confusion",
        quote: "I'm unsure which pill is morning.",
        rule: "Medication confusion: clinician review",
        acknowledged: false,
        resolved: false,
        action: "",
      },
    ],
    note: ERIK_NOTE,
    briefApproved: false,
    sync: [],
    lang: "en",
    largeText: false,
    contrast: false,
    simple: false,
    channel: "app",
  };
}

/** Simulated AI parser: extracts only instructions present in the source; never invents thresholds. */
export function parseDischarge(note: string, patientId = "erik"): Plan {
  const n = note.toLowerCase();
  const acts: Activity[] = [];
  const rules: Rule[] = [];
  const add = (a: Omit<Activity, "id" | "state">) =>
    acts.push({ ...a, id: `act-${acts.length + 1}`, state: "pending" });
  const sent = (k: string) =>
    note.split(/(?<=[.!?])\s+/).find((s) => s.toLowerCase().includes(k)) ?? "";
  if (n.includes("weigh"))
    add({
      title: "Record your morning weight",
      category: "Monitoring",
      day: 1,
      time: "Morning",
      frequency: "Daily",
      explanation: "Weigh yourself after the toilet and before breakfast, the same way each day.",
      source: sent("weigh"),
      monitoring: "Weight (kg)",
      escalation: n.includes("2 kg")
        ? "Weight gain of 2 kg over 3 days — nurse review same day"
        : "Not specified",
    });
  if (n.includes("furosemide") || n.includes("bisoprolol"))
    add({
      title: "Take your prescribed morning medication",
      category: "Medication",
      day: 1,
      time: "08:00",
      frequency: "Daily",
      explanation:
        "Take the morning medicines exactly as written on your discharge list. This is self-reported.",
      source: sent("furosemide") || sent("bisoprolol"),
      monitoring: "Patient-reported",
      escalation: "Missed medication: clinician review",
    });
  if (n.includes("blood pressure"))
    add({
      title: "Record your blood pressure",
      category: "Monitoring",
      day: 1,
      time: "10:00",
      frequency: "Daily",
      explanation: "Check blood pressure daily at 10:00 using the home monitor.",
      source: sent("blood pressure"),
      monitoring: "Blood pressure",
      escalation: "No threshold in source",
      flag: "missing",
    });
  if (n.includes("walk"))
    add({
      title: "Approved walk",
      category: "Activity",
      day: 1,
      time: "12:00",
      frequency: "Daily",
      explanation: "Walk at a comfortable pace for 10 minutes. Stop if unusually breathless.",
      source: sent("walk"),
      monitoring: "Completion",
      escalation: "Stop if unusually breathless",
      flag: "ambiguous",
    });
  if (n.includes("blood test"))
    add({
      title: "Blood test: kidney function and potassium",
      category: "Laboratory",
      day: 4,
      time: "To book",
      frequency: "Once on day 4",
      explanation: "A blood test for kidney function and potassium on day 4. Your care team confirms the booking.",
      source: sent("blood test"),
      monitoring: "Appointment",
      escalation: "Missed laboratory appointment: review",
      flag: "confirm",
    });
  if (n.includes("nurse telephone"))
    add({
      title: "HF nurse telephone call",
      category: "Follow-up",
      day: 3,
      time: "Scheduled",
      frequency: "Once",
      explanation: "A nurse will phone you to check how you are recovering.",
      source: sent("nurse telephone"),
      monitoring: "Call completion",
      escalation: "Not specified",
    });
  if (n.includes("escalation") || n.includes("symptom"))
    add({
      title: "Daily symptom check-in",
      category: "Check-in",
      day: 1,
      time: "18:00",
      frequency: "Daily",
      explanation: "Tell your care team how breathing, swelling, energy and dizziness feel today.",
      source: sent("escalation"),
      monitoring: "Symptoms",
      escalation: "Approved rules below",
      flag: "confirm",
    });
  if (n.includes("spironolactone"))
    add({
      title: "Confirm spironolactone instruction",
      category: "Medication",
      day: 1,
      time: "Unclear",
      frequency: "Unclear",
      explanation: "Clinician confirmation required before showing to patient.",
      source: sent("spironolactone"),
      monitoring: "—",
      escalation: "—",
      flag: "confirm",
    });
  if (n.includes("2 kg"))
    rules.push({
      id: "r-weight",
      signal: "weight_gain",
      level: "amber",
      criterion: "Weight gain of 2 kg over 3 days",
      instruction: "Please contact the HF nurse line today. If you feel very unwell, call 112.",
    });
  if (n.includes("lying flat") || n.includes("extra pillows"))
    rules.push({
      id: "r-orth",
      signal: "breathing_lying_down",
      level: "amber",
      criterion: "New breathlessness when lying flat or needing extra pillows",
      instruction:
        "Please contact the HF nurse line today (08:00–16:00). Outside these hours call 1177. If breathless at rest, chest pain or fainting, call 112 now.",
    });
  if (n.includes("112"))
    rules.push({
      id: "r-urgent",
      signal: "urgent",
      level: "red",
      criterion: "Breathlessness at rest, chest pain or fainting",
      instruction: "Call 112 now. Do not wait for a message from your care team.",
    });
  if (note !== ERIK_NOTE) {
    for (const a of acts) {
      a.explanation = a.source;
      a.time = "Clinician to confirm";
      a.frequency = "Clinician to confirm";
      a.flag = "confirm";
    }
    rules.splice(0, rules.length);
  }
  return { patientId, version: 1, status: "draft", activities: acts, rules, changes: [] };
}

const SIGNALS: { key: string; label: string; re: RegExp }[] = [
  {
    key: "urgent",
    label: "Reported breathlessness at rest, chest pain or fainting",
    re: /chest pain|faint|svimm|bröstsmärta|breathless at rest|can't breathe/i,
  },
  {
    key: "breathing_lying_down",
    label: "Reported sleeping propped up / extra pillows",
    re: /pillow|propped|lying (flat|down)|kudd|ligger ner/i,
  },
  {
    key: "weight_reported",
    label: "Reported weight increase (patient-stated, not a measurement)",
    re: /weight up|gained|put on weight|vikt(en)? (har )?ökat|gått upp/i,
  },
  { key: "swelling", label: "Reported ankle swelling", re: /swell|ankle|svull/i },
  { key: "dizziness", label: "Reported dizziness", re: /dizz|yr/i },
  {
    key: "medication_confusion",
    label: "Reported medication confusion",
    re: /confus|unsure|which pill|förvirr/i,
  },
];
/** Simulated AI extraction — symptoms only, never diagnoses. */
export function extractSignals(text: string) {
  return SIGNALS.filter((s) => s.re.test(text)).map(({ key, label }) => ({ key, label }));
}

/** Deterministic rules engine: only clinician-approved rules can trigger. */
export function evaluate(
  signals: string[],
  weights: number[],
  rules: Rule[],
): { status: Status; hits: Rule[] } {
  const hits: Rule[] = rules.filter((r) => signals.includes(r.signal));
  const recent = weights.slice(-4);
  const weightRule = rules.find((r) => r.signal === "weight_gain");
  if (
    weightRule &&
    recent.length >= 2 &&
    (recent.at(-1) ?? 0) - Math.min(...recent.slice(0, -1)) >= 2
  )
    hits.push(weightRule);
  const status: Status = hits.some((h) => h.level === "red")
    ? "red"
    : hits.length
      ? "amber"
      : "green";
  return { status, hits };
}

export function buildBrief(s: State, id: string): string {
  const p = s.patients.find((x) => x.id === id);
  if (!p) return "";
  const plan = s.plans[id];
  const acts = plan?.activities ?? [];
  const done = acts.filter((a) => a.state === "completed").map((a) => a.title);
  const missed = acts
    .filter((a) => a.state === "missed" || a.state === "help" || a.state === "partial")
    .map((a) => `${a.title} (${a.state}${a.record?.kind === "unavailable" ? `: ${a.record.value}` : ""})`);
  const measured = acts
    .filter((a) => a.record && (a.record.kind === "weight" || a.record.kind === "bp"))
    .map(
      (a) =>
        `${a.title}: ${a.record!.value} at ${fmtTime(a.record!.at)}${a.record!.corrections.length ? ` (corrected ${a.record!.corrections.length}×, earlier ${a.record!.corrections.map((c) => c.value).join(", ")})` : ""}`,
    );
  const med = acts.find((a) => a.category === "Medication" && !a.flag);
  const ci = id === "erik" ? s.checkIns : [];
  const last = ci.at(-1);
  const alerts = s.alerts.filter((a) => a.patientId === id && !a.resolved);
  return [
    `SIMULATED 30-SECOND PRE-CALL BRIEF — for clinician review. Synthetic data.`,
    `Patient: ${p.name}, ${p.age}`,
    `Recovery day: ${p.day} of ${PROGRAMME_DAYS}`,
    `Recovery progress: ${done.length} of ${acts.length} plan activities recorded completed today.`,
    `Completed: ${done.join(", ") || "none recorded"}`,
    `Missed / help requested: ${missed.join(", ") || "none recorded"}`,
    `Medication (patient-reported, not verified): ${med ? med.state : "no approved medication activity"}`,
    `Weights (patient-reported): ${p.weights.join(" → ")} kg — trend not interpreted.`,
    `Today's recorded measurements (patient-reported): ${measured.join("; ") || "none recorded"}`,
    `Blood pressure (patient-reported): ${
      [
        ...ci.map((c) => c.bp),
        ...acts.filter((a) => a.record?.kind === "bp").map((a) => a.record!.value),
      ]
        .filter(Boolean)
        .join(", ") || "not recorded"
    }`,
    `Reported concerns: ${last?.signals.join("; ") || "none in recorded check-ins"}`,
    last
      ? `Original patient statement: "${last.text}"`
      : `Original patient statement: none recorded`,
    `Review status: ${alerts.map((a) => `${a.level.toUpperCase()} — ${a.rule}`).join("; ") || "No approved rule triggered by available information"}`,
    `Missing / uncertain: ${
      acts
        .filter((a) => a.flag)
        .map((a) => a.title)
        .join(", ") || "none flagged"
    }`,
    ...(id === "erik"
      ? (() => {
          const e = engagementSummary(s, id);
          return [
            `Engagement (participation only — not used for clinical risk or priority): ${e.checkIns} check-ins on ${e.connectedDays} day(s); ${e.completed.length} activities completed, ${e.missed.length} missed, ${e.help.length} help requests.`,
            `Reported barriers: ${e.barriers.join("; ") || "none reported"}. Communication preferences: ${e.preferences.join(", ")}.`,
          ];
        })()
      : []),
    `Suggested clinician questions:`,
    `- When did you first need extra pillows to sleep?`,
    `- How was your weight measured since Tuesday (same scale, same time)?`,
    `- Has this changed since your hospital discharge?`,
    `- Have you had any difficulty following your prescribed medication schedule?`,
    `- Were there any barriers to completing your daily monitoring?`,
    `Sources: care plan v${plan?.version ?? 0}, ${s.checkIns.length} check-ins, ${alerts.length} open alerts.`,
  ].join("\n");
}

export function fhirBundle(s: State, id = "erik") {
  const p = s.patients.find((x) => x.id === id);
  if (!p) return { resourceType: "Bundle", type: "collection", entry: [] };
  const plan = s.plans[id];
  const weightAct = plan?.activities.find((a) => a.record?.kind === "weight");
  const entry = (resource: object) => ({ resource });
  return {
    resourceType: "Bundle",
    type: "collection",
    meta: { tag: [{ display: "Synthetic — simulated, not formally validated" }] },
    entry: [
      entry({
        resourceType: "Patient",
        id,
        name: [{ text: p.name }],
        communication: [{ language: { text: p.lang } }],
      }),
      ...(plan
        ? [
            entry({
              resourceType: "CarePlan",
              id: `cp-${id}`,
              status: plan.status === "approved" ? "active" : "draft",
              intent: "plan",
              subject: { reference: `Patient/${id}` },
            }),
            ...plan.activities.map((a) =>
              entry({
                resourceType: "Task",
                id: a.id,
                status: a.state === "completed" ? "completed" : "requested",
                description: a.title,
                basedOn: [{ reference: `CarePlan/cp-${id}` }],
              }),
            ),
            entry({
              resourceType: "Provenance",
              target: [{ reference: `CarePlan/cp-${id}` }],
              recorded: plan.approvedAt ?? null,
              agent: [{ who: { display: plan.approvedBy ?? "pending" } }],
            }),
          ]
        : []),
      entry({
        resourceType: "MedicationRequest",
        status: "active",
        intent: "order",
        subject: { reference: `Patient/${id}` },
        note: [{ text: "Per discharge note — synthetic" }],
      }),
      ...p.weights.map((w, i) =>
        entry({
          resourceType: "Observation",
          id: `wt-${i}`,
          status: "preliminary",
          code: { text: "Body weight (patient-reported)" },
          valueQuantity: { value: w, unit: "kg" },
          ...(i === p.weights.length - 1 && weightAct?.record?.kind === "weight"
            ? {
                effectiveDateTime: weightAct.record.at,
                basedOn: [{ reference: `Task/${weightAct.id}` }],
              }
            : {}),
        }),
      ),
      ...s.checkIns.map((c) =>
        entry({
          resourceType: "QuestionnaireResponse",
          id: c.id,
          status: "completed",
          authored: c.at,
          item: [{ text: "Free text", answer: [{ valueString: c.text }] }],
        }),
      ),
      ...s.appointments
        .filter((a) => a.patientId === id)
        .map((a) =>
          entry({
            resourceType: "Appointment",
            id: a.id,
            status:
              a.status === "completed"
                ? "fulfilled"
                : a.status === "booked"
                  ? "booked"
                  : "proposed",
            description: a.type,
          }),
        ),
      ...(s.brief
        ? [
            entry({
              resourceType: "Communication",
              status: "completed",
              payload: [{ contentString: s.brief }],
            }),
          ]
        : []),
    ],
  };
}

// ---------- shared store ----------
/** Bumped when the demo dataset changes, so every visitor starts fresh once with the new data. */
export const STATE_KEY = "vaarda-ai-state-v2";
const KEY = STATE_KEY;
let state: State = initialState();
const listeners = new Set<() => void>();
let loaded = false;
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    localStorage.removeItem("vaarda-ai-state-v1"); // previous dataset: start fresh once
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (sameDataset(saved)) state = { ...initialState(), ...saved };
    }
  } catch {
    /* ignore */
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) {
      state = JSON.parse(e.newValue);
      listeners.forEach((l) => l());
    }
  });
}
export function setState(fn: (s: State) => State) {
  state = fn(state);
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}
const serverSnap = initialState();
export function useVaarda(): State {
  return useSyncExternalStore(
    (l) => {
      load();
      listeners.add(l);
      l();
      return () => listeners.delete(l);
    },
    () => state,
    () => serverSnap,
  );
}
function fmtTime(at: string) {
  const d = new Date(at);
  return Number.isNaN(d.getTime())
    ? at
    : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** Parses a patient-entered number, accepting decimal commas and points. */
export function parseMeasurement(raw: string): number | null {
  const v = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}
/** Plausible adult body-weight entry range; outside it the entry is rejected as a likely typo, never replaced. */
export const WEIGHT_RANGE = [25, 300] as const;

function withActivity(s: State, id: string, fn: (a: Activity) => Activity): State {
  const p = s.plans["erik"];
  if (!p || p.status !== "approved") return s;
  const acts = p.activities.map((a) => (a.id === id ? fn(a) : a));
  const pct = Math.round((acts.filter((a) => a.state === "completed").length / acts.length) * 100);
  return {
    ...s,
    plans: { ...s.plans, erik: { ...p, activities: acts } },
    patients: s.patients.map((x) => (x.id === "erik" ? { ...x, completion: pct } : x)),
  };
}
function nextRecord(prev: ActivityRecord | undefined, kind: ActivityRecord["kind"], value: string): ActivityRecord {
  const at = new Date().toISOString();
  const corrections = prev ? [...prev.corrections, { value: prev.value, at: prev.at }] : [];
  return { kind, value, at, corrections };
}

const now = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const actions = {
  reset: () => setState(() => initialState()),
  setNote: (note: string) => setState((s) => ({ ...s, note })),
  generate: () =>
    setState((s) => ({
      ...s,
      plans: {
        ...s.plans,
        erik: {
          ...parseDischarge(s.note),
          version: (s.plans["erik"]?.version ?? 0) + (s.plans["erik"] ? 1 : 0) || 1,
        },
      },
    })),
  editActivity: (id: string, explanation: string) =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p || p.status === "approved") return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          erik: {
            ...p,
            activities: p.activities.map((a) => (a.id === id ? { ...a, explanation } : a)),
            changes: [...p.changes, `Edited ${id}`],
          },
        },
      };
    }),
  resolveFlag: (id: string) =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p || p.status === "approved") return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          erik: {
            ...p,
            activities: p.activities.map((a) =>
              a.id === id ? (({ flag, ...rest }) => rest)(a) : a,
            ),
            changes: [...p.changes, `Confirmed ${id}`],
          },
        },
      };
    }),
  approve: (by = "Dr Sara Holm") =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p || p.activities.some((a) => a.flag)) return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          erik: { ...p, status: "approved", approvedBy: by, approvedAt: new Date().toISOString() },
        },
      };
    }),
  removeActivity: (id: string) =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p) return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          erik: {
            ...p,
            activities: p.activities.filter((a) => a.id !== id),
            changes: [...p.changes, `Excluded ${id}`],
          },
        },
      };
    }),
  editSchedule: (id: string, time: string) =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p || p.status === "approved") return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          erik: {
            ...p,
            activities: p.activities.map((a) => (a.id === id ? { ...a, time } : a)),
            changes: [...p.changes, `Schedule edited: ${id}`],
          },
        },
      };
    }),
  editRule: (id: string, instruction: string) =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p || p.status === "approved") return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          erik: {
            ...p,
            rules: p.rules.map((r) => (r.id === id ? { ...r, instruction } : r)),
            changes: [...p.changes, `Reviewed rule ${id}`],
          },
        },
      };
    }),
  setActivity: (id: string, st: ActivityState) =>
    setState((s) => {
      const p = s.plans["erik"];
      if (!p || p.status !== "approved") return s;
      const acts = p.activities.map((a) => (a.id === id ? { ...a, state: st } : a));
      const pct = Math.round(
        (acts.filter((a) => a.state === "completed").length / acts.length) * 100,
      );
      return {
        ...s,
        plans: { ...s.plans, erik: { ...p, activities: acts } },
        patients: s.patients.map((x) => (x.id === "erik" ? { ...x, completion: pct } : x)),
      };
    }),
  /** Records a measured weight for the scheduled activity, completes it and evaluates approved rules. */
  recordWeight: (activityId: string, kg: number) => {
    let result: ReturnType<typeof evaluate> | null = null;
    setState((s) => {
      const plan = s.plans["erik"];
      const act = plan?.activities.find((a) => a.id === activityId);
      const p = s.patients.find((x) => x.id === "erik");
      if (!plan || plan.status !== "approved" || !act || !p) return s;
      if (kg < WEIGHT_RANGE[0] || kg > WEIGHT_RANGE[1]) return s;
      const correcting = act.record?.kind === "weight";
      const weights = correcting ? [...p.weights.slice(0, -1), kg] : [...p.weights, kg];
      result = evaluate([], weights, plan.rules);
      const rec = nextRecord(act.record, "weight", `${kg} kg`);
      let next = withActivity(s, activityId, (a) => ({ ...a, state: "completed", record: rec }));
      const alerts: Alert[] = result.hits.map((h) => ({
        id: `al-${Date.now()}-${h.id}`,
        patientId: "erik",
        level: h.level,
        at: now(),
        trigger: `Recorded weight ${kg} kg`,
        quote: `Recorded weight ${kg} kg`,
        rule: `${h.criterion} (approved by ${plan.approvedBy})`,
        acknowledged: false,
        resolved: false,
        action: "",
      }));
      const rank = { green: 0, grey: 1, amber: 2, red: 3 } as const;
      const status = result.status;
      next = {
        ...next,
        alerts: [...alerts, ...next.alerts.filter((a) => !(correcting && a.patientId === "erik" && a.trigger.startsWith("Recorded weight") && !a.acknowledged))],
        patients: next.patients.map((x) =>
          x.id === "erik"
            ? {
                ...x,
                weights,
                lastCheckIn: `Today ${now()}`,
                status: rank[status] > rank[x.status === "grey" ? "green" : x.status] ? status : x.status,
              }
            : x,
        ),
      };
      return next;
    });
    return result as ReturnType<typeof evaluate> | null;
  },
  /** Records systolic/diastolic (and optional pulse) together; no thresholds exist in this plan. */
  recordBloodPressure: (activityId: string, sys: number, dia: number, pulse?: number) =>
    setState((s) =>
      withActivity(s, activityId, (a) => ({
        ...a,
        state: "completed",
        record: nextRecord(a.record, "bp", `${sys}/${dia} mmHg${pulse ? ` · pulse ${pulse}` : ""}`),
      })),
    ),
  /** Records a single patient response; only an explicit "completed" marks the activity done. */
  respond: (activityId: string, st: ActivityState, label: string) =>
    setState((s) =>
      withActivity(s, activityId, (a) => ({ ...a, state: st, record: nextRecord(a.record, "response", label) })),
    ),
  /** Measurement not possible: recorded as missing information for the care team, never as completed. */
  unableToMeasure: (activityId: string, reason: string) =>
    setState((s) =>
      withActivity(s, activityId, (a) => ({
        ...a,
        state: reason === "I need assistance" ? "help" : "missed",
        record: nextRecord(a.record, "unavailable", reason),
      })),
    ),
  checkIn: (
    text: string,
    weight?: number,
    structured: Record<string, string> = {},
    bp?: string,
  ) => {
    let result: ReturnType<typeof evaluate> = { status: "green", hits: [] };
    setState((s) => {
      const p = s.patients.find((x) => x.id === "erik");
      if (!p) return s;
      const weights = weight ? [...p.weights, weight] : p.weights;
      const sig = extractSignals(
        [
          text,
          ...Object.entries(structured)
            .filter(([, v]) => v !== "none")
            .map(([k, v]) => `${k}: ${v}`),
        ].join("; "),
      );
      const rules = s.plans["erik"]?.status === "approved" ? s.plans["erik"].rules : [];
      result = evaluate(
        sig.map((x) => x.key),
        weights,
        rules,
      );
      if (!text.trim() && !weight) result.status = "grey";
      if (sig.length && !result.hits.length) result.status = "grey";
      const ci: CheckIn = {
        id: `ci-${Date.now()}`,
        at: new Date().toISOString(),
        text,
        signals: sig.map((x) => x.label),
        ...(weight ? { weight } : {}),
        ...(bp ? { bp } : {}),
        structured,
        status: result.status,
      };
      const alerts: Alert[] = result.hits.map((h) => ({
        id: `al-${Date.now()}-${h.id}`,
        patientId: "erik",
        level: h.level,
        at: now(),
        trigger: sig.map((x) => x.label).join("; ") || "Weight change",
        quote: text || "—",
        rule: `${h.criterion} (approved by ${s.plans["erik"]?.approvedBy})`,
        acknowledged: false,
        resolved: false,
        action: "",
      }));
      if (result.status === "grey" && sig.length)
        alerts.push({
          id: `al-${Date.now()}-uncertain`,
          patientId: "erik",
          level: "grey",
          at: now(),
          trigger: sig.map((x) => x.label).join("; "),
          quote: text,
          rule: "No matching approved criterion — uncertainty requires clinician review",
          acknowledged: false,
          resolved: false,
          action: "",
        });
      const rank = { green: 0, grey: 1, amber: 2, red: 3 } as const;
      return {
        ...s,
        checkIns: [...s.checkIns, ci],
        alerts: [...alerts, ...s.alerts],
        patients: s.patients.map((x) =>
          x.id === "erik"
            ? {
                ...x,
                weights,
                lastCheckIn: `Today ${now()}`,
                status:
                  rank[result.status] > rank[x.status === "grey" ? "green" : x.status]
                    ? result.status
                    : x.status,
              }
            : x,
        ),
      };
    });
    return result;
  },
  ackAlert: (id: string, action: string, resolve: boolean) =>
    setState((s) => ({
      ...s,
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, acknowledged: true, resolved: resolve, action } : a,
      ),
    })),
  genBrief: () => setState((s) => ({ ...s, brief: buildBrief(s, "erik"), briefApproved: false })),
  setBrief: (brief: string) => setState((s) => ({ ...s, brief })),
  approveBrief: () => setState((s) => ({ ...s, briefApproved: true })),
  book: (id: string, when: string) =>
    setState((s) => ({
      ...s,
      appointments: s.appointments.map((a) => (a.id === id ? { ...a, when, status: "booked" } : a)),
    })),
  sync: () =>
    setState((s) => ({
      ...s,
      sync: [`${now()} — simulated sync, ${fhirBundle(s).entry.length} resources`, ...s.sync],
    })),
  prefs: (p: Partial<Pick<State, "lang" | "largeText" | "contrast" | "simple" | "channel" | "gamification">>) =>
    setState((s) => ({ ...s, ...p })),
};

export const T: Record<"en" | "sv", Record<string, string>> = {
  en: {
    morning: "Good morning",
    step: "Let's take your recovery one step at a time.",
    day: "Day",
    of: "of",
    today: "Today",
    plan: "My Care Plan",
    checkin: "Check-in",
    messages: "Messages",
    progress: "My Progress",
    notYet:
      "Your care team is preparing your plan. You will see it here once a clinician approves it.",
    done: "Completed",
    missed: "Missed",
    partial: "Partly done",
    help: "I need help",
    pending: "Not yet",
    why: "Why",
    submit: "Send check-in",
    feel: "How have you been feeling since your last check-in?",
    emergency: "Emergency? Call 112",
    disclaimer: "vårda AI supports your recovery but is not an emergency monitoring service.",
    weight: "Weight (kg)",
  },
  sv: {
    morning: "God morgon",
    step: "Vi tar din återhämtning ett steg i taget.",
    day: "Dag",
    of: "av",
    today: "Idag",
    plan: "Min vårdplan",
    checkin: "Avstämning",
    messages: "Meddelanden",
    progress: "Mina framsteg",
    notYet: "Ditt vårdteam förbereder din plan. Den visas här när en kliniker har godkänt den.",
    done: "Klar",
    missed: "Missad",
    partial: "Delvis",
    help: "Jag behöver hjälp",
    pending: "Inte än",
    why: "Varför",
    submit: "Skicka avstämning",
    feel: "Hur har du mått sedan din senaste avstämning?",
    emergency: "Nödsituation? Ring 112",
    disclaimer: "vårda AI stöder din återhämtning men är inte en larmtjänst.",
    weight: "Vikt (kg)",
  },
};
export const t = (lang: Lang, k: string) => T[lang === "sv" ? "sv" : "en"][k] ?? k;
