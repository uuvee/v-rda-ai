/**
 * Synthetic patient profiles generated with Synthea (https://synthetichealth.github.io/synthea/).
 * Synthea is open source (Apache-2.0) and its synthetic output is public domain.
 * These are NOT real people. See scripts/synthea/README.md to regenerate.
 *
 * Generation: synthea-with-dependencies.jar (master-branch-latest, Dec 2026),
 *   -s 2026 -cs 2026 -p 1000 -a 65-90 -r 20261128 Massachusetts,
 *   generate.append_numbers_to_person_names=false.
 * Fields below are copied from the generated CSV export (patients, conditions, medications,
 * observations). Active conditions and medications are listed as Synthea produced them.
 * The 14-day post-discharge home readings and alerts in vaarda.ts are scripted, not Synthea output.
 */
export interface SyntheaProfile {
  syntheaId: string;
  sex: "F" | "M";
  city: string;
  heartFailureSince: string;
  /** Latest left ventricular ejection fraction (%) on or before discharge; null if none yet. */
  ejectionFraction: { value: number; date: string } | null;
  /** NT-proBNP (pg/mL) at diagnosis, shown when no ejection fraction is available yet. */
  ntProBnp?: { value: number; date: string };
  /** Last clinic body weight (kg) recorded on or before discharge, and its date. */
  baselineWeight: { value: number; date: string };
  conditions: string[];
  medications: string[];
}

export const SYNTHEA_SOURCE = {
  name: "Synthea synthetic patient generator",
  url: "https://synthetichealth.github.io/synthea/",
  licence: "Software Apache-2.0; synthetic data public domain",
  seed: 2026,
  population: "1,000 synthetic Massachusetts residents aged 65-90; 15 living with heart failure",
} as const;

