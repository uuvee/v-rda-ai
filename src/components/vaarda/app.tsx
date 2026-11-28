import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  FlaskConical,
  Monitor,
  Smartphone,
  Columns2,
  Bell,
  ChevronDown,
  HelpCircle,
  ShieldCheck,
  Play,
  RotateCcw,
  ChevronRight,
  Check,
  Menu,
  HeartPulse,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  UserRound,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { actions, useVaarda, setState, type State } from "@/lib/vaarda";
import { readDemoSession, saveDemoSession } from "@/lib/demo-session.functions";
import {
  Clinician,
  Planning,
  Interoperability,
  PatientProfile,
  sections,
  type Section,
} from "./clinician";
import { Wordmark, Modal } from "./common";
import { PatientPortal } from "./patient";
import { toast } from "sonner";

export function VaardaApp({
  section = "/",
  mode = "clinician",
}: {
  section?: Section;
  mode?: "clinician" | "patient" | "demo";
}) {
  const s = useVaarda();
  const [mobileNav, setMobileNav] = useState(false);
  const [help, setHelp] = useState(false);
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const [profile, setProfile] = useState(false);
  const [cloud, setCloud] = useState("Connecting");
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("vaarda-sidebar-collapsed") === "1");
  }, []);
  const toggleSidebar = () => {
    setCollapsed((c) => {
      localStorage.setItem("vaarda-sidebar-collapsed", c ? "0" : "1");
      return !c;
    });
  };
  const read = useServerFn(readDemoSession);
  const save = useServerFn(saveDemoSession);
  const [session, setSession] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const stored = localStorage.getItem("vaarda-demo-capability");
    const token = stored ?? crypto.randomUUID();
    if (!stored) localStorage.setItem("vaarda-demo-capability", token);
    setSession(token);
    read({ data: { token } })
      .then((r) => {
        if (cancelled) return;
        if (r.ok && r.state && !localStorage.getItem("vaarda-ai-state-v1")) {
          try {
            const v = JSON.parse(r.state) as State;
            if (v.patients?.length === 5) setState(() => v);
          } catch {
            /* local backup */
          }
        }
        setCloud(r.ok ? "Saved to Cloud" : "Local backup");
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setCloud("Local backup");
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [read]);
  useEffect(() => {
    if (!ready || !session) return;
    const timer = window.setTimeout(() => {
      save({ data: { token: session, state: JSON.stringify(s) } })
        .then((r) => setCloud(r.ok ? "Saved to Cloud" : "Local backup"))
        .catch(() => setCloud("Local backup"));
    }, 500);
    return () => clearTimeout(timer);
  }, [s, session, ready, save]);
  const demoSteps = [
    "Generate Erik's recovery plan",
    "Review and approve the draft",
    "Complete a recovery activity",
    "Submit the demo symptom check-in",
    "Review the clinical escalation",
    "Generate a follow-up brief",
    "Explore the FHIR JSON export",
    "Care doesn't end at discharge.",
  ];
  const currentDemoSection: Section =
    step < 2
      ? "/discharge-planning"
      : step === 4
        ? "/alerts"
        : step === 5
          ? "/patients"
          : step === 6
            ? "/interoperability"
            : "/";
  const erik = s.patients.find((p) => p.id === "erik");
  const startDemo = () => {
    actions.reset();
    setStep(0);
    setStarted(true);
    toast.info("Synthetic demonstration reset. Start with Erik's discharge note.");
  };
  return (
    <div className={s.contrast ? "high-contrast" : ""}>
      <header className="app-header">
        <Link to="/" className="text-foreground no-underline">
          <Wordmark />
        </Link>
        <div className="view-switch" aria-label="Interface switcher">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={mode === "patient" ? "selected" : ""}
          >
            <Link to="/patient">
              <Smartphone /> Patient
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={mode === "clinician" ? "selected" : ""}
          >
            <Link to="/">
              <Monitor /> Clinician
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className={mode === "demo" ? "selected" : ""}>
            <Link to="/demo">
              <Columns2 /> Live Demo
            </Link>
          </Button>
        </div>
        <div className="header-right">
          <span className="demo-label">
            <FlaskConical /> Synthetic Demo Data
          </span>
          <Button variant="ghost" size="icon" aria-label="Clinical notifications" asChild>
            <Link to="/alerts">
              <Bell />
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger className="profile-trigger" aria-label="Clinician profile">
              <span className="user-avatar">SH</span>
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="text-sm font-semibold">Dr Sara Holm</div>
                <div className="text-xs font-normal text-muted-foreground">
                  HF care team · Demo account
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setHelp(true)}>
                <HelpCircle /> Demo guide
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/governance">
                  <ShieldCheck /> Safety & governance
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <UserRound /> Synthetic demo profile
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <LogOut /> No sign-in in this demo
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            className="mobile-menu"
            variant="ghost"
            size="icon"
            aria-label="Open clinician navigation"
            onClick={() => setMobileNav(true)}
          >
            <Menu />
          </Button>
        </div>
      </header>
      {mode === "demo" && (
        <div className="demo-strip">
          <span className="step-no">{started ? step + 1 : <Play className="size-3" />}</span>
          <div>
            <strong>{started ? demoSteps[step] : "A connected care journey, in 90 seconds"}</strong>
            <small>
              {started
                ? `Step ${step + 1} of 8 · Each action updates the same patient record`
                : "Erik's discharge note → approved plan → patient check-in → clinician review"}
            </small>
          </div>
          <div className="demo-next flex gap-2">
            <Button size="sm" variant="secondary" onClick={startDemo}>
              {started ? <RotateCcw /> : <Play />}
              {started ? "Reset Demo" : "Start Demo"}
            </Button>
            {started && (
              <Button
                size="sm"
                onClick={() => {
                  if (step === 0 && !s.plans["erik"]) {
                    toast.info("Generate a draft first.");
                    return;
                  }
                  if (step === 1 && s.plans["erik"]?.status !== "approved") {
                    toast.info("Review flagged items and approve the plan first.");
                    return;
                  }
                  if (
                    step === 2 &&
                    !s.plans["erik"]?.activities.some((a) => a.state === "completed")
                  ) {
                    toast.info("Complete one patient activity first.");
                    return;
                  }
                  if (step === 3 && !s.checkIns.length) {
                    toast.info("Submit the demo patient check-in first.");
                    return;
                  }
                  if (step === 5 && !s.brief) {
                    toast.info("Generate Erik's follow-up brief first.");
                    return;
                  }
                  setStep(Math.min(7, step + 1));
                }}
              >
                Next <ChevronRight />
              </Button>
            )}
          </div>
        </div>
      )}
      {mode === "clinician" && (
        <div className="shell">
          <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
            {(
              [
                ["Clinical workspace", 0, 5],
                ["Care coordination", 5, 7],
                ["Platform", 7, 10],
              ] as const
            ).map(([caption, from, to]) => (
              <div className="nav-group" key={caption}>
                <div className="nav-caption">{caption}</div>
                <nav aria-label={caption}>
                  {sections.slice(from, to).map(({ path, label, icon: Icon }) => (
                    <Link
                      to={path}
                      key={path}
                      title={collapsed ? label : undefined}
                      aria-label={collapsed ? label : undefined}
                      className={`nav-link ${section === path ? "active" : ""}`}
                    >
                      <Icon />
                      <span className="nav-label">{label}</span>
                      {path === "/alerts" && (
                        <span className="nav-count">
                          {s.alerts.filter((a) => !a.resolved).length}
                        </span>
                      )}
                    </Link>
                  ))}
                </nav>
              </div>
            ))}
            <div className="sidebar-bottom">
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                onClick={() => setHelp(true)}
                aria-label="Demo guide"
              >
                <HelpCircle /> <span className="hide-collapsed">Demo guide</span>
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                onClick={toggleSidebar}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
                <span className="hide-collapsed">Collapse</span>
              </Button>
              <div className="care-note">
                <HeartPulse className="size-4 text-primary" />
                <strong>Connected care. Human decisions.</strong>
                Every recovery journey starts with clinician approval.
                <div className="cloud-dot">{cloud}</div>
              </div>
            </div>
          </aside>
          <Clinician section={section} />
        </div>
      )}
      {mode === "patient" && <PatientPortal />}
      {mode === "demo" &&
        (step === 7 && started ? (
          <main className="workspace py-16">
            <Wordmark />
            <h1 className="mt-10">Care doesn't end at discharge.</h1>
            <p className="max-w-2xl text-muted-foreground leading-8 mt-6">
              We turn clinical instructions into daily actions, patient responses into clinical
              insights, and fragmented follow-up into continuous care.
            </p>
            <Button className="mt-8" onClick={startDemo}>
              <RotateCcw /> Restart the journey
            </Button>
            <div className="notice mt-8">
              Synthetic-data hackathon prototype. No clinical effectiveness or regulatory conformity
              claims.
            </div>
          </main>
        ) : (
          <div className="live-shell">
            <PatientPortal live />
            <div>
              {started && step < 2 ? (
                <main className="workspace">
                  <div className="page-heading">
                    <div>
                      <h1>Discharge planning</h1>
                      <p className="text-muted-foreground mt-2">
                        Erik Andersson · synthetic source note
                      </p>
                    </div>
                  </div>
                  <Planning />
                </main>
              ) : (
                <Clinician section={started ? currentDemoSection : "/"} />
              )}
              {started && step === 5 && erik && (
                <div className="p-6">
                  <Button onClick={() => setProfile(true)}>
                    <HeartPulse /> Open Erik's follow-up brief
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
      {profile && erik && <PatientProfile patient={erik} onClose={() => setProfile(false)} />}
      {mobileNav && (
        <Modal title="Clinician navigation" onClose={() => setMobileNav(false)}>
          {sections.map(({ path, label, icon: Icon }) => (
            <Button asChild variant="ghost" className="w-full justify-start" key={path}>
              <Link to={path} onClick={() => setMobileNav(false)}>
                <Icon />
                {label}
              </Link>
            </Button>
          ))}
        </Modal>
      )}
      {help && (
        <Modal title="Your 90-second demonstration" onClose={() => setHelp(false)}>
          <div className="stack">
            <p>Synthetic data only. Simulated AI, SMS, voice, bookings and EHR exchange.</p>
            {demoSteps.map((x, i) => (
              <p key={x}>
                {i + 1}. {x}
              </p>
            ))}
            <Button asChild>
              <Link to="/demo">
                <Play /> Open Live Demo
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                actions.reset();
                toast.success("Synthetic demonstration reset");
                setHelp(false);
              }}
            >
              <RotateCcw /> Reset Demo
            </Button>
            <p className="text-xs text-muted-foreground">
              No autonomous diagnoses or treatment changes. Draft plans never appear in the patient
              portal.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
