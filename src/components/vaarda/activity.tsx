import { useState } from "react";
import { ChevronLeft, Check, Volume2, ShieldAlert, ArrowRight, Pencil, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  actions,
  parseMeasurement,
  WEIGHT_RANGE,
  type Activity,
  type ActivityState,
  type Lang,
} from "@/lib/vaarda";

export type ActivityKind = "weight" | "bp" | "medication" | "exercise" | "checkin" | "info";

export function kindOf(a: Pick<Activity, "category" | "title">): ActivityKind {
  const t = a.title.toLowerCase();
  if (t.includes("weight")) return "weight";
  if (t.includes("blood pressure")) return "bp";
  if (a.category === "Medication") return "medication";
  if (a.category === "Activity") return "exercise";
  if (a.category === "Check-in") return "checkin";
  return "info";
}

const UNABLE = [
  "I don't have access to a scale",
  "I need assistance",
  "I'm unable to do this today",
  "Other reason",
];
const ENCOURAGE = ["Another step recorded.", "Thank you for checking in.", "Every small step matters."];

type Outcome = { title: string; detail?: string; instructions: string[]; correctable: boolean };

/**
 * One activity, one meaningful interaction, one clear outcome.
 * Every save goes straight to the shared store; there is no extra confirmation screen.
 */
