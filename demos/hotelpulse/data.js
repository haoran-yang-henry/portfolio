// Content of the HotelPulse demo. Sources are given per block; nothing here is invented.

// Seminar paper "Data Storytelling in BI-Dashboards" (KIT h-lab, SS 2024), as summarised in
// the applicant's experience notes (design principles from Gunklach et al., 2023).
export const STUDY = {
  where: "Seminararbeit · KIT Human-Centered Systems Lab · SS 2024",
  principles: [
    { id: "DP1", name: "Narrative Struktur", text: "Reihenfolge · einfache Visualisierungen · hervorgehobene Werte" },
    { id: "DP2", name: "Narrative Elemente", text: "Texterklärungen · Annotationen" },
  ],
  design: "Online-Experiment · 4 Varianten",
  participants: "64 Teilnehmende (70 vor Bereinigung)",
  result: "Transparent Interaction und Representational Fidelity signifikant höher · ANOVA p < 0,05 · Effektstärken 0,42–0,67",
  material: "Experiment: Tableau, Verkaufsdaten · hier: HotelPulse-Diagramm",
};

// HotelPulse README (repository bi/): platform figures.
export const PLATFORM = {
  sources: ["PMS-Buchungen", "Website-Tracking", "Verbrauch & Lager", "Gästebewertungen"],
  airflow: "11 Airflow-Workflows",
  warehouse: "PostgreSQL-Warehouse",
  checks: "34 Datenqualitätsprüfungen",
  metabase: "4 Dashboards · 49 Diagramme",
  insight: "Explain this chart",
  tests: "162 automatisierte Tests",
  simulation: "2 simulierte Hotels · Basis: Hotel Booking Demand (119.390 Buchungen)",
};

// docs/images/explain-page.png — the explanation of "Payment success rate by device"
// (model deepseek-v4-pro), transcribed word for word.
export const EXPLANATION = {
  section: "WEBSITE & BOOKING FUNNEL",
  chart: "Payment success rate by device",
  filters: "Period: past12weeks · Device: all · Traffic channel: all",
  headline: "Mobile payment success rate has dropped sharply, while desktop and tablet remain stable.",
  badge: "All 7 numbers verified against the chart's data",
  observations: [
    {
      text: "Mobile payment success rate shifted to a new, lower level from the week of 2026-09-21, averaging 41.4% since then versus 84.7% before.",
      facts: ["F1"],
      numbers: [["41.4%", "F1"], ["84.7%", "F1"]],
    },
    {
      text: "The drop is specific to mobile; in the same period desktop had a 78.8% success rate (typical 85.0%), and tablet's latest rate was 100.0%.",
      facts: ["F3", "F6"],
      numbers: [["78.8%", "F3"], ["85.0%", "F3"], ["100.0%", "F6"]],
    },
    {
      text: "The latest mobile success rate is 50.0%, an improvement of +16.7 pp from the previous week, but still below the pre-drop level.",
      facts: ["F4"],
      numbers: [["50.0%", "F4"], ["+16.7 pp", "F4"]],
    },
  ],
  causes: [
    {
      text: "A technical issue in the mobile checkout, such as a problem with the payment provider integration or mobile-specific browser/app, is likely. Error codes like gateway_timeout would need to be checked.",
      level: "HIGH",
    },
    {
      text: "A change to the mobile website or app could have introduced a bug affecting payment processing on mobile devices only.",
      level: "MEDIUM",
    },
  ],
  steps: [
    "Investigate mobile payment provider logs and error codes for the period from 2026-09-21 onwards, focusing on gateway_timeout and other failures.",
    "Test the mobile checkout flow across different devices, operating systems, and browsers to reproduce the issue.",
    "Temporarily direct mobile users to a simplified payment page or offer alternative payment methods to reduce lost bookings while the issue is fixed.",
  ],
  facts: [
    ["F1", "level_shift", "mobile shifted to a new level from week of 2026-09-21: averaging 41.4% since vs 84.7% before (-43.3 pp)."],
    ["F2", "anomaly", "mobile was unusually low in week of 2026-09-21 to week of 2026-09-28: 33.3% vs 62.5% in the surrounding weeks (-29.2 pp)."],
    ["F3", "divergence", "Only mobile broke out in week of 2026-09-21 to week of 2026-09-28; in the same period: desktop 78.8% (typical 85.0%)."],
    ["F4", "latest", "mobile: latest week (week of 2026-10-05) 50.0%, +16.7 pp vs the week before."],
    ["F5", "latest", "desktop: latest week (week of 2026-10-05) 87.5%, +20.8 pp vs the week before."],
    ["F6", "latest", "tablet: latest week (week of 2026-09-07) 100.0%, +16.7 pp vs the week before."],
    ["F7", "trend", "mobile averaged 51.6% over the last 4 weeks vs 90.7% over the first 4 (-39.1 pp)."],
    ["F8", "range", "desktop ranged from 66.7% (week of 2026-09-28) to 90.9% (week of 2026-07-27); typical (median) 85.0%."],
    ["F9", "range", "mobile ranged from 33.3% (week of 2026-09-28) to 95.0% (week of 2026-07-27); typical (median) 83.3%."],
    ["F10", "range", "tablet ranged from 83.3% (week of 2026-08-03) to 100.0% (week of 2026-09-07); typical (median) 91.7%."],
    ["F11", "trend", "desktop averaged 84.0% over the last 4 weeks vs 81.8% over the first 4 (+2.2 pp)."],
  ],
  footer: "deepseek-v4-pro · 0.1 s · from cache · 1263 + 399 tokens",
};

// docs/insight-evaluation.md and README "Findings" (business memo).
export const EVALUATION = {
  model: "deepseek-v4-pro, Stichtag 2026-10-16",
  rows: [
    ["6 / 6", "Störfall-Diagramme: in den Fakten erkannt"],
    ["6 / 6", "Störfall-Diagramme: in der Erklärung benannt"],
    ["8 / 8", "Erklärungen: alle Zahlen verifiziert"],
    ["0 / 2", "Fehlalarme auf Kontroll-Diagrammen"],
  ],
  finding: "A1: ≈ 3,6 Tsd. € Zusatzprovision in 14 Tagen (Simulation: 3,3 Tsd. €)",
};
