import { useState, useEffect } from "react";
import {
  Home,
  ClipboardList,
  HeartPulse,
  MessageCircle,
  ChartNoAxesCombined,
  Settings,
  Scale,
  Pill,
  Activity,
  Phone,
  Volume2,
  Mic,
  Sparkles,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Bell,
  Check,
  Gauge,
  Footprints,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { actions, useVaarda, t, DEMO_MESSAGE, PROGRAMME_DAYS, parseMeasurement, type Lang } from "@/lib/vaarda";
import { ActivityScreen, kindOf } from "./activity";
import { Modal, Empty, WeightChart } from "./common";
import { DailyProgressCard, JourneyPath, Achievements, WeekCalendar, Suggestions, UpcomingMilestones } from "./engagement";
import type { SuggestionAction } from "@/lib/engagement";
import { toast } from "sonner";

export function PatientPortal({ live = false }: { live?: boolean }) {
  const s = useVaarda();
  const [tab, setTab] = useState("today");
  const [prefs, setPrefs] = useState(false);
  const [day, setDay] = useState(3);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reminder, setReminder] = useState("18:00");
  const p = s.patients.find((p) => p.id === "erik");
  const plan = s.plans["erik"]?.status === "approved" ? s.plans["erik"] : undefined;
  const lang = s.lang;
  const [text, setText] = useState("");
  const [weight, setWeight] = useState("");
  const [bp, setBp] = useState("");
  const [symptoms, setSymptoms] = useState<Record<string, string>>({});
  const [response, setResponse] = useState<{ status: string; instructions: string[] } | null>(null);
  const [recording, setRecording] = useState(false);
  const [chat, setChat] = useState<string[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  useEffect(() => {
    setVoiceAvailable("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  }, []);
  const speak = (str: string) => {
    if (!("speechSynthesis" in window)) {
      toast.info("Speech playback is unavailable. Text remains available.");
      return;
    }
    const speech = new SpeechSynthesisUtterance(str);
    speech.lang =
      lang === "sv" ? "sv-SE" : lang === "ar" ? "ar-SA" : lang === "ur" ? "ur-PK" : "en-GB";
    window.speechSynthesis.speak(speech);
  };
  const startVoice = () => {
    type SpeechRecognitionLike = {
      lang: string;
      continuous: boolean;
      start(): void;
      onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
    };
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) {
      toast.info("Voice input is unavailable in this browser. Please type your response.");
      return;
    }
    const r = new Recognition();
    r.lang = lang === "sv" ? "sv-SE" : "en-GB";
    r.continuous = false;
    r.onresult = (e) => {
      const v = e.results[0]?.[0]?.transcript;
      if (v) setText((x) => `${x} ${v}`.trim());
    };
    r.onend = () => setRecording(false);
    r.onerror = () => {
      setRecording(false);
      toast.info("Microphone unavailable. Please type your response.");
    };
    setRecording(true);
    r.start();
  };
  const gamify = s.gamification !== false;
  if (!p) return null;
  const acts = plan?.activities.filter((a) => a.day === 1 || a.day === day) ?? [];
  const done = acts.filter((a) => a.state === "completed").length;
  const hour = (x: string) => {
    const m = /^(\d{2}):/.exec(x);
    if (m) return Number(m[1]);
    return x === "Morning" ? 8 : 20;
  };
  const next = [...acts]
    .filter((a) => a.state === "pending")
    .sort((x, y) => hour(x.time) - hour(y.time))[0];
  const open = (a: { id: string; category: string; title: string }) => {
    if (kindOf(a) === "checkin") {
      setOpenId(null);
      setTab("checkin");
    } else setOpenId(a.id);
  };
  const opened = acts.find((a) => a.id === openId);
  const after = opened
    ? [...acts]
        .filter((a) => a.state === "pending" && a.id !== opened.id)
        .sort((x, y) => hour(x.time) - hour(y.time))[0]
    : undefined;
  const startLabel = (a: { category: string; title: string }) => {
    const k = kindOf(a);
    const sv = lang === "sv";
    if (k === "weight") return sv ? "Registrera vikt" : "Record weight";
    if (k === "bp") return sv ? "Registrera blodtryck" : "Record blood pressure";
    if (k === "medication") return sv ? "Registrera läkemedel" : "Record medication";
    if (k === "checkin") return sv ? "Starta avstämning" : "Start check-in";
    if (k === "exercise") return sv ? "Registrera aktivitet" : "Record activity";
    return sv ? "Visa detaljer" : "View details";
  };
  const groupLabels =
    lang === "sv" ? ["Morgon", "Eftermiddag", "Kväll"] : ["Morning", "Afternoon", "Evening"];
  const groups = [
    [groupLabels[0], acts.filter((a) => hour(a.time) < 12)],
    [groupLabels[1], acts.filter((a) => hour(a.time) >= 12 && hour(a.time) < 17)],
    [groupLabels[2], acts.filter((a) => hour(a.time) >= 17)],
  ] as const;
  const submit = () => {
    if (!plan) {
      toast.info("A clinician must approve your care plan before this demonstration check-in.");
      return;
    }
    const structured = Object.entries(symptoms)
      .filter(([, v]) => v !== "none" && v !== "")
      .map(([k, v]) => `${k}: ${v}`)
      .join("; ");
    const original = text.trim();
    const info = original;
    const result = actions.checkIn(
      info,
      weight ? Number(weight) : undefined,
      symptoms,
      bp || undefined,
    );
    setResponse({ status: result.status, instructions: result.hits.map((r) => r.instruction) });
    if (bp)
      toast.info(
        "Blood pressure recorded as patient-reported information; no thresholds in this plan.",
      );
    toast.success(
      lang === "sv"
        ? "Din avstämning har skickats till vårdteamet"
        : "Your check-in was shared with your care team",
    );
  };
  const onSuggestion = (a: SuggestionAction) => {
    if (a === "simple") actions.prefs({ simple: true });
    else if (a === "largeText") actions.prefs({ largeText: true });
    else if (a === "voice") actions.prefs({ channel: "voice" });
    else if (a === "reminder") setPrefs(true);
    else toast.info("Simulated call to the HF nurse line (08:00-16:00).");
  };
  const patientNav = [
    { key: "today", label: "today", Icon: Home },
    { key: "plan", label: "plan", Icon: ClipboardList },
    { key: "checkin", label: "checkin", Icon: HeartPulse },
    { key: "messages", label: "messages", Icon: MessageCircle },
    { key: "progress", label: "progress", Icon: ChartNoAxesCombined },
  ];
  return (
    <div
      className={`patient-shell ${s.largeText ? "large-text" : ""} ${s.contrast ? "high-contrast" : ""}`}
      dir={lang === "ar" || lang === "ur" ? "rtl" : "ltr"}
    >
      <div className="flex items-center justify-between mb-5">
        <span className="recovery-day mb-0">
          <HeartPulse className="size-4" />
          {t(lang, "day")} {p.day} {t(lang, "of")} {PROGRAMME_DAYS}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Patient settings"
          onClick={() => setPrefs(true)}
        >
          <Settings />
        </Button>
      </div>
      {tab === "today" && opened && (
        <ActivityScreen
          key={opened.id}
          activity={opened}
          lang={lang}
          title={translateActivity(lang, opened.title)}
          speak={speak}
          gamify={gamify}
          lastWeight={p.weights.at(-1)}
          hasNext={!!after}
          onNext={() => (after ? open(after) : setOpenId(null))}
          onBack={() => setOpenId(null)}
        />
      )}
      {tab === "today" && !opened && (
        <>
          <div className="patient-greeting">
            <h1>{t(lang, "morning")}, Mr. Lindqvist.</h1>
            <p>{t(lang, "step")}</p>
          </div>
          <div className="journey">
            <div
              className="journey-ring"
              style={{ ["--pct" as string]: `${(p.day / PROGRAMME_DAYS) * 100}%` }}
              aria-hidden="true"
            >
              <span>{p.day}</span>
            </div>
            <div>
              <strong>
                {lang === "sv"
                  ? `Dag ${p.day} av din ${PROGRAMME_DAYS}-dagars återhämtning`
                  : `Day ${p.day} of your ${PROGRAMME_DAYS}-day recovery plan`}
              </strong>
              <p>
                {plan
                  ? lang === "sv"
                    ? `${done} av ${acts.length} aktiviteter klara idag`
                    : `${done} of ${acts.length} activities done today`
                  : lang === "sv"
                    ? "Din plan granskas av vårdteamet"
                    : "Your care team is reviewing your plan"}
              </p>
            </div>
          </div>
          {!plan ? (
            <div className="awaiting">
              <div className="awaiting-icon">
                <HeartPulse />
              </div>
              <h2>
                {lang === "sv"
                  ? "Din personliga återhämtningsplan förbereds."
                  : "Your personalised recovery plan is being prepared."}
              </h2>
              <p>
                {lang === "sv"
                  ? "Ditt vårdteam granskar dina instruktioner. När de är godkända visas dina dagliga aktiviteter här."
                  : "Your care team is reviewing your instructions. Once approved, your daily recovery activities will appear here."}
              </p>
              <ol className="awaiting-steps">
                <li className="done">
                  <Check />{" "}
                  {lang === "sv"
                    ? "Utskrivningsinstruktioner mottagna"
                    : "Discharge instructions received"}
                </li>
                <li className="current">
                  <span />{" "}
                  {lang === "sv" ? "Vårdteamet granskar din plan" : "Care team reviewing your plan"}
                </li>
                <li>
                  <span />{" "}
                  {lang === "sv" ? "Din återhämtning börjar" : "Your recovery journey begins"}
                </li>
              </ol>
              <Button variant="outline" asChild>
                <a
                  href="tel:+46000000000"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info("Simulated call to the HF nurse line (08:00-16:00).");
                  }}
                >
                  <Phone /> {lang === "sv" ? "Kontakta vårdteamet" : "Contact your care team"}
                </a>
              </Button>
            </div>
          ) : (
            <>
              {next ? (
                <section className="next-step" aria-labelledby="next-step-title">
                  <span className="next-eyebrow">
                    <Sparkles /> {lang === "sv" ? "Ditt nästa steg" : "Your next step"}
                  </span>
                  <div className="next-main">
                    <div className="next-icon">{iconFor(next)}</div>
                    <div className="min-w-0">
                      <small>{next.time}</small>
                      <h2 id="next-step-title">{translateActivity(lang, next.title)}</h2>
                    </div>
                  </div>
                  <p>{s.simple ? next.explanation.split(".")[0] : next.explanation}</p>
                  <div className="next-actions">
                    <Button size="lg" onClick={() => open(next)}>
                      <ChevronRight /> {startLabel(next)}
                    </Button>
                    <Button size="lg" variant="secondary" onClick={() => speak(next.explanation)}>
                      <Volume2 /> {lang === "sv" ? "Lyssna" : "Listen"}
                    </Button>
                    <Button
                      size="lg"
                      variant="ghost"
                      onClick={() => actions.respond(next.id, "help", "I need help")}
                    >
                      {t(lang, "help")}
                    </Button>
                  </div>
                </section>
              ) : (
                <section className="next-step calm">
                  <span className="next-eyebrow">
                    <Check /> {lang === "sv" ? "Allt klart för idag" : "All done for today"}
                  </span>
                  <p>
                    {lang === "sv"
                      ? "Bra jobbat. Vila och hör av dig om något känns annorlunda."
                      : "Well done. Rest, and tell us if anything feels different."}
                  </p>
                </section>
              )}
              {gamify && <DailyProgressCard s={s} activities={acts} />}
              <div className="section-heading">
                <h2>{lang === "sv" ? "Idag" : "Today"}</h2>
                <span className="approved-tag">
                  <Check className="size-3" /> Clinician-approved
                </span>
              </div>
              <div className="timeline">
                {groups.map(([label, items]) =>
                  items.length ? (
                    <div className="timeline-group" key={label}>
                      <div className="timeline-label">{label}</div>
                      {items.map((a) => (
                        <div className={`timeline-item ${a.state}`} key={a.id}>
                          <div className="timeline-dot">
                            {a.state === "completed" ? <Check /> : iconFor(a)}
                          </div>
                          <div className="activity-body">
                            <small>
                              {a.time} · {a.category}
                            </small>
                            <h3>{translateActivity(lang, a.title)}</h3>
                            {a.state !== "completed" && (
                              <details>
                                <summary>
                                  {t(lang, "why")} /{" "}
                                  {lang === "sv" ? "Instruktion" : "Instructions"}
                                </summary>
                                <p>{s.simple ? a.explanation.split(".")[0] : a.explanation}</p>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => speak(a.explanation)}
                                >
                                  <Volume2 /> {lang === "sv" ? "Lyssna" : "Listen"}
                                </Button>
                              </details>
                            )}
                            {a.category === "Medication" && a.state !== "completed" && (
                              <p className="text-xs text-muted-foreground">
                                {lang === "sv"
                                  ? "Självrapporterat, inte verifierat."
                                  : "Patient-reported, not independently verified."}
                              </p>
                            )}
                          </div>
                          {a.state === "pending" ? (
                            <Button size="sm" variant="secondary" onClick={() => open(a)}>
                              {startLabel(a)}
                            </Button>
                          ) : (
                            <button className={`state-chip ${a.state}`} onClick={() => open(a)}>
                              {a.record?.kind === "weight" || a.record?.kind === "bp"
                                ? a.record.value
                                : t(lang, a.state === "partial" ? "partial" : a.state)}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null,
                )}
              </div>
              <Button className="w-full mt-5" size="lg" onClick={() => setTab("checkin")}>
                <HeartPulse />
                {lang === "sv" ? "Gör din dagliga avstämning" : "Complete your daily check-in"}
              </Button>
            </>
          )}
          {gamify && plan && <JourneyPath day={p.day} />}
          {gamify && plan && <Achievements s={s} />}
          <div className="patient-section">
            <h2>{lang === "sv" ? "Nästa besök" : "Next appointments"}</h2>
            {s.appointments
              .filter((a) => a.status !== "completed")
              .map((a) => (
                <div className="appointment-row px-0" key={a.id}>
                  <CalendarDays className="size-5 text-primary" />
                  <div>
                    <h3>{a.type}</h3>
                    <p>{a.when}</p>
                  </div>
                </div>
              ))}
          </div>
        </>
      )}
      {tab === "plan" && (
        <>
          <h1>{t(lang, "plan")}</h1>
          <p className="text-xs text-muted-foreground mt-3">
            {plan ? `Version ${plan.version} · ${plan.approvedBy}` : t(lang, "notYet")}
          </p>
          <div className="flex justify-between items-center mt-6">
            <Button
              size="icon"
              variant="outline"
              onClick={() => setDay(Math.max(1, day - 7))}
              aria-label="Previous week"
            >
              <ChevronLeft />
            </Button>
            <h3>{lang === "sv" ? `Din ${PROGRAMME_DAYS}-dagarsplan` : `Your ${PROGRAMME_DAYS}-day plan`}</h3>
            <Button
              size="icon"
              variant="outline"
              onClick={() => setDay(Math.min(PROGRAMME_DAYS, day + 7))}
              aria-label="Next week"
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="day-strip">
            {Array.from(
              { length: Math.min(7, PROGRAMME_DAYS - Math.floor((day - 1) / 7) * 7) },
              (_, i) => Math.floor((day - 1) / 7) * 7 + i + 1,
            ).map((d) => (
              <Button
                variant="outline"
                key={d}
                className={day === d ? "selected" : ""}
                onClick={() => setDay(d)}
              >
                {d}
              </Button>
            ))}
          </div>
          <h2>
            {t(lang, "day")} {day}
          </h2>
          {acts.map((a) => (
            <div key={a.id} className="patient-activity">
              <div className="activity-icon">
                <ClipboardList />
              </div>
              <div className="activity-body">
                <small>
                  {a.time} · {a.frequency}
                </small>
                <h3>{translateActivity(lang, a.title)}</h3>
                <p>{a.explanation}</p>
                <p>
                  {day === p.day
                    ? a.state
                    : day > p.day
                      ? "Upcoming"
                      : "Historical completion not recorded"}
                </p>
              </div>
            </div>
          ))}
          {!plan && <Empty title="No approved plan yet" />}
        </>
      )}
      {tab === "checkin" && (
        <>
          <h1>{t(lang, "checkin")}</h1>
          <p className="text-muted-foreground text-xs mt-3">
            {lang === "sv"
              ? "Ditt vårdteam vill höra hur du mår."
              : "Your care team would like to hear how you're feeling."}
          </p>
          <form
            className="patient-form"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="form-grid">
              {!plan?.activities.some((x) => kindOf(x) === "weight") && (
              <div className="field">
                <label htmlFor="weight">{t(lang, "weight")}</label>
                <input
                  id="weight"
                  type="number"
                  min="1"
                  max="400"
                  step="0.1"
                  placeholder="82.2"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>
              )}
              {plan?.activities.some((a) => a.title.includes("blood pressure")) && (
                <div className="field">
                  <label htmlFor="bp">{lang === "sv" ? "Blodtryck" : "Blood pressure"}</label>
                  <input
                    id="bp"
                    placeholder="120/80"
                    pattern="[0-9]{2,3}/[0-9]{2,3}"
                    value={bp}
                    onChange={(e) => setBp(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="symptom-grid">
              {[
                "Breathlessness",
                "Fatigue",
                "Ankle swelling",
                "Dizziness",
                "Medication difficulties",
                "General well-being",
              ].map((key) => (
                <div className="field" key={key}>
                  <label>{translateSymptom(lang, key)}</label>
                  <select
                    aria-label={key}
                    value={symptoms[key] ?? ""}
                    onChange={(e) => setSymptoms((x) => ({ ...x, [key]: e.target.value }))}
                  >
                    <option value="">{lang === "sv" ? "Välj" : "Select"}</option>
                    <option value="none">
                      {lang === "sv" ? "Ingen / som vanligt" : "None / as usual"}
                    </option>
                    <option value={"New difficulty"}>
                      {lang === "sv" ? "Nytt eller värre" : "New or worse"}
                    </option>
                    {key === "Breathlessness" && (
                      <option value="breathless at rest">
                        {lang === "sv" ? "Andfådd i vila" : "Breathless at rest"}
                      </option>
                    )}
                  </select>
                </div>
              ))}
            </div>
            <div className="field">
              <label htmlFor="checkin-message">{t(lang, "feel")}</label>
              <textarea
                id="checkin-message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={lang === "sv" ? "Berätta med egna ord…" : "Tell us in your own words…"}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={startVoice}
                  disabled={recording || !voiceAvailable}
                >
                  <Mic />{" "}
                  {recording ? "Listening…" : lang === "sv" ? "Röstinmatning" : "Voice input"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => setText(DEMO_MESSAGE)}
                >
                  <Sparkles /> {lang === "sv" ? "Använd demosvar" : "Use demo response"}
                </Button>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={
                !plan || (!text.trim() && !weight && !Object.values(symptoms).some(Boolean))
              }
            >
              <HeartPulse />
              {t(lang, "submit")}
            </Button>
          </form>
          {response && (
            <div role="alert" className={`response ${response.status}`}>
              <h3>
                {response.status === "red"
                  ? lang === "sv"
                    ? "Brådskande - ring 112 nu"
                    : "Urgent - call 112 now"
                  : response.status === "amber"
                    ? lang === "sv"
                      ? "Kontakta ditt vårdteam idag"
                      : "Please contact your care team today"
                    : response.status === "grey"
                      ? "Clinical review needed - insufficient information"
                      : lang === "sv"
                        ? "Tack för din avstämning"
                        : "Thank you for checking in"}
              </h3>
              {response.instructions.map((x) => (
                <p key={x}>{x}</p>
              ))}
              {!response.instructions.length && response.status === "grey" && (
                <p>
                  There is not enough information to apply an approved rule. Please contact your
                  care team for review. If you have severe symptoms, call 112.
                </p>
              )}
              {!response.instructions.length && response.status !== "grey" && (
                <p>
                  {lang === "sv"
                    ? "Ingen godkänd regel utlöstes av tillgänglig information. Fortsätt dina planerade uppföljningar."
                    : "No approved rule was triggered by the available information. Keep your scheduled follow-ups. This does not mean medical care is unnecessary."}
                </p>
              )}
              <blockquote className="quote">“{text}”</blockquote>
              <small>
                Original statement preserved · simulated symptom extraction · patient-reported
              </small>
            </div>
          )}
        </>
      )}
      {tab === "messages" && (
        <>
          <h1>{t(lang, "messages")}</h1>
          <div className="notice mt-5">
            {lang === "sv"
              ? "Simulerade meddelanden - inga SMS eller samtal skickas."
              : "Simulated communications - no real SMS or calls are sent."}
          </div>
          <div className="view-switch mt-5">
            {(["app", "sms", "voice"] as const).map((ch) => (
              <Button
                key={ch}
                variant="ghost"
                className={s.channel === ch ? "selected" : ""}
                onClick={() => {
                  actions.prefs({ channel: ch });
                  setChat([]);
                }}
              >
                {ch === "app" ? "App" : ch === "sms" ? "SMS" : "Voice"}
              </Button>
            ))}
          </div>
          <div className="chat-bubble">
            <strong>
              vårda AI · {s.channel === "voice" ? "Simulated voice" : "Simulated message"}
            </strong>
            <p>
              {lang === "sv"
                ? "God morgon, herr Lindqvist. Vad väger du idag? Svara med din vikt i kg."
                : "Good morning, Mr. Lindqvist. What's your weight today? Reply with your weight in kg."}
            </p>
          </div>
          {chat.map((m, i) => (
            <div className={`chat-bubble ${i % 2 === 0 ? "reply" : ""}`} key={i}>
              {m}
            </div>
          ))}
          <div className="flex gap-2">
            <input
              aria-label="Simulated message response"
              className="flex-1"
              placeholder="82.4"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <Button
              size="icon"
              aria-label="Send simulated response"
              onClick={() => {
                if (!chatInput.trim()) return;
                const value = parseMeasurement(chatInput);
                const weightAct = plan?.activities.find((x) => kindOf(x) === "weight");
                let reply = "Please reply with your weight in kg, for example 82.4.";
                if (value !== null && !plan)
                  reply = "An approved plan is required before recording measurements.";
                else if (value !== null && weightAct) {
                  const res = actions.recordWeight(weightAct.id, value);
                  reply = !res
                    ? `${value} kg doesn't look right. Please check the number and send it again.`
                    : res.hits.length
                      ? res.hits.map((h) => h.instruction).join(" ")
                      : `Weight recorded: ${value} kg. Thank you - your care team can see it.`;
                }
                setChat([...chat, chatInput, reply]);
                if (s.channel === "voice") speak(reply);
                setChatInput("");
              }}
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="patient-section">
            <h2>{lang === "sv" ? "Ditt vårdteam" : "Your care team"}</h2>
            <p className="text-xs text-muted-foreground mt-3">
              Dr Sara Holm · HF nurse line · 08:00-16:00
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              Non-emergency advice: 1177. Emergency: 112.
            </p>
          </div>
        </>
      )}
      {tab === "progress" && (
        <>
          <h1>{t(lang, "progress")}</h1>
          {gamify && plan && (
            <>
              <DailyProgressCard s={s} activities={acts} />
              <WeekCalendar s={s} day={p.day} />
              <JourneyPath day={p.day} />
              <UpcomingMilestones day={p.day} />
              <Achievements s={s} />
            </>
          )}
          <Suggestions s={s} onAction={onSuggestion} />
          <h2 className="mt-8">{lang === "sv" ? "Dina mätningar" : "Your measurements"}</h2>
          <p className="engage-note">Kept separate from encouragement. Your care team reviews these.</p>
          <div className="recovery-progress">
            <div className="progress-top">
              <span>
                {lang === "sv" ? "Registrerade aktiviteter" : "Recorded activity completion"}
              </span>
              <strong>{p.completion}%</strong>
            </div>
            <progress value={p.completion} max={100} />
          </div>
          <h2>{lang === "sv" ? "Vikt över tid" : "Weight over time"}</h2>
          <WeightChart patient={p} />
          <div className="patient-section">
            <h2>{lang === "sv" ? "Din historik" : "Your reporting history"}</h2>
            {s.checkIns.map((c) => (
              <div className="source-note" key={c.id}>
                <p>{new Date(c.at).toLocaleString()}</p>
                <blockquote className="quote">{c.text}</blockquote>
                <p>{c.signals.join("; ")}</p>
              </div>
            ))}
            {!s.checkIns.length && (
              <p className="text-xs text-muted-foreground mt-4">No check-ins recorded yet.</p>
            )}
          </div>
        </>
      )}
      <div className="patient-safety">
        <Button variant="outline" className="w-full" asChild>
          <a href="tel:112">
            <Phone />
            {t(lang, "emergency")}
          </a>
        </Button>
        <p>{t(lang, "disclaimer")}</p>
        <p>Synthetic Demo Data · Clinical translations require validation.</p>
      </div>
      <nav className="patient-nav" aria-label="Patient navigation">
        {patientNav.map(({ key, label, Icon }) => (
          <Button
            key={key}
            variant="ghost"
            className={`nav-item ${tab === key ? "selected" : ""}`}
            onClick={() => setTab(key)}
          >
            <Icon />
            {t(lang, label)}
          </Button>
        ))}
      </nav>
      {prefs && (
        <Modal
          title={lang === "sv" ? "Dina inställningar" : "Your preferences"}
          onClose={() => setPrefs(false)}
        >
          <div className="stack">
            <div className="field">
              <label>Language / Språk</label>
              <select
                aria-label="Patient language"
                value={lang}
                onChange={(e) => actions.prefs({ lang: e.target.value as Lang })}
              >
                <option value="en">English</option>
                <option value="sv">Svenska</option>
                <option value="ar">العربية · RTL layout demo, English clinical text</option>
                <option value="ur">اردو · RTL layout demo, English clinical text</option>
              </select>
            </div>
            {[
              { key: "largeText" as const, name: lang === "sv" ? "Stor text" : "Large text" },
              { key: "contrast" as const, name: lang === "sv" ? "Hög kontrast" : "High contrast" },
              { key: "simple" as const, name: lang === "sv" ? "Enkelt språk" : "Simple language" },
            ].map(({ key, name }) => (
              <label className="prefs" key={key}>
                {name}
                <input
                  type="checkbox"
                  checked={s[key]}
                  onChange={(e) => actions.prefs({ [key]: e.target.checked })}
                />
              </label>
            ))}
            <label className="prefs">
              {lang === "sv" ? "Framsteg, milstolpar och utmärkelser" : "Progress, streaks and achievements"}
              <input
                type="checkbox"
                checked={gamify}
                onChange={(e) => actions.prefs({ gamification: e.target.checked })}
              />
            </label>
            <div className="field">
              <label>Non-clinical check-in reminder</label>
              <input
                type="time"
                aria-label="Reminder time"
                value={reminder}
                onChange={(e) => setReminder(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              onClick={() => {
                toast.success(
                  `Non-clinical reminder set for ${reminder}. Prescribed schedules are unchanged.`,
                );
                setPrefs(false);
              }}
            >
              <Bell /> Save reminder
            </Button>
            <p className="text-muted-foreground text-xs">
              English and Swedish interface switching. Arabic / Urdu demonstrate RTL; clinical
              translations remain planned and need validation.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
function iconFor(a: { category: string; title: string }) {
  const t = a.title.toLowerCase();
  if (a.category === "Medication") return <Pill />;
  if (t.includes("weigh")) return <Scale />;
  if (t.includes("blood pressure")) return <Gauge />;
  if (t.includes("walk")) return <Footprints />;
  if (a.category === "Appointment" || t.includes("follow-up") || t.includes("blood test"))
    return <CalendarDays />;
  if (t.includes("check")) return <HeartPulse />;
  return <Activity />;
}
function translateActivity(lang: Lang, title: string) {
  const sv: Record<string, string> = {
    "Record your morning weight": "Registrera din morgonvikt",
    "Take your prescribed morning medication": "Ta dina ordinerade morgonläkemedel",
    "Record your blood pressure": "Registrera ditt blodtryck",
    "Approved walk": "Din godkända promenad",
    "Daily symptom check-in": "Daglig symtomavstämning",
    "Blood test: kidney function and potassium": "Blodprov: njurfunktion och kalium",
    "HF nurse telephone call": "Telefonsamtal med hjärtsviktssjuksköterska",
  };
  return lang === "sv" ? (sv[title] ?? title) : title;
}
function translateSymptom(lang: Lang, key: string) {
  const sv: Record<string, string> = {
    Breathlessness: "Andfåddhet",
    Fatigue: "Trötthet",
    "Ankle swelling": "Svullna anklar",
    Dizziness: "Yrsel",
    "Medication difficulties": "Läkemedelssvårigheter",
    "General well-being": "Allmänt välbefinnande",
  };
  return lang === "sv" ? (sv[key] ?? key) : key;
}