export const SYNTHEA_PROFILES: Record<"merle" | "darius" | "karine" | "lani", SyntheaProfile> = {
  merle: {
    syntheaId: "Merle Kohler",
    sex: "M",
    city: "Boston, MA",
    heartFailureSince: "2024-03-03",
    ejectionFraction: { value: 18.9, date: "2026-03-13" },
    baselineWeight: { value: 91.1, date: "2026-09-14" },
    conditions: [
      "Chronic congestive heart failure",
      "Acute ST segment elevation myocardial infarction",
      "Anemia",
      "Essential hypertension",
      "Hyperlipidemia",
      "Metabolic syndrome X",
      "Obstructive sleep apnea syndrome",
      "Osteoarthritis of hip",
      "Osteoporosis",
      "Recurrent urinary tract infection",
      "Sleep disorder",
    ],
    medications: [
      "24 HR metoprolol succinate 100 MG Extended Release Oral Tablet",
      "Alendronic acid 10 MG Oral Tablet",
      "Furosemide 40 MG Oral Tablet",
      "Hydrochlorothiazide 25 MG Oral Tablet",
      "Simvastatin 10 MG Oral Tablet",
      "Vitamin B12 5 MG/ML Injectable Solution",
      "amLODIPine 2.5 MG Oral Tablet",
      "aspirin 81 MG Oral Tablet",
      "carvedilol 25 MG Oral Tablet",
      "ferrous sulfate 325 MG Oral Tablet",
      "lisinopril 10 MG Oral Tablet",
      "lisinopril 20 MG Oral Tablet",
      "losartan potassium 50 MG Oral Tablet",
      "simvastatin 40 MG Oral Tablet",
    ],
  },
  darius: {
    syntheaId: "Darius Krajcik",
    sex: "M",
    city: "Boxford, MA",
    heartFailureSince: "2026-11-22",
    ejectionFraction: null,
    ntProBnp: { value: 1925.4, date: "2026-11-22" },
    baselineWeight: { value: 92.4, date: "2026-11-22" },
    conditions: [
      "Chronic congestive heart failure",
      "Alzheimer's disease",
      "Anemia",
      "Carcinoma in situ of prostate",
      "Disorder of kidney due to diabetes mellitus",
      "Essential hypertension",
      "Ischemic heart disease",
      "Loss of teeth",
      "Metabolic syndrome X",
      "Microalbuminuria due to type 2 diabetes mellitus",
      "Neoplasm of prostate",
      "Osteoarthritis of knee",
      "Proteinuria due to type 2 diabetes mellitus",
    ],
    medications: [
      "24 HR metoprolol succinate 100 MG Extended Release Oral Tablet",
      "24 HR tacrolimus 1 MG Extended Release Oral Tablet [Envarsus]",
      "Acetaminophen 325 MG / Oxycodone Hydrochloride 10 MG Oral Tablet [Percocet]",
      "Clopidogrel 75 MG Oral Tablet",
      "Furosemide 40 MG Oral Tablet",
      "Galantamine 4 MG Oral Tablet",
      "Nitroglycerin 0.4 MG/ACTUAT Mucosal Spray",
      "Simvastatin 20 MG Oral Tablet",
      "amLODIPine 2.5 MG Oral Tablet",
      "carvedilol 25 MG Oral Tablet",
      "insulin isophane human 70 UNT/ML / insulin regular human 30 UNT/ML Injectable Suspension [Humulin]",
      "lisinopril 10 MG Oral Tablet",
      "losartan potassium 50 MG Oral Tablet",
    ],
  },
  karine: {
    syntheaId: "Karine Wolff",
    sex: "F",
    city: "Easton, MA",
    heartFailureSince: "2025-07-05",
    ejectionFraction: { value: 42.2, date: "2026-07-24" },
    baselineWeight: { value: 86.3, date: "2026-07-16" },
    conditions: [
      "Chronic congestive heart failure",
      "Anemia",
      "Chronic kidney disease stage 1",
      "Chronic kidney disease stage 2",
      "Chronic kidney disease stage 3",
      "Chronic kidney disease stage 4",
      "Diabetes mellitus type 2",
      "Disorder of kidney due to diabetes mellitus",
      "Hyperlipidemia",
      "Hypertriglyceridemia",
      "Ischemic heart disease",
      "Loss of teeth",
      "Metabolic syndrome X",
      "Microalbuminuria due to type 2 diabetes mellitus",
      "Polyp of colon",
      "Proteinuria due to type 2 diabetes mellitus",
      "Recurrent rectal polyp",
      "Sepsis",
    ],
    medications: [
      "24 HR metoprolol succinate 100 MG Extended Release Oral Tablet",
      "Clopidogrel 75 MG Oral Tablet",
      "Furosemide 40 MG Oral Tablet",
      "Nitroglycerin 0.4 MG/ACTUAT Mucosal Spray",
      "Simvastatin 10 MG Oral Tablet",
      "Simvastatin 20 MG Oral Tablet",
      "carvedilol 25 MG Oral Tablet",
      "insulin isophane human 70 UNT/ML / insulin regular human 30 UNT/ML Injectable Suspension [Humulin]",
      "lisinopril 20 MG Oral Tablet",
      "losartan potassium 50 MG Oral Tablet",
    ],
  },
  lani: {
    syntheaId: "Lani Durgan",
    sex: "F",
    city: "Brookline, MA",
    heartFailureSince: "2026-02-20",
    ejectionFraction: { value: 51.8, date: "2026-09-04" },
    baselineWeight: { value: 85.6, date: "2026-10-09" },
    conditions: [
      "Chronic congestive heart failure",
      "Ischemic heart disease",
      "Osteoarthritis of knee",
    ],
    medications: [
      "24 HR metoprolol succinate 100 MG Extended Release Oral Tablet",
      "Clopidogrel 75 MG Oral Tablet",
      "Furosemide 40 MG Oral Tablet",
      "Nitroglycerin 0.4 MG/ACTUAT Mucosal Spray",
      "Simvastatin 20 MG Oral Tablet",
    ],
  },
};

/** Ejection-fraction category (ESC 2021 definitions), derived from the Synthea EF value. */
export function efCategory(ef: number): "HFrEF" | "HFmrEF" | "HFpEF" {
  return ef <= 40 ? "HFrEF" : ef < 50 ? "HFmrEF" : "HFpEF";
}
