# vårda AI

**Care doesn't end at discharge.** A prototype for the first 14 days after a heart failure hospital stay. It turns discharge instructions into a recovery plan that a clinician approves, supports the patient with daily check-ins, and sends patient-reported warning signs back to the care team.

### 🔗 Live demo: **[varda-ai.valerieawobade.workers.dev](https://varda-ai.valerieawobade.workers.dev)**

> [!IMPORTANT]
> **Healthcare prototype: synthetic data only, not for clinical use.**
> vårda AI was built at AI Health Hackathon Stockholm 2026. It is not a certified medical device and has not been clinically validated. Every patient, clinician and clinical note in it is fictional. AI extraction, SMS, voice calls, appointment booking and EHR exchange are **simulated**: no model is called and no messages are sent.

![Clinician overview](docs/screenshots/clinician-overview.png)

---

## The problem

Patients with heart failure have a high risk of readmission in the first weeks after discharge. Instructions are long and written for clinicians. Warning signs such as rapid weight gain or breathlessness when lying flat are easy to miss at home, and care teams often hear about them too late.

## What vårda AI does

| | |
|---|---|
| **Discharge note → recovery plan** | A free-text discharge summary becomes a draft 14-day plan with daily weight, blood pressure, medication and activity tasks. Each task links to the source sentence it came from. |
| **Clinician in control** | Nothing reaches the patient until a clinician has reviewed every flagged item and approved the plan. Thresholds missing from the source note are never invented. |
| **Patient app** | One clear "next step" at a time. Activities take one screen each, with read-aloud, large text, a simple-language mode, Swedish/English, and an "unable to measure" option. |
| **Rule-based escalation** | Check-ins are matched against clinician-approved rules (for example, a 2 kg gain over 3 days is amber and breathlessness at rest is red, with "call 112"). The patient's original words are kept. |
| **Clinician workspace** | Prioritised patient queue, alert queue, follow-up briefs, care plans and appointments for five synthetic patients. Four have profiles generated with [Synthea](https://synthetichealth.github.io/synthea/). |
| **Why it matters** | The Impact page cites published Swedish data: 20.3% of heart failure patients are readmitted within 30 days, and 60.1% of first-year readmissions happen in the first 3 months. |
| **Interoperability** | Structured recovery data can be exported as a synthetic FHIR bundle. |
| **Governance** | STEEEP quality aims and an EU MDR Annex I readiness view that shows openly what evidence is still missing. |

<table>
<tr>
<td width="30%"><img src="docs/screenshots/patient-app.png" alt="Patient app on a phone"><br><sub>Patient app: today's next step</sub></td>
<td><img src="docs/screenshots/discharge-planning.png" alt="Discharge planning"><br><sub>Discharge note → source-linked draft plan awaiting clinician review</sub><br><br>
<img src="docs/screenshots/alerts.png" alt="Alert queue"><br><sub>Alert queue: patient statements routed by approved rules</sub></td>
</tr>
</table>

| Live demo mode | Impact: cited Swedish data |
|---|---|
| ![Live demo](docs/screenshots/live-demo.png) | ![Impact](docs/screenshots/impact.png) |

## Data

| Data | Source | Real or synthetic |
|---|---|---|
| Mr. Lindqvist (guided demo patient) and his discharge note | Written by the team | Synthetic |
| Lani Durgan, Merle Kohler, Karine Wolff, Darius Krajcik: name, age, diagnoses, medicines, ejection fraction or NT-proBNP, clinic weight | Generated with [Synthea](https://synthetichealth.github.io/synthea/) (seed 2026), MITRE's open-source synthetic patient generator; output is public domain | Synthetic, statistically realistic |
| 14-day home readings, check-ins, patient quotes and alerts | Scripted for the demo | Synthetic |
| Readmission and prevalence figures on the Impact page | [Wideqvist et al., ESC Heart Failure 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8006673/); [Zarrinkoub et al., Eur J Heart Fail 2013](https://pubmed.ncbi.nlm.nih.gov/23645498/) | Real published statistics |

Real patient records are not used and cannot legally be published. See [scripts/synthea](scripts/synthea/README.md) to regenerate the Synthea profiles.

## Try the demo in 90 seconds

1. Open the [live demo](https://varda-ai.valerieawobade.workers.dev) and click **Demo guide** (or **Live Demo → Start Demo**).
2. **Discharge Planning → Generate Recovery Plan** for Mr. Lindqvist (74, day 3 of 14).
3. Click **Confirm reviewed** on each flagged item, then **Approve & activate plan**.
4. Switch to **Patient**: record a weight or submit a symptom check-in.
5. Back in **Clinician**, see the escalation in **Alerts**, generate a follow-up brief, and explore the FHIR export under **Interoperability**.

Progress is saved in your own browser only. **Demo guide → Reset Demo** starts again.

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Visitor's browser"]
        UI["React 19 UI<br/>Patient · Clinician · Live Demo"]
        Store["Shared state store<br/>(deterministic safety rules)"]
        LS[("localStorage<br/>synthetic demo state")]
        UI <--> Store <--> LS
    end

    subgraph CF["Cloudflare Workers (free plan)"]
        SSR["TanStack Start SSR<br/>12 routes + server functions"]
        Assets["Static assets"]
    end

    GH["GitHub<br/>uuvee/v-rda-ai"] -- "push to main → auto build & deploy" --> CF
    Lovable["Lovable editor"] <-- "two-way Git sync" --> GH
    Browser <-- HTTPS --> CF
    SSR -. "optional, only if configured" .-> DB[("Supabase Postgres<br/>synthetic_demo_sessions")]
```

- **Rendering:** TanStack Start renders each page on the server for fast first loads and correct page titles, then hydrates in the browser.
- **State:** patient and clinician views share one store in the browser, so an action on one side shows up on the other immediately. The safety and escalation rules are deterministic functions, kept separate from the simulated "AI" extraction.
- **Persistence:** the public demo runs without a database and saves to `localStorage`. If `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set on the server, sessions are also saved to a service-only Postgres table, keyed by a hashed private token (this is how it runs inside Lovable Cloud).
- **Hosting:** Cloudflare Workers free plan. Each push to `main` rebuilds and redeploys automatically.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | [TanStack Start](https://tanstack.com/start) (React 19, TanStack Router, server functions), Vite |
| Language | TypeScript, Zod validation |
| UI | Tailwind CSS 4, shadcn/ui (Radix UI), lucide-react, Recharts |
| Data (optional) | Supabase (Postgres) |
| Testing | Vitest + Testing Library: 31 tests covering safety rules, activity recording, engagement logic and routing |
| Hosting / CI | Cloudflare Workers + Workers Builds, GitHub |
| Built with | [Lovable](https://lovable.dev) |

## Project structure

```
src/
├── routes/                 # One file per page (TanStack file-based routing)
├── components/vaarda/      # App shell, patient app, clinician workspace, live demo, activities
├── lib/vaarda.ts           # Synthetic data, shared store, deterministic safety rules
├── lib/synthea-cohort.ts   # Patient profiles generated with Synthea
├── lib/engagement.ts       # Participation-only progress, streaks and achievements
├── lib/demo-session.functions.ts  # Server functions for optional cloud saving
└── test/                   # Vitest suites
```

## Run locally

Requires [Bun](https://bun.sh) (or Node.js 22+).

```sh
git clone https://github.com/uuvee/v-rda-ai.git
cd v-rda-ai
bun install
bun run dev      # http://localhost:8080
bun run test     # run the test suite
bun run build    # production build for Cloudflare Workers (.output/)
```

No environment variables are needed. Without database credentials the app runs in browser-only mode.

## Deployment

Hosted on **Cloudflare Workers (free plan)** and connected to this repository through Workers Builds:

| Setting | Value |
|---|---|
| Build command | `bun run build` |
| Deploy command | `npx wrangler deploy` |
| Environment variables | none (optional: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` as encrypted secrets) |

Running cost: **$0**. No secret keys are stored in this repository.

## Safety, privacy and limitations

- **Synthetic data only.** All five patients are fictional: Nils Lindqvist was written by the team, and the other four were generated with Synthea. Please don't enter real personal or health information.
- **AI is simulated.** Plan extraction and follow-up briefs come from predefined logic, not a language model. A real model integration would need clinical validation before use.
- **Human oversight.** Plans need clinician approval, and the patient-engagement features reward participation only. They never feed into risk scores or suggest clinical improvement.
- **Not a medical device.** Regulatory work (EU MDR, clinical evidence, risk management, usability validation) has not been done. The governance page lists what would be required.

## Roadmap

See [roadmap.md](roadmap.md). Next steps include a validated server-side AI integration, clinical co-design and usability testing with heart failure nurses and patients, real FHIR/EHR integration in a test environment, and a formal risk-management file.

## Team

Built by **Team 6** at [AI Health Hackathon Stockholm 2026](https://aievents.se/en/events/ai-health-hackathon-stockholm-2026/) (28 November 2026).

- **Valerie Awobade** ([LinkedIn](https://www.linkedin.com/in/valerie-awobade/) · [GitHub](https://github.com/uuvee)): built the application in Lovable, prompt engineering, product design and deployment
- Shakeel J
- Pingying Chen
- Carter Lee
- Junaid

This standalone deployment and its documentation are maintained by Valerie Awobade.

*vårda* is Swedish for "to care for".
