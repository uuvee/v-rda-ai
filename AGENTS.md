<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application rules

- Keep the patient and clinician interfaces on one browser-safe shared store, with deterministic safety rules separated from simulated extraction, so demo actions stay connected.
- Persist synthetic sessions through server functions using hashed private session capabilities and a service-only table; these are isolated demonstrations, not clinical accounts or clinician authorization.
- Keep every named clinician workspace on its own TanStack content route with unique metadata, so navigation, SSR and page previews stay consistent.
- Keep AI explicitly simulated until a validated server-side model integration is added; unfamiliar source notes require review and must not inherit seed clinical thresholds.
- Clinician overview metrics filter the patient queue via props on PatientTable; priorities are derived only from recorded alerts and draft plans so the section never invents clinical advice.
- Live Demo (components/vaarda/demo.tsx) owns its own layout and derives its event feed only from recorded shared state, never from timers or invented events.
- Patient engagement (progress, journey, streaks, achievements) lives in src/lib/engagement.ts as pure functions of shared state, rewards participation only, never resets on missed days, and is switchable off via State.gamification; keeps encouragement from implying clinical improvement.
- Adaptive suggestions only change comfort settings (language style, text size, voice, reminder); engagement data shown to clinicians and in the brief is labelled participation-only and never feeds risk or priority.
- Patient activities open one screen each (components/vaarda/activity.tsx): the input or response saves straight to the shared store via recordWeight / recordBloodPressure / respond / unableToMeasure, which complete the activity only on a real save; corrections keep history; no confirmation screens.
- Programme length comes from PROGRAMME_DAYS in src/lib/vaarda.ts so patient, clinician and demo stay in step.
