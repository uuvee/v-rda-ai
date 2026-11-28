import { type ReactNode } from "react";
import { X, HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Status, type State, type Patient } from "@/lib/vaarda";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export const statusLabels: Record<Status, string> = {
  green: "No escalation",
  amber: "Needs review",
  red: "Urgent review",
  grey: "Missing check-in",
};
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-pill ${status}`}>{statusLabels[status]}</span>;
}
export function Wordmark() {
  return (
    <div>
      <div className="wordmark">
        <HeartPulse aria-hidden="true" />
        <span>
          vårda <em>AI</em>
        </span>
      </div>
      <div className="brand-subtitle">Every patient goes home guided, every clinician stays one step ahead.</div>
    </div>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <HeartPulse />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-head">
          <h2>{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>
        <div className="panel-body">{children}</div>
      </section>
    </div>
  );
}
export function WeightChart({ patient }: { patient: Patient }) {
  return (
    <>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={patient.weights.map((weight, i) => ({ day: `Day ${i + 1}`, weight }))}
            margin={{ top: 12, right: 15, left: -20, bottom: 0 }}
          >
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={["dataMin - 0.5", "dataMax + 0.5"]}
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                borderColor: "var(--border)",
                fontSize: 11,
              }}
            />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="weight"
              stroke="var(--primary)"
              strokeWidth={2}
              fill="var(--teal-soft)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="chart-text">
        Patient-reported weight (kg). Trends are not interpreted as diagnoses.
      </p>
    </>
  );
}
export function exportJSON(json: unknown, name = "vaarda-synthetic-fhir.json") {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(json, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
export function patientFor(s: State, id = "erik") {
  return s.patients.find((p) => p.id === id);
}