export function ActivityScreen({
  activity,
  lang,
  title,
  speak,
  hasNext,
  onNext,
  onBack,
  gamify,
  lastWeight,
}: {
  activity: Activity;
  lang: Lang;
  title: string;
  speak: (s: string) => void;
  hasNext: boolean;
  onNext: () => void;
  onBack: () => void;
  gamify: boolean;
  lastWeight?: number | undefined;
}) {
  const kind = kindOf(activity);
  const sv = lang === "sv";
  const [value, setValue] = useState(
    activity.record?.kind === "weight" ? activity.record.value.replace(" kg", "") : "",
  );
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [error, setError] = useState("");
  const [verify, setVerify] = useState<number | null>(null);
  const [unable, setUnable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [editing, setEditing] = useState(false);
  const cheer = ENCOURAGE[activity.id.length % ENCOURAGE.length];

  const saveWeight = (lastKnown?: number) => {
    if (saving) return;
    setError("");
    const kg = parseMeasurement(value);
    if (kg === null) {
      setError(sv ? "Skriv din vikt som en siffra, t.ex. 82,4." : "Please enter your weight as a number, for example 82.4.");
      return;
    }
    if (kg < WEIGHT_RANGE[0] || kg > WEIGHT_RANGE[1]) {
      setError(
        sv
          ? `${kg} kg verkar inte stämma. Kontrollera siffran och försök igen.`
          : `${kg} kg doesn't look right. Please check the number and try again.`,
      );
      return;
    }
    if (lastKnown !== undefined && Math.abs(kg - lastKnown) >= 5 && verify !== kg) {
      setVerify(kg);
      return;
    }
    setSaving(true);
    const res = actions.recordWeight(activity.id, kg);
    setSaving(false);
    if (!res) {
      setError(sv ? "Det gick inte att spara. Din siffra finns kvar — försök igen." : "That didn't save. Your number is still here — please try again.");
      return;
    }
    setVerify(null);
    setEditing(false);
    setOutcome({
      title: sv ? "Vikt registrerad." : "Weight recorded.",
      detail: `${kg} kg · ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`,
      instructions: res.hits.map((h) => h.instruction),
      correctable: true,
    });
  };

  const saveBp = () => {
    if (saving) return;
    const a = parseMeasurement(sys);
    const b = parseMeasurement(dia);
    if (a === null || b === null || !Number.isInteger(a) || !Number.isInteger(b)) {
      setError(sv ? "Fyll i båda värdena som hela tal." : "Please enter both numbers as whole numbers, for example 128 and 78.");
      return;
    }
    if (a < 50 || a > 260 || b < 30 || b > 160 || b >= a) {
      setError(sv ? "Värdena verkar inte stämma. Kontrollera och försök igen." : "These numbers don't look right. Please check them and try again.");
      return;
    }
    setSaving(true);
    actions.recordBloodPressure(activity.id, a, b);
    setSaving(false);
    setError("");
    setEditing(false);
    setOutcome({
      title: sv ? "Blodtryck registrerat." : "Blood pressure recorded.",
      detail: `${a}/${b} mmHg`,
      instructions: [],
      correctable: true,
    });
  };

  const respond = (st: ActivityState, label: string) => {
    actions.respond(activity.id, st, label);
    setOutcome({
      title:
        st === "completed"
          ? sv ? "Registrerat." : "Recorded."
          : st === "help"
            ? sv ? "Ditt vårdteam har fått din begäran om hjälp." : "Your care team can see you asked for help."
            : sv ? "Tack för att du berättade." : "Thank you for letting us know.",
      detail: label,
      instructions: [],
      correctable: false,
    });
  };

  const cantMeasure = (reason: string) => {
    actions.unableToMeasure(activity.id, reason);
    setUnable(false);
    setOutcome({
      title: sv ? "Tack för att du berättade." : "Thank you for letting us know.",
      detail: `${reason} — ${sv ? "delat med ditt vårdteam" : "shared with your care team as missing information"}`,
      instructions: [],
      correctable: false,
    });
  };

  const back = (
    <button className="act-back" onClick={onBack}>
      <ChevronLeft /> {sv ? "Dagens plan" : "Today's plan"}
    </button>
  );

  if (outcome && !editing) {
    const alert = outcome.instructions.length > 0;
    return (
      <div className="act-screen" aria-live="polite">
        {back}
        {alert && (
          <section className="act-safety" role="alert">
            <ShieldAlert />
            <div>
              <strong>{sv ? "Viktigt från ditt vårdteam" : "Important — from your care team's approved plan"}</strong>
              {outcome.instructions.map((i) => (
                <p key={i}>{i}</p>
              ))}
              <Button size="lg" variant="outline" onClick={() => speak(outcome.instructions.join(" "))}>
                <Volume2 /> {sv ? "Lyssna" : "Listen"}
              </Button>
            </div>
          </section>
        )}
        <div className="act-done">
          <span className="act-done-icon"><Check /></span>
          <h2>{outcome.title}</h2>
          {outcome.detail && <p className="act-value">{outcome.detail}</p>}
          {gamify && !alert && <p className="act-cheer">{cheer}</p>}
        </div>
        <div className="act-actions">
          {hasNext ? (
            <Button size="lg" onClick={onNext}>
              {sv ? "Nästa aktivitet" : "Next activity"} <ArrowRight />
            </Button>
          ) : (
            <Button size="lg" onClick={onBack}>
              {sv ? "Tillbaka till dagens plan" : "Back to today's plan"}
            </Button>
          )}
          {outcome.correctable && (
            <Button size="lg" variant="ghost" onClick={() => setEditing(true)}>
              <Pencil /> {sv ? "Rätta värdet" : "Correct this"}
            </Button>
          )}
        </div>
      </div>
    );
  }

  const instruction = activity.explanation;
  const header = (heading: string, sub: string) => (
    <>
      {back}
      <small className="act-eyebrow">{activity.time} · {sv ? "Godkänd av ditt vårdteam" : "Approved by your care team"}</small>
      <h1 className="act-title">{heading}</h1>
      <p className="act-sub">{sub}</p>
      <Button variant="ghost" size="sm" className="act-listen" onClick={() => speak(`${heading}. ${sub}`)}>
        <Volume2 /> {sv ? "Lyssna" : "Listen"}
      </Button>
    </>
  );

  if (kind === "weight") {
    return (
      <form
        className="act-screen"
        onSubmit={(e) => {
          e.preventDefault();
          saveWeight(activity.record?.kind === "weight" ? undefined : lastWeight);
        }}
      >
        {header(
          sv ? "Vad väger du idag?" : "What's your weight today?",
          sv ? "Ange din morgonvikt enligt din vårdplan." : "Enter your morning weight according to your care plan.",
        )}
        <label className="sr-only" htmlFor="weight-input">{sv ? "Vikt i kilogram" : "Weight in kilograms"}</label>
        <div className="big-input">
          <input
            id="weight-input"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            placeholder="82,4"
            value={value}
            aria-invalid={!!error}
            aria-describedby="weight-help"
            onChange={(e) => {
              setValue(e.target.value);
              setError("");
              setVerify(null);
            }}
          />
          <span>kg</span>
        </div>
        <p id="weight-help" className={error ? "act-error" : "act-hint"} role={error ? "alert" : undefined}>
          {error || (sv ? "Du kan använda komma eller punkt." : "You can use a comma or a point.")}
        </p>
        {verify !== null && (
          <p className="act-verify" role="alert">
            {sv
              ? `Du skrev ${verify} kg. Stämmer det? Tryck Spara igen för att bekräfta.`
              : `You entered ${verify} kg, which is quite different from your last recording. Is that right? Press Save weight again to confirm.`}
          </p>
        )}
        <div className="act-actions">
          <Button size="lg" type="submit" disabled={saving}>
            <Check /> {sv ? "Spara vikt" : "Save weight"}
          </Button>
          <Button size="lg" type="button" variant="ghost" onClick={() => setUnable((x) => !x)} aria-expanded={unable}>
            {sv ? "Jag kan inte väga mig" : "I'm unable to measure my weight"}
          </Button>
        </div>
        {unable && (
          <div className="act-choices" role="group" aria-label={sv ? "Orsak" : "Reason"}>
            {UNABLE.map((r) => (
              <Button key={r} type="button" size="lg" variant="outline" onClick={() => cantMeasure(r)}>
                {r === "I need assistance" && <Phone />} {r}
              </Button>
            ))}
          </div>
        )}
      </form>
    );
  }

  if (kind === "bp") {
    return (
      <form className="act-screen" onSubmit={(e) => { e.preventDefault(); saveBp(); }}>
        {header(sv ? "Ditt blodtryck idag" : "Your blood pressure today", instruction)}
        <div className="bp-inputs">
          <label>
            <span>{sv ? "Övre (systoliskt)" : "Top number (systolic)"}</span>
            <input inputMode="numeric" autoFocus placeholder="128" value={sys} onChange={(e) => { setSys(e.target.value); setError(""); }} />
          </label>
          <span className="bp-slash" aria-hidden>/</span>
          <label>
            <span>{sv ? "Nedre (diastoliskt)" : "Bottom number (diastolic)"}</span>
            <input inputMode="numeric" placeholder="78" value={dia} onChange={(e) => { setDia(e.target.value); setError(""); }} />
          </label>
          <span className="bp-unit">mmHg</span>
        </div>
        <p className={error ? "act-error" : "act-hint"} role={error ? "alert" : undefined}>
          {error || (sv ? "Ingen gräns finns i din plan; vårdteamet granskar värdena." : "Your care team reviews these values.")}
        </p>
        <div className="act-actions">
          <Button size="lg" type="submit" disabled={saving}><Check /> {sv ? "Spara blodtryck" : "Save blood pressure"}</Button>
          <Button size="lg" type="button" variant="ghost" onClick={() => setUnable((x) => !x)} aria-expanded={unable}>
            {sv ? "Jag kan inte mäta idag" : "I'm unable to measure today"}
          </Button>
        </div>
        {unable && (
          <div className="act-choices">
            {UNABLE.map((r) => (
              <Button key={r} type="button" size="lg" variant="outline" onClick={() => cantMeasure(r.replace("a scale", "a monitor"))}>
                {r.replace("a scale", "a monitor")}
              </Button>
            ))}
          </div>
        )}
      </form>
    );
  }

  if (kind === "medication") {
    return (
      <div className="act-screen">
        {header(title, instruction)}
        <div className="act-source">
          <span>{sv ? "Från din utskrivningsplan" : "From your discharge plan"}</span>
          <p>{activity.source}</p>
          <small>{activity.time} · {sv ? "Självrapporterat" : "Self-reported, not independently verified"}</small>
        </div>
        <div className="act-choices">
          <Button size="lg" onClick={() => respond("completed", "Taken as prescribed")}><Check /> {sv ? "Tagen enligt ordination" : "Taken as prescribed"}</Button>
          <Button size="lg" variant="outline" onClick={() => respond("missed", "Not taken")}>{sv ? "Inte tagen" : "Not taken"}</Button>
          <Button size="lg" variant="outline" onClick={() => respond("help", "I need help")}><Phone /> {sv ? "Jag behöver hjälp" : "I need help"}</Button>
        </div>
        <p className="act-hint">
          {sv ? "Ta aldrig en extra dos. Kontakta ditt vårdteam om du är osäker." : "Never take an extra dose. If you're unsure, contact your care team."}
        </p>
      </div>
    );
  }

  if (kind === "exercise") {
    return (
      <div className="act-screen">
        {header(title, instruction)}
        <div className="act-choices">
          <Button size="lg" onClick={() => respond("completed", "Completed")}><Check /> {sv ? "Klar" : "Completed"}</Button>
          <Button size="lg" variant="outline" onClick={() => respond("partial", "Partially completed")}>{sv ? "Delvis" : "Partially completed"}</Button>
          <Button size="lg" variant="outline" onClick={() => respond("missed", "Unable to complete")}>{sv ? "Kunde inte" : "Unable to complete"}</Button>
          <Button size="lg" variant="outline" onClick={() => respond("help", "I need help")}><Phone /> {sv ? "Jag behöver hjälp" : "I need help"}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="act-screen">
      {header(title, instruction)}
      <div className="act-source">
        <span>{sv ? "Status" : "Status"}</span>
        <p>{activity.time}</p>
        <small>{sv ? "Simulerad bokning — bekräftas av vårdteamet." : "Simulated booking — your care team confirms the date, time and place."}</small>
      </div>
      <div className="act-actions">
        <Button size="lg" onClick={onBack}>{sv ? "Tillbaka till dagens plan" : "Back to today's plan"}</Button>
      </div>
    </div>
  );
}

