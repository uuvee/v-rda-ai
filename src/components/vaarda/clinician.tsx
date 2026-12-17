import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Users,
  CircleAlert,
  TriangleAlert,
  Clock3,
  Search,
  SlidersHorizontal,
  ArrowRight,
  Plus,
  Sparkles,
  CalendarDays,
  ChevronRight,
  FileText,
  Check,
  ShieldCheck,
  Activity,
  HeartPulse,
  Download,
  Code2,
  RefreshCw,
  Phone,
  ClipboardList,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  actions,
  useVaarda,
  fhirBundle,
  type Patient,
  type State,
  type Status,
} from "@/lib/vaarda";
import { Panel, StatusBadge, Empty, Modal, WeightChart, exportJSON } from "./common";
import { SYNTHEA_PROFILES, SYNTHEA_SOURCE, efCategory } from "@/lib/synthea-cohort";
import { toast } from "sonner";
import { engagementSummary } from "@/lib/engagement";

export const sections = [
  { path: "/", label: "Overview", icon: HeartPulse },
  { path: "/patients", label: "Patients", icon: Users },
  { path: "/discharge-planning", label: "Discharge Planning", icon: FileText },
  { path: "/follow-up", label: "Follow-ups", icon: ClipboardList },
  { path: "/alerts", label: "Alerts", icon: CircleAlert },
  { path: "/care-plans", label: "Care Plans", icon: Activity },
  { path: "/appointments", label: "Appointments", icon: CalendarDays },
  { path: "/interoperability", label: "Interoperability", icon: Code2 },
  { path: "/impact", label: "Impact", icon: Sparkles },
  { path: "/governance", label: "Safety & Governance", icon: ShieldCheck },
] as const;
export type Section = (typeof sections)[number]["path"];

export function Clinician({ section = "/" }: { section?: Section }) {
  const s = useVaarda();
  const [profile, setProfile] = useState<Patient | null>(null);
  const title = sections.find((x) => x.path === section)?.label ?? "Overview";
  return (
    <main className="workspace">
      <div className="breadcrumb">
        Clinician Portal <ChevronRight /> <span>{title}</span>
      </div>
      <div className="page-heading">
        <div>
          <h1>{section === "/" ? "Clinical overview" : title}</h1>
          <p>
            {section === "/"
              ? "Your patients. Their recovery. Your next priorities."
              : descriptions[section]}
          </p>
        </div>
        <div className="heading-actions">
          <span className="subtle-date">
            <CalendarDays /> Saturday, 28 November 2026
          </span>
          {section === "/" && (
            <Button asChild>
              <Link to="/discharge-planning">
                <Plus /> New recovery plan
              </Link>
            </Button>
          )}
        </div>
      </div>
      {section === "/" && <Overview s={s} onPatient={setProfile} />}
      {section === "/patients" && <PatientTable s={s} onPatient={setProfile} />}
      {(section === "/discharge-planning" || section === "/care-plans") && <Planning />}
      {section === "/alerts" && <Alerts s={s} />}
      {section === "/follow-up" && (
        <>
          <PatientTable s={s} onPatient={setProfile} />
          <div className="notice mt-5">
            All patients remain eligible for scheduled follow-up, including patients without alerts.
          </div>
        </>
      )}
      {section === "/appointments" && <Appointments s={s} />}
      {section === "/interoperability" && <Interoperability />}
      {section === "/impact" && <Impact />}
      {section === "/governance" && <Governance />}
      <footer className="workspace-footer">
        <span>
          <ShieldCheck /> Synthetic-data prototype. Not for clinical use.
        </span>
        <span>vårda AI · Care doesn't end at discharge.</span>
        <span>
          <span className="text-primary">●</span> Human oversight, always
        </span>
      </footer>
      {profile && (
        <PatientProfile
          patient={s.patients.find((p) => p.id === profile.id) ?? profile}
          onClose={() => setProfile(null)}
        />
      )}
    </main>
  );
}
const descriptions: Record<Section, string> = {
  "/": "",
  "/patients": "Five synthetic patients, four generated with Synthea. One connected care journey.",
  "/discharge-planning": "From discharge instructions to a clinician-approved recovery journey.",
  "/follow-up": "Prepare a focused consultation with the full recovery picture.",
  "/alerts": "Patient-reported signals, routed by approved clinical rules.",
  "/care-plans": "Review, approve and trace every recovery instruction.",
  "/appointments": "Keep the next step in recovery connected.",
  "/interoperability": "Structured recovery information, ready for exploration.",
  "/impact": "Intended outcomes. A measurable path to validation.",
  "/governance": "Responsible AI. Clinical control. Transparent limitations.",
};

