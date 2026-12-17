# Synthea patient profiles

Four of the five demo patients (Lani Durgan, Merle Kohler, Karine Wolff, Darius Krajcik) are built from profiles generated with [Synthea](https://synthetichealth.github.io/synthea/), MITRE's open-source synthetic patient generator. Synthea's software is Apache-2.0 licensed and its synthetic output is public domain. **None of these are real people.**

## What comes from Synthea and what is scripted

| From Synthea | Scripted for the demo |
|---|---|
| Name, age, sex, town | Day in the 14-day programme, discharge date, assigned clinician |
| Active conditions, including the heart failure diagnosis and its date | Daily home weights after discharge (Synthea baseline weight + small offsets) |
| Medication list, as generated | Check-ins, patient quotes, alerts and status |
| Latest ejection fraction (or NT-proBNP when no ejection fraction was recorded before discharge) and last clinic weight | |

The HFrEF / HFmrEF / HFpEF label is derived from the Synthea ejection fraction using the ESC 2021 cut-offs (≤40%, 41-49%, ≥50%). Synthea's medication lists can contain overlapping drugs (for example two doses of the same statin); they are shown as generated.

Mr. Lindqvist, the guided-demo patient, is hand-written and unchanged.

## Reproduce

Requires Java 17+.

```sh
curl -LO https://github.com/synthetichealth/synthea/releases/download/master-branch-latest/synthea-with-dependencies.jar
java -jar synthea-with-dependencies.jar -s 2026 -cs 2026 -p 1000 -a 65-90 -r 20261128 \
  --generate.append_numbers_to_person_names=false \
  --exporter.fhir.export=false --exporter.csv.export=true \
  --exporter.baseDirectory=./output Massachusetts
python3 extract_heart_failure.py ./output/csv cohort.json
```

This produced 151 people with heart failure, 15 of them alive at the reference date. Four were chosen to match the demo's scenarios: a stable patient with preserved ejection fraction (Lani Durgan), reduced ejection fraction for the breathlessness alert (Merle Kohler), mid-range ejection fraction for the missed check-ins (Karine Wolff) and a new diagnosis with 13 medicines for the medication-confusion alert (Darius Krajcik). Their fields are in `src/lib/synthea-cohort.ts`. Synthea's `master-branch-latest` release changes over time, so a later download may generate different people from the same seed.
