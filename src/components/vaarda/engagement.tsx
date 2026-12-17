import { useState } from "react";
import { Award, Check, Footprints, HeartHandshake, MessageCircle, Ruler, Flag, CalendarCheck, Sparkles, Lock } from "lucide-react";
import type { State } from "@/lib/vaarda";
import {
  achievements,
  connectedDays,
  dailyProgress,
  milestoneStates,
  streakMessage,
  supportMessage,
  adaptiveSuggestions,
  weekCalendar,
  type SuggestionAction,
} from "@/lib/engagement";
import { Button } from "@/components/ui/button";

const badgeIcons: Record<string, typeof Award> = {
  "first-step": Footprints,
  connected: MessageCircle,
  routine: CalendarCheck,
  charge: Ruler,
  support: HeartHandshake,
  week: Flag,
  journey: Award,
};

export function DailyProgressCard({ s, activities }: { s: State; activities: { state: string }[] }) {
  const d = dailyProgress(activities);
  const streak = connectedDays(s.checkIns);
  return (
    <section className="engage-card" aria-label="Today's progress">
      <div className="engage-ring" style={{ ["--pct" as string]: `${d.pct}%` }} role="img" aria-label={`${d.pct}% of today's activities recorded`}>
        <strong>{d.pct}%</strong>
        <span>today</span>
      </div>
      <div className="min-w-0">
        <p className="engage-message">{supportMessage(s, activities)}</p>
        <p className="engage-meta">
          {d.completed} done · {d.remaining} remaining
        </p>
        <p className="engage-streak">
          <Sparkles aria-hidden="true" /> {streakMessage(streak)}
        </p>
        <p className="engage-note">Shows activities you recorded, not how your health is changing.</p>
      </div>
    </section>
  );
}

export function JourneyPath({ day }: { day: number }) {
  const ms = milestoneStates(day);
  const [open, setOpen] = useState(ms.findIndex((m) => m.state === "current"));
  const sel = ms[open] ?? ms[0];
  return (
    <section className="patient-section" aria-labelledby="journey-title">
      <h2 id="journey-title">Your recovery journey</h2>
      <ol className="journey-path">
        {ms.map((m, i) => (
          <li key={m.day} className={m.state}>
            <button
              type="button"
              aria-pressed={open === i}
              aria-label={`Day ${m.day}: ${m.title} (${m.state})`}
              onClick={() => setOpen(i)}
            >
              {m.state === "completed" ? <Check /> : m.day}
            </button>
          </li>
        ))}
      </ol>
      {sel && (
        <p className="journey-detail">
          <strong>Day {sel.day} · {sel.title}.</strong>{" "}
          {sel.state === "upcoming"
            ? `Coming up in ${sel.day - day} day${sel.day - day === 1 ? "" : "s"}.`
            : sel.state === "current"
              ? "You are here."
              : "Reached."}{" "}
          Milestones mark time and staying connected, not clinical improvement.
        </p>
      )}
    </section>
  );
}

export function Achievements({ s }: { s: State }) {
  const list = achievements(s);
  return (
    <section className="patient-section" aria-labelledby="ach-title">
      <h2 id="ach-title">Your achievements</h2>
      <p className="engage-note">For taking part and staying in touch - never for test results.</p>
      <ul className="badge-grid">
        {list.map((a) => {
          const Icon = badgeIcons[a.id] ?? Award;
          return (
            <li key={a.id} className={a.earned ? "earned" : ""}>
              <span className="badge-icon">{a.earned ? <Icon /> : <Lock />}</span>
              <strong>{a.title}</strong>
              <small>{a.description}</small>
              <span className="sr-only">{a.earned ? "Earned" : "Not yet earned"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function WeekCalendar({ s, day }: { s: State; day: number }) {
  const week = weekCalendar(day, s.checkIns);
  return (
    <section className="patient-section" aria-labelledby="week-title">
      <h2 id="week-title">This week</h2>
      <ol className="week-cal">
        {week.map((d) => (
          <li key={d.day} className={d.state}>
            <span>Day</span>
            <strong>{d.day}</strong>
            <span className="week-dot" aria-hidden="true">{d.state === "checked" ? <Check /> : null}</span>
            <span className="sr-only">
              {d.state === "checked" ? "Checked in" : d.state === "upcoming" ? "Upcoming" : "No check-in recorded"}
            </span>
          </li>
        ))}
      </ol>
      <p className="engage-note">Filled days had a check-in. Open days are simply open - nothing is lost.</p>
    </section>
  );
}

export function Suggestions({ s, onAction }: { s: State; onAction: (a: SuggestionAction) => void }) {
  const list = adaptiveSuggestions(s).slice(0, 3);
  if (!list.length) return null;
  return (
    <section className="patient-section" aria-labelledby="sugg-title">
      <h2 id="sugg-title">Made for you</h2>
      <p className="engage-note">Optional comfort settings. Your prescribed plan never changes here.</p>
      <ul className="sugg-list">
        {list.map((x) => (
          <li key={x.id}>
            <p>{x.text}</p>
            <Button size="sm" variant="secondary" onClick={() => onAction(x.id)}>
              {x.cta}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function UpcomingMilestones({ day }: { day: number }) {
  const next = milestoneStates(day).filter((m) => m.state === "upcoming").slice(0, 2);
  if (!next.length) return null;
  return (
    <ul className="sugg-list">
      {next.map((m) => (
        <li key={m.day}>
          <p>
            <strong>Day {m.day}</strong> · {m.title} - in {m.day - day} day{m.day - day === 1 ? "" : "s"}
          </p>
        </li>
      ))}
    </ul>
  );
}