function Overview({ s, onPatient }: { s: State; onPatient: (p: Patient) => void }) {
  const [filter, setFilter] = useState("all");
  const metrics = [
    {
      name: "Active patients",
      value: s.patients.length,
      Icon: Users,
      tone: "green",
      filter: "all",
    },
    {
      name: "Clinical review required",
      value: s.patients.filter((p) => p.status === "amber").length,
      Icon: CircleAlert,
      tone: "amber",
      filter: "amber",
    },
    {
      name: "Urgent escalations",
      value: s.alerts.filter((a) => a.level === "red" && !a.resolved).length,
      Icon: TriangleAlert,
      tone: "red",
      filter: "red",
    },
    {
      name: "Missing check-ins",
      value: s.patients.filter((p) => p.status === "grey").length,
      Icon: Clock3,
      tone: "grey",
      filter: "grey",
    },
  ];
  const rank = { red: 0, amber: 1, grey: 2, green: 3 };
  const priorities = [
    ...s.alerts
      .filter((a) => !a.resolved)
      .map((a) => {
        const p = s.patients.find((x) => x.id === a.patientId);
        return {
          key: a.id,
          level: a.level as Status | "teal",
          patient: p,
          title: p?.name ?? "Patient",
          text:
            a.level === "grey"
              ? `Scheduled monitoring missed: ${a.trigger.toLowerCase()}. Status unknown until contact.`
              : `${a.trigger}. Flagged for review under the approved care plan.`,
          meta: `${a.at} · Source: ${a.quote ? `“${a.quote.slice(0, 60)}${a.quote.length > 60 ? "…" : ""}”` : a.rule}`,
          tag:
            a.level === "red"
              ? "Urgent review"
              : a.level === "amber"
                ? "Needs review"
                : "Missed monitoring",
        };
      }),
    ...Object.values(s.plans)
      .filter((pl) => pl.status === "draft")
      .map((pl) => {
        const id = Object.keys(s.plans).find((k) => s.plans[k] === pl) ?? "";
        const p = s.patients.find((x) => x.id === id);
        return {
          key: `plan-${id}`,
          level: "teal" as const,
          patient: p,
          title: p?.name ?? "Draft plan",
          meta: `Version ${pl.version} · Source: discharge summary`,
          text: "A simulated recovery-plan draft is waiting for your review. Nothing reaches the patient until you approve.",
          tag: "Approval pending",
        };
      }),
  ]
    .sort((x, y) => (rank[x.level as Status] ?? 4) - (rank[y.level as Status] ?? 4))
    .slice(0, 3);
  return (
    <>
      <div className="metrics-strip" role="group" aria-label="Filter the patient queue">
        {metrics.map(({ name, value, Icon, tone, filter: f }) => (
          <button
            type="button"
            key={name}
            aria-pressed={filter === f}
            onClick={() => setFilter(filter === f && f !== "all" ? "all" : f)}
            className={`metric-button tone-${tone} ${filter === f ? "active" : ""}`}
          >
            <span className="metric-icon">
              <Icon />
            </span>
            <span>
              <span className="metric-value block">{value}</span>
              <span className="metric-label">{name}</span>
            </span>
          </button>
        ))}
      </div>
      <section className="priorities" aria-labelledby="priorities-title">
        <div className="relative z-[1] flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="priorities-title">Your clinical priorities</h2>
            <span className="eyebrow">
              <Sparkles /> AI-assisted insights · Clinician-controlled decisions
            </span>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link to="/alerts">
              Review all alerts <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="priority-list">
          {priorities.length ? (
            priorities.map((x) => (
              <button
                type="button"
                key={x.key}
                className="priority-item"
                onClick={() => x.patient && onPatient(x.patient)}
              >
                <span className={`priority-tag ${x.level}`}>{x.tag}</span>
                <strong>{x.title}</strong>
                <p>{x.text}</p>
                <span className="priority-meta">{x.meta}</span>
                <span className="priority-cta">
                  Review patient <ArrowRight className="size-3" />
                </span>
              </button>
            ))
          ) : (
            <div className="priority-item">
              <strong>No open priorities</strong>
              <p>All recorded check-ins are within approved care-plan thresholds.</p>
            </div>
          )}
        </div>
      </section>
      <PatientTable s={s} onPatient={onPatient} filter={filter} onFilter={setFilter} />
      <div className="lower-grid">
        <Panel
          title="Attention needed"
          subtitle="Prioritised by clinical review status"
          action={
            <Button variant="link" size="sm" asChild>
              <Link to="/alerts">
                View all alerts <ArrowRight />
              </Link>
            </Button>
          }
        >
          {s.alerts
            .filter((a) => !a.resolved)
            .slice(0, 3)
            .map((a) => (
              <div key={a.id} className="alert-row">
                <span className={`alert-symbol ${a.level}`}>
                  <TriangleAlert />
                </span>
                <div className="alert-content">
                  <div className="alert-top">
                    <h3>{s.patients.find((p) => p.id === a.patientId)?.name}</h3>
                    <span className="alert-time">{a.at}</span>
                  </div>
                  <p>{a.trigger}</p>
                  <div className="mt-2">
                    <StatusBadge status={a.level} />
                  </div>
                </div>
              </div>
            ))}
        </Panel>
        <Panel
          title="Upcoming follow-ups"
          subtitle="Next steps in your patients' recovery"
          action={
            <Button variant="link" size="sm" asChild>
              <Link to="/appointments">
                View all <ArrowRight />
              </Link>
            </Button>
          }
        >
          {[
            {
              name: "Nils Lindqvist",
              type: "Laboratory appointment",
              date: "30",
              month: "NOV",
              when: "Day 7 · Booking required",
            },
            {
              name: "Lani Durgan",
              type: "HF nurse follow-up",
              date: "30",
              month: "NOV",
              when: "10:00 · Simulated appointment",
            },
            {
              name: "Nils Lindqvist",
              type: "Cardiology consultation",
              date: "08",
              month: "DEC",
              when: "Day 14 · Date to confirm",
            },
          ].map((a) => (
            <div className="appointment-row" key={a.type}>
              <div className="date-block">
                <small>{a.month}</small>
                <strong>{a.date}</strong>
              </div>
              <div>
                <h3>{a.name}</h3>
                <p>{a.type}</p>
                <p>{a.when}</p>
              </div>
              <ChevronRight className="ml-auto size-4 text-muted-foreground" />
            </div>
          ))}
        </Panel>
      </div>
      <div className="workflow-banner">
        <Sparkles />
        <div>
          <h3>Clinical instructions. Connected recovery.</h3>
          <p>
            Turn a discharge summary into a personalised journey — with your approval at every step.
          </p>
        </div>
        <div className="banner-actions">
          <Button variant="outline" size="sm" asChild>
            <Link to="/discharge-planning">
              Open discharge planning <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
function PatientTable({
  s,
  onPatient,
  filter: outerFilter,
  onFilter,
}: {
  s: State;
  onPatient: (p: Patient) => void;
  filter?: string;
  onFilter?: (f: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [innerFilter, setInnerFilter] = useState("all");
  const filter = outerFilter ?? innerFilter;
  const setFilter = onFilter ?? setInnerFilter;
  const [sort, setSort] = useState("priority");
  const rank = { red: 0, amber: 1, grey: 2, green: 3 };
  const patients = s.patients
    .filter(
      (p) =>
        p.name.toLowerCase().includes(query.toLowerCase()) &&
        (filter === "all" || p.status === filter),
    )
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : rank[a.status] - rank[b.status],
    );
  return (
    <Panel
      title="Patient recovery monitor"
      subtitle="AI Care-Transition Orchestrator for Post-Discharge Heart Failure · 14-day plan"
      action={<span className="status-pill green">Live recovery updates</span>}
    >
      <div className="table-tools">
        <div className="search-box">
          <Search />
          <input
            aria-label="Search patients"
            placeholder="Search patients…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <select aria-label="Sort patients" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="priority">Priority first</option>
            <option value="name">Name A–Z</option>
          </select>
          <div className="segmented" role="group" aria-label="Filter patient status">
            {(
              [
                ["all", "All patients"],
                ["red", "Urgent"],
                ["amber", "Needs review"],
                ["grey", "Missing check-in"],
              ] as const
            ).map(([k, label]) => (
              <button
                type="button"
                key={k}
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
              >
                {label}
                <span className="count">
                  {k === "all"
                    ? s.patients.length
                    : s.patients.filter((p) => p.status === k).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="table-scroll">
        <table className="patient-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Recovery</th>
              <th>Latest check-in</th>
              <th>Activity completion</th>
              <th>Review status</th>
              <th>Next follow-up</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} onClick={() => onPatient(p)}>
                <td>
                  <div className="patient-cell">
                    <div className={`patient-avatar ${p.status}`}>
                      {p.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </div>
                    <div>
                      <strong>{p.name}</strong>
                      <small>
                        {p.age} years · SYN-{p.id.toUpperCase()}
                        {p.source === "synthea" ? " · Synthea" : ""}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  <strong>Day {p.day}</strong>
                  <div className="mt-1 text-[9px] text-muted-foreground">of 14 days</div>
                </td>
                <td>{p.lastCheckIn}</td>
                <td>
                  <div className="mini-progress">
                    <progress max={100} value={p.completion} /> {p.completion}%
                  </div>
                </td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td>
                  {s.appointments.find((x) => x.patientId === p.id && x.status !== "completed")
                    ?.type ?? <span className="text-muted-foreground">—</span>}
                  <div className="text-xs text-muted-foreground">
                    {s.appointments.find((x) => x.patientId === p.id && x.status !== "completed")
                      ?.when ?? p.clinician}
                  </div>
                </td>
                <td>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Open ${p.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPatient(p);
                    }}
                  >
                    <ChevronRight />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!patients.length && <Empty title="No matching patients" />}
      </div>
      <div className="table-footer">
        <span>
          Showing {patients.length} of {s.patients.length} patients
        </span>
        <span>Completion and measurements are patient-reported</span>
      </div>
    </Panel>
  );
}

export function Planning() {
  const s = useVaarda();
  const p = s.plans["erik"];
  const [busy, setBusy] = useState(false);
  const flags = p?.activities.filter((a) => a.flag).length ?? 0;
  const generate = () => {
    setBusy(true);
    window.setTimeout(() => {
      actions.generate();
      setBusy(false);
      toast.success("Draft recovery plan generated — simulated AI");
    }, 600);
  };
  return (
    <>
      <div className="notice mb-5">
        Synthetic and illustrative clinical instructions. Simulated AI extraction; not a clinical
        decision-making system.
      </div>
      <div className="two-col">
        <Panel title="Discharge summary" subtitle="Original clinical source · synthetic data">
          <div className="panel-body stack">
            <div className="form-grid">
              <div className="field">
                <label>Patient</label>
                <select aria-label="Discharge patient">
                  <option>Nils Lindqvist · SYN-LINDQVIST</option>
                </select>
              </div>
              <div className="field">
                <label>Assigned clinician</label>
                <input aria-label="Assigned clinician" readOnly value="Dr Sara Holm" />
              </div>
              <div className="field">
                <label>Preferred language</label>
                <select aria-label="Plan language" defaultValue="sv">
                  <option value="sv">Swedish</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="field">
                <label>Recovery period</label>
                <input
                  aria-label="Recovery period"
                  readOnly
                  value="14-day personalised plan"
                />
              </div>
            </div>
            <div className="field">
              <label>Unstructured discharge note</label>
              <textarea
                aria-label="Discharge note"
                value={s.note}
                onChange={(e) => actions.setNote(e.target.value)}
              />
            </div>
            <Button onClick={generate} disabled={busy || s.note.trim().length < 20}>
              <Sparkles />
              {busy ? "Extracting instructions…" : "Generate Recovery Plan"}
            </Button>
          </div>
        </Panel>
        <Panel
          title="Recovery plan"
          subtitle={
            p
              ? `${p.activities.length} extracted activities · Version ${p.version}`
              : "Source-linked activities will appear here"
          }
          action={
            p && (
              <span className={`status-pill ${p.status === "approved" ? "green" : "amber"}`}>
                {p.status === "approved" ? "Approved" : "Draft"}
              </span>
            )
          }
        >
          {!p && (
            <Empty title="A connected recovery starts here">
              Generate a draft from Mr. Lindqvist's discharge instructions.
            </Empty>
          )}
          {p && (
            <>
              {p.status === "approved" && (
                <div className="panel-body">
                  <div className="notice">
                    Approved by {p.approvedBy} ·{" "}
                    {p.approvedAt && new Date(p.approvedAt).toLocaleString()}
                    <br />
                    Active in Mr. Lindqvist's patient portal. To change clinical instructions, generate a new
                    version.
                  </div>
                </div>
              )}
              {p.activities.map((a) => (
                <div className="plan-task" key={a.id}>
                  <h3>
                    {a.title}
                    <input
                      aria-label={`Schedule for ${a.id}`}
                      disabled={p.status === "approved"}
                      className="max-w-32 text-[10px]"
                      value={a.time}
                      onChange={(e) => actions.editSchedule(a.id, e.target.value)}
                    />
                  </h3>
                  <div className="task-meta">
                    <span>{a.category}</span>
                    <span>·</span>
                    <span>{a.frequency}</span>
                    <span>· Day {a.day}</span>
                  </div>
                  <div className="source-note">
                    <strong>Source instruction</strong>
                    <br />
                    {a.source}
                  </div>
                  <textarea
                    aria-label={`Instructions for ${a.id}`}
                    disabled={p.status === "approved"}
                    value={a.explanation}
                    onChange={(e) => actions.editActivity(a.id, e.target.value)}
                  />
                  <div className="task-meta">
                    <span>Monitoring: {a.monitoring}</span>
                  </div>
                  {a.flag && p.status === "draft" && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                      <span className="flag">
                        {a.flag === "missing"
                          ? "Threshold not in source — no threshold will be applied"
                          : a.flag === "ambiguous"
                            ? "Confirm source wording and safe activity instructions"
                            : "Clinician confirmation required"}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => actions.removeActivity(a.id)}
                        >
                          <Trash2 /> Exclude
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => actions.resolveFlag(a.id)}
                        >
                          <Check /> Confirm reviewed
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="panel-body">
                <h3>Clinician-approved escalation criteria</h3>
                {p.rules.map((r) => (
                  <div className="rule" key={r.id}>
                    <span className={`status-pill ${r.level}`}>{r.level.toUpperCase()}</span>
                    <p>
                      <strong>{r.criterion}</strong>
                    </p>
                    <textarea
                      aria-label={`Approved instruction for ${r.id}`}
                      disabled={p.status === "approved"}
                      className="w-full mt-3 text-xs"
                      value={r.instruction}
                      onChange={(e) => actions.editRule(r.id, e.target.value)}
                    />
                  </div>
                ))}
                {!p.rules.length && (
                  <div className="notice mt-3">
                    No rules extracted. Escalation configuration requires clinician confirmation;
                    the system must not invent thresholds.
                  </div>
                )}
                {p.status === "draft" && (
                  <>
                    <p className="text-muted-foreground text-xs my-4">
                      {flags
                        ? `${flags} items still need review before approval.`
                        : "All flagged items reviewed. Approval activates this version for the patient."}
                    </p>
                    <Button
                      className="w-full"
                      disabled={flags > 0 || !p.activities.length}
                      onClick={() => {
                        actions.approve();
                        toast.success("Plan approved and activated in Patient View");
                      }}
                    >
                      <ShieldCheck /> Approve & activate plan
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}

function Alerts({ s }: { s: State }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [showResolved, setShowResolved] = useState(false);
  const a = s.alerts.find((x) => x.id === selected);
  return (
    <>
      <div className="section-heading">
        <span>{s.alerts.filter((a) => !a.resolved).length} open alerts</span>
        <Button variant="outline" size="sm" onClick={() => setShowResolved(!showResolved)}>
          {showResolved ? "Show open only" : "Include resolved"}
        </Button>
      </div>
      <Panel
        title="Clinical alert queue"
        subtitle="Original patient statements and source-linked escalation rules"
      >
        {s.alerts
          .filter((a) => showResolved || !a.resolved)
          .map((a) => (
            <div className="alert-row" key={a.id}>
              <span className={`alert-symbol ${a.level}`}>
                <CircleAlert />
              </span>
              <div className="alert-content">
                <div className="alert-top">
                  <h3>{s.patients.find((p) => p.id === a.patientId)?.name}</h3>
                  <StatusBadge status={a.level} />
                </div>
                <p>{a.trigger}</p>
                <p>
                  Triggered: {a.at} · Assigned:{" "}
                  {s.patients.find((p) => p.id === a.patientId)?.clinician}
                </p>
                <blockquote className="quote">“{a.quote}”</blockquote>
                <p>Rule: {a.rule}</p>
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelected(a.id);
                      setAction(a.action);
                    }}
                  >
                    {a.resolved
                      ? "Resolved · view action"
                      : a.acknowledged
                        ? "Document follow-up"
                        : "Acknowledge & review"}
                  </Button>
                </div>
                {a.action && <p>Documented action: {a.action}</p>}
              </div>
            </div>
          ))}
      </Panel>
      {a && (
        <Modal title="Clinical review" onClose={() => setSelected(null)}>
          <div className="stack">
            <h3>{s.patients.find((p) => p.id === a.patientId)?.name}</h3>
            <blockquote className="quote">“{a.quote}”</blockquote>
            <p>{a.rule}</p>
            <div className="field">
              <label htmlFor="alert-action">Clinician action / follow-up note</label>
              <textarea
                id="alert-action"
                value={action}
                onChange={(e) => setAction(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  actions.ackAlert(a.id, action, false);
                  setSelected(null);
                }}
              >
                Acknowledge
              </Button>
              <Button
                disabled={!action.trim()}
                onClick={() => {
                  actions.ackAlert(a.id, action, true);
                  setSelected(null);
                  toast.success("Alert resolved with documented clinician action");
                }}
              >
                Document & resolve
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

function SyntheaRecord({ id }: { id: string }) {
  const profile = SYNTHEA_PROFILES[id as keyof typeof SYNTHEA_PROFILES];
  if (!profile) return null;
  const ef = profile.ejectionFraction;
  return (
    <div className="source-note">
      <strong>Synthea synthetic record</strong> · not a real person ·{" "}
      <a href={SYNTHEA_SOURCE.url} target="_blank" rel="noreferrer" className="underline">
        about Synthea
      </a>
      <br />
      {profile.sex === "F" ? "Female" : "Male"} · {profile.city} · Heart failure since{" "}
      {profile.heartFailureSince} ·{" "}
      {ef
        ? `EF ${ef.value}% (${efCategory(ef.value)}, ${ef.date})`
        : `EF not yet measured · NT-proBNP ${profile.ntProBnp?.value} pg/mL (${profile.ntProBnp?.date})`}{" "}
      · Clinic weight {profile.baselineWeight.value} kg ({profile.baselineWeight.date})
      <details className="mt-2">
        <summary>Active conditions ({profile.conditions.length})</summary>
        {profile.conditions.join(" · ")}
      </details>
      <details>
        <summary>Medication list as generated ({profile.medications.length})</summary>
        {profile.medications.join(" · ")}
      </details>
      <span>Home readings after discharge, check-ins and alerts are scripted for the demo.</span>
    </div>
  );
}

export function PatientProfile({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const s = useVaarda();
  const [tab, setTab] = useState("record");
  const plan = s.plans[patient.id];
  return (
    <Modal title={`${patient.name} · Patient record`} onClose={onClose}>
      <div className="stack">
        <div className="flex justify-between gap-3">
          <div>
            <h2>{patient.name}</h2>
            <p className="text-xs text-muted-foreground mt-2">
              {patient.age} years · Day {patient.day} · Discharged {patient.discharged}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {patient.clinician} · {patient.history}
            </p>
          </div>
          <StatusBadge status={patient.status} />
        </div>
        {patient.source === "synthea" && <SyntheaRecord id={patient.id} />}
        <div className="view-switch">
          <Button
            variant="ghost"
            className={tab === "record" ? "selected" : ""}
            onClick={() => setTab("record")}
          >
            Recovery record
          </Button>
          <Button
            variant="ghost"
            className={tab === "brief" ? "selected" : ""}
            onClick={() => setTab("brief")}
          >
            Follow-up brief
          </Button>
        </div>
        {tab === "record" ? (
          <>
            <WeightChart patient={patient} />
            <h3>Approved care plan</h3>
            {plan?.status === "approved" ? (
              plan.activities.map((a) => (
                <div className="flex justify-between border-b border-border pb-2" key={a.id}>
                  <span>{a.title}</span>
                  <span className="text-muted-foreground text-right">
                    {a.state}
                    {a.record && (
                      <small className="block">
                        {a.record.kind === "unavailable" ? "Missing: " : ""}
                        {a.record.value} ·{" "}
                        {new Date(a.record.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        {a.record.corrections.length ? ` · corrected (was ${a.record.corrections.at(-1)!.value})` : ""}
                      </small>
                    )}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-xs">
                No approved plan recorded in this session.
              </p>
            )}
            {patient.id === "erik" && <EngagementPanel s={s} />}
            <h3>Patient statements</h3>
            {patient.id === "erik" &&
              s.checkIns.map((c) => (
                <div key={c.id}>
                  <blockquote className="quote">“{c.text}”</blockquote>
                  <p className="text-xs text-muted-foreground">
                    {new Date(c.at).toLocaleString()} · patient-reported
                  </p>
                </div>
              ))}
            <Button
              onClick={() => {
                if (patient.id !== "erik") {
                  toast.info("Follow-up generation is available for Mr. Lindqvist in this demonstration.");
                  return;
                }
                actions.genBrief();
                setTab("brief");
              }}
            >
              <Sparkles /> Generate Follow-up Brief
            </Button>
          </>
        ) : (
          <>
            <Button disabled={patient.id !== "erik"} onClick={actions.genBrief}>
              <Sparkles /> Generate Follow-up Brief
            </Button>
            {s.brief && patient.id === "erik" ? (
              <>
                <textarea
                  aria-label="Follow-up brief"
                  className="brief-text"
                  value={s.brief}
                  onChange={(e) => actions.setBrief(e.target.value)}
                />
                <Button
                  disabled={s.briefApproved}
                  onClick={() => {
                    actions.approveBrief();
                    toast.success("Follow-up brief approved and saved");
                  }}
                >
                  <Check />
                  {s.briefApproved ? "Approved & saved" : "Approve & save brief"}
                </Button>
              </>
            ) : (
              <Empty title="No follow-up brief yet">
                Generate a summary from the recorded recovery data.
              </Empty>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

function Appointments({ s }: { s: State }) {
  const [book, setBook] = useState<string | null>(null);
  const [slot, setSlot] = useState("30 Nov 2026 · 09:00");
  return (
    <>
      <div className="notice mb-5">
        Simulated hospital booking — no appointments are made with a real hospital.
      </div>
      <Panel
        title="Recovery appointments"
        subtitle="Requirements extracted from the synthetic discharge note"
      >
        {s.appointments.map((a) => (
          <div className="appointment-row" key={a.id}>
            <span className="metric-icon">
              <CalendarDays />
            </span>
            <div>
              <h3>{a.type}</h3>
              <p>
                {s.patients.find((p) => p.id === a.patientId)?.name} · {a.when}
              </p>
            </div>
            <div className="ml-auto">
              <Button
                size="sm"
                variant={a.status === "required" ? "default" : "outline"}
                disabled={a.status === "completed"}
                onClick={() => setBook(a.id)}
              >
                {a.status === "required"
                  ? "Choose slot"
                  : a.status === "completed"
                    ? "Completed"
                    : "Reschedule"}
              </Button>
            </div>
          </div>
        ))}
      </Panel>
      {book && (
        <Modal title="Simulated appointment booking" onClose={() => setBook(null)}>
          <div className="stack">
            <p>Fictional available slots</p>
            {["30 Nov 2026 · 09:00", "30 Nov 2026 · 11:30", "01 Dec 2026 · 10:00"].map((x) => (
              <label className="prefs" key={x}>
                {x}
                <input type="radio" name="slot" checked={slot === x} onChange={() => setSlot(x)} />
              </label>
            ))}
            <Button
              onClick={() => {
                actions.book(book, slot);
                setBook(null);
                toast.success("Simulated booking added to the patient timeline");
              }}
            >
              Confirm simulated booking
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Interoperability() {
  const s = useVaarda();
  const [json, setJSON] = useState(false);
  const payload = fhirBundle(s);
  const maps = [
    { name: "Patient", desc: "Synthetic demographics and language" },
    { name: "CarePlan", desc: "Approved, versioned recovery plan" },
    { name: "Task", desc: "Recovery activities and completion" },
    { name: "MedicationRequest", desc: "Source-prescribed medicines" },
    { name: "Observation", desc: "Patient-reported measurements" },
    { name: "QuestionnaireResponse", desc: "Structured daily check-ins" },
    { name: "Appointment", desc: "Recovery follow-up bookings" },
    { name: "Communication", desc: "Original messages and follow-up brief" },
    { name: "Provenance", desc: "Data origin and approval history" },
  ];
  return (
    <>
      <div className="notice mb-5">
        Simulated FHIR interoperability — no live EHR connection. Example FHIR R4 resources; formal
        conformance has not been validated.
      </div>
      <div className="flex flex-wrap gap-3 mb-6">
        <Button onClick={() => setJSON(true)}>
          <Code2 /> View FHIR JSON
        </Button>
        <Button variant="outline" onClick={() => exportJSON(payload)}>
          <Download /> Export JSON
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            actions.sync();
            toast.success("Simulated EHR synchronisation recorded — no external data sent");
          }}
        >
          <RefreshCw /> Simulate EHR Synchronisation
        </Button>
      </div>
      <div className="mapping-grid">
        {maps.map((m) => (
          <div className="mapping-card" key={m.name}>
            <Code2 />
            <h3>{m.name}</h3>
            <p>{m.desc}</p>
            <span className="status-pill grey mt-3">Example · not validated</span>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Panel title="Synchronisation history">
          {s.sync.length ? (
            s.sync.map((r, i) => (
              <div className="panel-body border-b border-border" key={`${r}-${i}`}>
                {r}
              </div>
            ))
          ) : (
            <Empty title="No simulated synchronisations yet" />
          )}
        </Panel>
      </div>
      {json && (
        <Modal title="Synthetic FHIR R4 example bundle" onClose={() => setJSON(false)}>
          <Button variant="outline" size="sm" onClick={() => exportJSON(payload)}>
            <Download /> Export JSON
          </Button>
          <pre>{JSON.stringify(payload, null, 2)}</pre>
        </Modal>
      )}
    </>
  );
}

function Impact() {
  return (
    <>
      <div className="notice mb-5">
        Targets and proposed evaluation only. No clinical effectiveness or financial savings have
        been demonstrated.
      </div>
      <div className="overview-stats">
        <div className="metric">
          <div className="metric-top">Routine workload reduction target</div>
          <div className="metric-value text-primary">≥50%</div>
          <p className="metric-foot">Proposed target · requires validation</p>
        </div>
        <div className="metric">
          <div className="metric-top">Primary clinical outcome</div>
          <div className="metric-value">30 days</div>
          <p className="metric-foot">Potentially preventable readmissions</p>
        </div>
        <div className="metric">
          <div className="metric-top">Initial care pathway</div>
          <div className="metric-value">Heart failure</div>
          <p className="metric-foot">Synthetic hackathon use case</p>
        </div>
        <div className="metric">
          <div className="metric-top">Clinical evidence</div>
          <div className="metric-value">Pending</div>
          <p className="metric-foot">Prospective evaluation required</p>
        </div>
      </div>
      <div className="mb-6">
        <Panel
          title="Why the first weeks matter"
          subtitle="Published Swedish heart failure data · real-world statistics, not vårda AI results"
        >
          <div className="panel-body stack">
            <div className="overview-stats">
              {[
                {
                  value: "20.3%",
                  label: "Readmitted for any cause within 30 days of discharge",
                  ref: "a",
                },
                {
                  value: "60.1%",
                  label: "Of first-year readmissions happened in the first 3 months",
                  ref: "a",
                },
                {
                  value: "63%",
                  label: "Of readmissions were caused by worsening heart failure",
                  ref: "a",
                },
                {
                  value: "2.2%",
                  label: "Of the Stockholm region's population living with heart failure",
                  ref: "b",
                },
              ].map((m) => (
                <div className="metric" key={m.label}>
                  <div className="metric-value text-primary">{m.value}</div>
                  <p className="metric-foot">
                    {m.label} <sup>{m.ref}</sup>
                  </p>
                </div>
              ))}
            </div>
            <div className="source-note">
              <sup>a</sup> Wideqvist M, Cui X, Magnusson C, Schaufelberger M, Fu M.{" "}
              <a
                className="underline"
                href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8006673/"
                target="_blank"
                rel="noreferrer"
              >
                Hospital readmissions of patients with heart failure from real world: timing and
                associated risk factors
              </a>
              . ESC Heart Failure 2021;8(2):1388–97. 448 patients discharged alive in 2016,
              Sahlgrenska University Hospital/Östra, Gothenburg (single centre).
              <br />
              <sup>b</sup> Zarrinkoub R, et al.{" "}
              <a
                className="underline"
                href="https://pubmed.ncbi.nlm.nih.gov/23645498/"
                target="_blank"
                rel="noreferrer"
              >
                The epidemiology of heart failure, based on data for 2.1 million inhabitants in
                Sweden
              </a>
              . Eur J Heart Fail 2013;15(9):995–1002.
            </div>
          </div>
        </Panel>
      </div>
      <div className="two-col">
        <Panel title="Traditional workflow">
          <div className="panel-body stack">
            {[
              "Review discharge documentation",
              "Manually review patient responses",
              "Identify missed recovery activities",
              "Prepare follow-up questions",
              "Contact the patient",
            ].map((x, i) => (
              <p key={x}>
                {i + 1}. {x}
              </p>
            ))}
          </div>
        </Panel>
        <Panel title="vårda AI workflow">
          <div className="panel-body stack">
            {[
              "Review a structured patient summary",
              "Verify relevant risk signals",
              "Conduct focused clinical follow-up",
            ].map((x, i) => (
              <p key={x}>
                {i + 1}. {x}
              </p>
            ))}
          </div>
        </Panel>
      </div>
      <div className="mt-6">
        <Panel title="Proposed evaluation & expansion">
          <div className="panel-body stack">
            <p>
              Measure preparation time, routine nurse workload, patient-reported adherence, activity
              completion, understanding, escalation timeliness, engagement and satisfaction.
            </p>
            {[
              "Phase 1 — Heart failure: clinical interpretation and clinician-controlled recovery",
              "Phase 2 — Clinical expansion: rehabilitation, orthopaedics and post-surgical pathways",
              "Phase 3 — Healthcare integration: real EHR, bookings, secure communications and clinical validation",
              "Phase 4 — Confidential, voluntary workforce well-being module (planned, not implemented)",
            ].map((x) => (
              <div className="source-note" key={x}>
                {x}
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
function Governance() {
  const aims = [
    {
      name: "Safe",
      text: "Approved plans, deterministic rules and human oversight. No autonomous treatment decisions.",
    },
    { name: "Timely", text: "Recovery check-ins and immediate approved escalation instructions." },
    {
      name: "Effective",
      text: "Supports prescribed recovery activities. Clinical effectiveness requires validation.",
    },
    {
      name: "Efficient",
      text: "Structured follow-up preparation and exception-first clinical workflows.",
    },
    {
      name: "Equitable",
      text: "Language preferences, accessible patient controls and simulated SMS / voice.",
    },
    {
      name: "Patient-centred",
      text: "Personalised journeys, patient preferences and participation.",
    },
  ];
  const regs = [
    ["Safety & performance · §1", "Clinician-approved recovery plans", "Clinical evidence"],
    ["Risk management · §3", "Rule-based risk routing", "Formal risk management file"],
    ["Human factors · §5", "Accessible interfaces", "Usability validation"],
    ["Benefit-risk · §8", "Transparent AI limitations", "Benefit-risk assessment"],
    ["Interoperability · §14", "Example FHIR R4 exports", "Conformance testing"],
    [
      "Software reliability · §17.1",
      "Draft gate and deterministic rules",
      "Full verification suite",
    ],
    [
      "Verification & validation · §17.2",
      "Prototype safety reference tests",
      "Clinical validation",
    ],
    [
      "Cybersecurity · §17.2–17.4",
      "Isolated demo sessions",
      "Clinical authentication & penetration testing",
    ],
    [
      "User information · §23",
      "Synthetic-data and emergency notices",
      "Validated user information",
    ],
  ];
  return (
    <>
      <div className="notice mb-5">
        vårda AI is a synthetic-data hackathon prototype. It is not a certified medical device and
        has not undergone clinical validation or formal regulatory conformity assessment.
      </div>
      <h2 className="mb-5">STEEEP · Healthcare quality aims</h2>
      <div className="mapping-grid">
        {aims.map((a) => (
          <div className="mapping-card" key={a.name}>
            <ShieldCheck />
            <h3>{a.name}</h3>
            <p>{a.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Panel
          title="EU MDR Annex I · Regulatory readiness"
          subtitle="Proposed safeguards — not a compliance certification"
        >
          <div className="table-scroll">
            <table className="governance-table">
              <thead>
                <tr>
                  <th>Requirement</th>
                  <th>Prototype safeguard</th>
                  <th>Evidence still required</th>
                </tr>
              </thead>
              <tbody>
                {regs.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c) => (
                      <td key={c}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
      <div className="source-note mt-5">
        Further assessment: EU GDPR · Swedish patient data legislation · EU AI Act · Medical device
        software qualification · MDR Annex VIII Rule 11 · Clinical evaluation · DPIA · Access
        management.
        <br />
        Clinical translations need validation. This demonstration is not an authenticated clinical
        record system.
      </div>
    </>
  );
}

function EngagementPanel({ s }: { s: State }) {
  const e = engagementSummary(s);
  const rows: [string, string][] = [
    ["Check-in participation", `${e.checkIns} check-ins on ${e.connectedDays} day(s)`],
    ["Completed activities", e.completed.join(", ") || "None recorded"],
    ["Missed activities", e.missed.join(", ") || "None recorded"],
    ["Requests for assistance", e.help.join(", ") || "None recorded"],
    ["Reported barriers", e.barriers.join("; ") || "None reported"],
    ["Communication preferences", e.preferences.join(", ")],
  ];
  return (
    <section aria-label="Patient engagement">
      <h3>Engagement</h3>
      <p className="text-xs text-muted-foreground mt-1">
        Participation only. Not used to determine clinical risk or prioritise care.
      </p>
      <dl className="engage-dl">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
