import { useState, type ReactNode } from "react";
import {
  Play,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Sparkles,
  Check,
  FileText,
  Send,
  HeartPulse,
  MessageSquareText,
  ShieldAlert,
  ClipboardCheck,
  Code2,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { actions, useVaarda, PROGRAMME_DAYS, type State } from "@/lib/vaarda";
import { Planning, Interoperability, PatientProfile } from "./clinician";
import { StatusBadge, Wordmark, WeightChart } from "./common";
import { PatientPortal } from "./patient";
import { toast } from "sonner";

const steps = [
  "Generate Mr. Lindqvist's recovery plan",
  "Review and approve the draft",
  "Record today's weight",
  "Submit the demo symptom check-in",
  "Review the clinical escalation",
  "Generate a follow-up brief",
  "Explore the FHIR JSON export",
  "Every patient goes home guided.",
];
const phases = ["Discharge", "AI Plan", "Approval", "Recovery", "Check-in", "Clinical Insight"];

type Ev = { key: string; label: string; detail?: string; Icon: typeof Check; tone?: string };

/** Events derived only from what is recorded in the shared state. */
function events(s: State): Ev[] {
  const out: Ev[] = [];
  const plan = s.plans["erik"];
  if (plan) {
    out.push({
      key: "gen",
      label: "Draft plan generated",
      detail: `${plan.activities.length} activities · simulated AI`,
      Icon: Sparkles,
    });
  }
  if (plan?.status === "approved") {
    out.push({
      key: "appr",
      label: "Recovery plan approved",
      detail: `${plan.approvedBy ?? "Clinician"} · v${plan.version}`,
      Icon: ClipboardCheck,
      tone: "teal",
    });
    out.push({ key: "deliv", label: "Plan delivered to patient", Icon: Send });
    plan.activities
      .filter((a) => a.state === "completed")
      .forEach((a) =>
        out.push({
          key: `act-${a.id}`,
          label: a.record?.kind === "weight" ? "Weight recorded" : "Activity completed",
          detail: a.record?.kind === "weight" ? `${a.record.value} · ${a.title}` : a.title,
          Icon: Check,
        }),
      );
  }
  [...s.checkIns].reverse().forEach((c) => {
    out.push({
      key: `ci-${c.id}`,
      label: "Patient check-in received",
      detail: fmt(c.at),
      Icon: MessageSquareText,
    });
    if (c.signals.length)
      out.push({
        key: `sig-${c.id}`,
        label: "Symptom extracted",
        detail: c.signals.join(", "),
        Icon: Sparkles,
      });
  });
  s.alerts
    .filter((a) => a.patientId === "erik" && s.checkIns.length && a.quote)
    .forEach((a) =>
      out.push({
        key: `al-${a.id}`,
        label: "Clinical rule triggered",
        detail: a.rule,
        Icon: ShieldAlert,
        tone: a.level,
      }),
    );
  if (s.brief) out.push({ key: "brief", label: "Follow-up brief updated", Icon: FileText });
  s.sync.forEach((x, i) =>
    out.push({ key: `sync-${i}`, label: "FHIR export prepared", detail: x, Icon: Code2 }),
  );
  return out;
}

function fmt(at: string) {
  const d = new Date(at);
  return Number.isNaN(d.getTime())
    ? at
    : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function phaseOf(step: number, hasPlan: boolean) {
  if (step === 0) return hasPlan ? 1 : 0;
  return Math.min(5, step + 1);
}

export function DemoMode() {
  const s = useVaarda();
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const [profile, setProfile] = useState(false);
  const erik = s.patients.find((p) => p.id === "erik");
  const plan = s.plans["erik"];
  const phase = started ? phaseOf(step, !!plan) : -1;
  const evs = events(s);
  const start = () => {
    actions.reset();
    setStep(0);
    setStarted(true);
    toast.info("Synthetic demonstration reset. Start with Mr. Lindqvist's discharge note.");
  };
  const next = () => {
    if (step === 0 && !plan) {
      toast.info("Generate a draft first.");
      return;
    }
    if (step === 1 && plan?.status !== "approved") {
      toast.info("Review flagged items and approve the plan first.");
      return;
    }
    if (step === 2 && !plan?.activities.some((a) => a.state === "completed")) {
      toast.info("Complete one patient activity first.");
      return;
    }
    if (step === 3 && !s.checkIns.length) {
      toast.info("Submit the demo patient check-in first.");
      return;
    }
    if (step === 5 && !s.brief) {
      toast.info("Generate Mr. Lindqvist's follow-up brief first.");
      return;
    }
    setStep(Math.min(7, step + 1));
  };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  const lastCheckIn = s.checkIns[0];
  const erikAlerts = s.alerts.filter((a) => a.patientId === "erik" && !a.resolved);

  let focus: ReactNode;
  if (!started) {
    focus = (
      <div className="demo-intro">
        <Wordmark />
        <h2>A connected recovery journey, in 90 seconds.</h2>
        <p>
          Mr. Lindqvist's discharge note becomes a clinician-approved plan, his check-ins become clinical
          insight — and every step stays under human control.
        </p>
        <Button size="lg" onClick={start}>
          <Play /> Start Demo
        </Button>
      </div>
    );
  } else if (step === 7) {
    focus = (
      <div className="demo-intro">
        <Wordmark />
        <h2>Every patient goes home guided, every clinician stays one step ahead.</h2>
        <p>
          We turn clinical instructions into daily actions, patient responses into clinical
          insights, and fragmented follow-up into continuous care.
        </p>
        <Button onClick={start}>
          <RotateCcw /> Restart the journey
        </Button>
        <p className="text-xs text-muted-foreground">
          Synthetic-data hackathon prototype. No clinical effectiveness or regulatory conformity
          claims.
        </p>
      </div>
    );
  } else if (step < 2) {
    focus = <Planning />;
  } else if (step === 6) {
    focus = <Interoperability />;
  } else if (erik) {
    focus = (
      <div className="focus-stack">
        <div className="focus-head">
          <div className={`patient-avatar ${erik.status}`}>NL</div>
          <div className="min-w-0">
            <h2>{erik.name}</h2>
            <p>
              {erik.age} years · Day {erik.day} of {PROGRAMME_DAYS} · {erik.clinician} · Last check-in{" "}
              {erik.lastCheckIn}
            </p>
          </div>
          <StatusBadge status={erik.status} />
        </div>
        {step === 2 && plan && (
          <div className="focus-card">
            <h3>Recorded recovery activity</h3>
            <ul className="focus-list">
              {plan.activities
                .filter((a) => a.day === 1)
                .map((a) => (
                  <li key={a.id} className={a.state}>
                    {a.state === "completed" ? <Check /> : <Activity />}
                    <span>{a.title}</span>
                    <small>{a.record ? `${a.record.value} · ` : ""}{a.state}</small>
                  </li>
                ))}
            </ul>
            <p className="hint">
              Record a weight or complete an activity on Mr. Lindqvist's phone — it appears here instantly.
            </p>
          </div>
        )}
        {step >= 3 && step <= 5 && (
          <>
            {lastCheckIn ? (
              <div className="transform-row">
                <div className="focus-card">
                  <span className="micro-label">Original patient statement</span>
                  <blockquote>“{lastCheckIn.text || "Structured answers only"}”</blockquote>
                </div>
                <ChevronRight className="transform-arrow" />
                <div className="focus-card ai">
                  <span className="micro-label">
                    <Sparkles /> AI-extracted symptoms · simulated
                  </span>
                  <div className="chips">
                    {lastCheckIn.signals.length ? (
                      lastCheckIn.signals.map((x) => <span key={x}>{x}</span>)
                    ) : (
                      <span>No reportable symptoms extracted</span>
                    )}
                  </div>
                </div>
                <ChevronRight className="transform-arrow" />
                <div className="focus-card">
                  <span className="micro-label">Clinician-approved rule</span>
                  {erikAlerts[0] ? (
                    <>
                      <p className="text-sm">{erikAlerts[0].rule}</p>
                      <div className="mt-2">
                        <StatusBadge status={erikAlerts[0].level} />
                      </div>
                    </>
                  ) : (
                    <p className="text-sm">No escalation rule met.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="focus-card">
                <p className="hint">
                  Submit the demo check-in from Mr. Lindqvist's phone to see it flow into clinical review.
                </p>
              </div>
            )}
            <div className="focus-card">
              <h3>Weight trend</h3>
              <WeightChart patient={erik} />
            </div>
            {step === 5 && (
              <div className="focus-card ai">
                <span className="micro-label">
                  <Sparkles /> AI follow-up brief · requires clinician review
                </span>
                {s.brief ? (
                  <pre className="brief-text">{s.brief}</pre>
                ) : (
                  <p className="hint">No brief yet.</p>
                )}
                <div className="flex gap-2 mt-3">
                  <Button size="sm" onClick={() => actions.genBrief()}>
                    <Sparkles /> {s.brief ? "Regenerate brief" : "Generate follow-up brief"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setProfile(true)}>
                    <HeartPulse /> Open Mr. Lindqvist's follow-up brief
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="demo-mode">
      <div className="demo-bar">
        <div className="demo-title">
          <strong>vårda AI — A connected recovery journey</strong>
          <small>
            {started ? `Step ${step + 1} of 8 · ${steps[step]}` : "Synthetic data · simulated AI"}
          </small>
        </div>
        <ol className="stepper" aria-label="Demonstration progress">
          {phases.map((x, i) => (
            <li key={x} className={i < phase ? "done" : i === phase ? "current" : ""}>
              <span>{i < phase ? <Check /> : i + 1}</span>
              {x}
            </li>
          ))}
        </ol>
        <div className="demo-controls">
          {started ? (
            <>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Previous step"
                disabled={step === 0}
                onClick={() => setStep(Math.max(0, step - 1))}
              >
                <ChevronLeft />
              </Button>
              <Button size="sm" onClick={next} disabled={step === 7}>
                Next <ChevronRight />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Reset Demo" onClick={start}>
                <RotateCcw />
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={start}>
              <Play /> Start Demo
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            aria-label="Fullscreen presentation"
            onClick={fullscreen}
          >
            <Maximize2 />
          </Button>
        </div>
      </div>
      <div className="demo-stage">
        <div className="demo-phone-col">
          <div className="phone">
            <div className="phone-notch" />
            <div className="phone-screen">
              <PatientPortal live />
            </div>
          </div>
        </div>
        <aside className="demo-feed" aria-label="Connected care activity" aria-live="polite">
          <span className="micro-label">Connected care</span>
          {evs.length ? (
            <ol>
              {evs.map((e) => (
                <li key={e.key} className={`feed-item ${e.tone ?? ""}`}>
                  <span className="feed-icon">
                    <e.Icon />
                  </span>
                  <div className="min-w-0">
                    <strong>{e.label}</strong>
                    {e.detail && <small>{e.detail}</small>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="hint">Events appear here as the journey happens.</p>
          )}
        </aside>
        <section className="demo-focus" aria-label="Clinician workspace">
          {focus}
        </section>
      </div>
      {profile && erik && <PatientProfile patient={erik} onClose={() => setProfile(false)} />}
    </div>
  );
}
