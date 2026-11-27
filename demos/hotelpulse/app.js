// HotelPulse × Data Storytelling: from the seminar study to the platform's
// fact-checked chart explanations. Content and sources: data.js.
import { createDirector } from "../../demo-kit/demo-kit.js";
import { EVALUATION, EXPLANATION, PLATFORM, STUDY } from "./data.js";

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const showView = (id) => {
  for (const view of document.querySelectorAll(".view")) view.hidden = view.id !== id;
};

// ── Static content ───────────────────────────────────────────────────────────
$("study-where").textContent = STUDY.where;
$("principles").replaceChildren(
  ...STUDY.principles.map((p) => {
    const li = make("li");
    li.append(make("b", "", `${p.id} · ${p.name}`), document.createTextNode(p.text));
    return li;
  }),
);
$("study-design").textContent = STUDY.design;
$("study-participants").textContent = STUDY.participants;
$("study-text").textContent = STUDY.result;
$("study-material").textContent = STUDY.material;

$("source-list").replaceChildren(...PLATFORM.sources.map((s) => make("li", "", s)));
$("airflow-text").textContent = PLATFORM.airflow;
$("warehouse-title").textContent = PLATFORM.warehouse;
$("checks-text").textContent = PLATFORM.checks;
$("metabase-text").textContent = PLATFORM.metabase;
$("simulation-note").textContent = `${PLATFORM.simulation} · ${PLATFORM.tests}`;

$("ex-section").textContent = EXPLANATION.section;
$("ex-chart").textContent = EXPLANATION.chart;
$("ex-filters").textContent = EXPLANATION.filters;
$("ex-footer").textContent = EXPLANATION.footer;
$("ex-badge").textContent = `✓ ${EXPLANATION.badge}`;
$("facts").replaceChildren(
  ...EXPLANATION.facts.map(([id, kind, text]) => {
    const tr = make("tr");
    tr.dataset.fact = id;
    tr.append(make("td", "", id), make("td", "", kind), make("td", "", text));
    return tr;
  }),
);
$("ex-causes").replaceChildren(
  ...EXPLANATION.causes.map((c) => {
    const li = make("li", "", c.text);
    li.append(make("span", `level ${c.level}`, c.level));
    return li;
  }),
);
$("ex-steps").replaceChildren(...EXPLANATION.steps.map((s) => make("li", "", s)));
$("eval-model").textContent = EVALUATION.model;
$("eval-rows").replaceChildren(...EVALUATION.rows.flatMap(([value, label]) => [make("strong", "", value), make("span", "", label)]));
$("eval-finding").textContent = EVALUATION.finding;

// ── Scene 1: the study ───────────────────────────────────────────────────────
function setVariant(variant) {
  const stage = document.querySelector(".study-stage");
  stage.classList.remove("v-baseline", "v-dp1", "v-dp2", "v-both");
  stage.classList.add(`v-${variant}`);
  for (const tab of document.querySelectorAll(".tab")) tab.classList.toggle("active", tab.dataset.variant === variant);
}
for (const tab of document.querySelectorAll(".tab")) tab.addEventListener("click", () => setVariant(tab.dataset.variant));
const tab = (variant) => document.querySelector(`.tab[data-variant="${variant}"]`);

async function sceneStudy(ctx) {
  showView("view-study");
  $("study-result").hidden = true;
  setVariant("baseline");

  ctx.step("question");
  ctx.highlight($("principles"));
  await ctx.hold(5000);

  ctx.step("baseline");
  await ctx.click(tab("baseline"));
  ctx.hideCursor();
  ctx.highlight($("chart-card"));
  await ctx.hold(3500);

  ctx.step("dp1");
  await ctx.click(tab("dp1"));
  ctx.hideCursor();
  ctx.highlight($("tiles"));
  await ctx.hold(4500);

  ctx.step("dp2");
  await ctx.click(tab("dp2"));
  ctx.hideCursor();
  ctx.highlight($("callout"));
  await ctx.hold(4500);

  ctx.step("both");
  await ctx.click(tab("both"));
  ctx.hideCursor();
  ctx.highlight(document.querySelector(".study-stage"));
  await ctx.hold(3500);

  ctx.step("result");
  $("study-result").hidden = false;
  ctx.highlight($("study-result"));
  await ctx.hold(6500);
}

// ── Scene 2: the platform ────────────────────────────────────────────────────
async function scenePlatform(ctx) {
  showView("view-platform");
  $("dashboard").hidden = true;
  const parts = ["pl-sources", "pl-a1", "pl-airflow", "pl-a2", "pl-warehouse", "pl-a3", "pl-metabase", "pl-a4", "pl-insight"].map($);
  parts.forEach((p) => p.classList.remove("shown"));
  $("simulation-note").classList.remove("shown");

  ctx.step("pipeline");
  for (const part of parts) {
    part.classList.add("shown");
    await ctx.wait(450);
  }
  ctx.highlight($("pipeline"));
  await ctx.hold(4500);

  ctx.step("incidents");
  $("simulation-note").classList.add("shown");
  ctx.highlight($("simulation-note"));
  await ctx.hold(4500);

  ctx.step("dashboard");
  $("dashboard").hidden = false;
  const scroller = $("dash-scroller");
  scroller.scrollTop = 0;
  await ctx.wait(1200);
  ctx.highlight($("mark-kpi"));
  await ctx.hold(3500);

  ctx.step("drop");
  scroller.scrollTo({ top: 330, behavior: "smooth" });
  await ctx.wait(1300);
  ctx.highlight($("mark-drop"));
  await ctx.hold(5000);
  ctx.note("„Explain this chart“");
  ctx.highlight(null);
  await ctx.click($("mark-explain"));
  await ctx.wait(400);
  ctx.hideCursor();
}

// ── Scene 3: explain this chart ──────────────────────────────────────────────
function observationNode(observation, { marked }) {
  const li = make("li");
  if (!marked) {
    li.textContent = observation.text;
    return li;
  }
  let rest = observation.text;
  for (const [token, fact] of observation.numbers) {
    const index = rest.indexOf(token);
    li.append(document.createTextNode(rest.slice(0, index)));
    const span = make("span", "num", token);
    span.dataset.fact = fact;
    li.append(span);
    rest = rest.slice(index + token.length);
  }
  li.append(document.createTextNode(rest));
  for (const fact of observation.facts) li.append(make("span", "ref", fact));
  return li;
}

async function typeInto(ctx, element, text, { chunk = 3, delay = 18 } = {}) {
  if (ctx.isJumping()) {
    element.textContent = text;
    return;
  }
  element.textContent = "";
  for (let i = 0; i < text.length; i += chunk) {
    element.textContent = text.slice(0, i + chunk);
    await ctx.wait(delay);
  }
}

async function sceneExplain(ctx) {
  showView("view-explain");
  $("evaluation").hidden = true;
  $("ex-more").hidden = true;
  $("ex-badge").hidden = true;
  $("ex-headline").textContent = "";
  $("ex-observations").replaceChildren();
  const rows = Array.from($("facts").children);
  rows.forEach((r) => r.classList.remove("shown", "linked"));

  ctx.step("facts");
  await ctx.wait(800);
  for (const row of rows) {
    row.classList.add("shown");
    await ctx.wait(230);
  }
  ctx.highlight(document.querySelector(".facts"));
  await ctx.hold(3000);

  ctx.step("narrative");
  ctx.highlight(document.querySelector(".story"));
  await typeInto(ctx, $("ex-headline"), EXPLANATION.headline);
  const list = $("ex-observations");
  for (const observation of EXPLANATION.observations) {
    const plain = observationNode(observation, { marked: false });
    list.append(plain);
    await typeInto(ctx, plain, observation.text, { chunk: 4, delay: 16 });
    plain.replaceWith(observationNode(observation, { marked: true }));
    await ctx.wait(250);
  }
  await ctx.hold(2500);

  ctx.step("check");
  for (const span of list.querySelectorAll(".num")) {
    const row = rows.find((r) => r.dataset.fact === span.dataset.fact);
    span.classList.add("checking");
    row?.classList.add("linked");
    ctx.highlight(span);
    await ctx.wait(750);
    span.classList.remove("checking");
    span.classList.add("ok");
    row?.classList.remove("linked");
  }
  $("ex-badge").hidden = false;
  ctx.note("7 / 7 Zahlen belegt");
  ctx.highlight($("ex-badge"));
  await ctx.hold(4000);

  ctx.step("hypotheses");
  $("ex-more").hidden = false;
  ctx.highlight($("ex-more"));
  await ctx.hold(5500);

  ctx.step("evaluation");
  $("evaluation").hidden = false;
  ctx.highlight($("evaluation"));
  await ctx.hold(7000);
}

createDirector({
  label: "Demo · echte Ausgaben · simulierte Hotels",
  captionPlacement: "top-center",
  intro: {
    kicker: "Seminararbeit (KIT h-lab) · Eigenprojekt HotelPulse",
    title: "Data Storytelling: von der Studie zur Plattform",
    subtitle: "Verständliche Dashboards · überprüfbare KI-Erklärungen",
    items: [
      "1 · Studie: narrative Struktur und narrative Elemente im Experiment",
      "2 · Plattform: Datenpipeline, Warehouse und Dashboards",
      "3 · „Explain this chart“: Fakten zuerst, dann KI, dann Zahlenprüfung",
    ],
    note: "Studie SS 2024 · simulierte Hotels · Screenshots und Ausgaben aus dem Repository",
  },
  outro: {
    kicker: "Ergebnisse",
    title: "Data Storytelling × HotelPulse",
    items: [
      "Studie: 64 ausgewertete Teilnehmende, signifikante Effekte beider Designprinzipien",
      "HotelPulse: 6 / 6 Störfall-Diagramme erkannt, 8 / 8 Erklärungen mit verifizierten Zahlen, 0 / 2 Fehlalarme",
      "11 Airflow-Workflows · 34 Datenqualitätsprüfungen · 162 Tests",
    ],
    link: "github.com/haoran-yang-henry/hotelpulse",
  },
  scenes: [
    {
      title: "Studie: Data Storytelling",
      steps: [
        { key: "question", title: "Forschungsfrage", text: "Helfen Story-Elemente beim Lesen von Dashboards?" },
        { key: "baseline", title: "Baseline: nur Diagramm", text: "Nur das Diagramm" },
        { key: "dp1", title: "DP1: feste Struktur", text: "Feste Reihenfolge · Schlüsselwerte hervorgehoben" },
        { key: "dp2", title: "DP2: Text am Diagramm", text: "Text und Annotation am Diagramm" },
        { key: "both", title: "DP1 + DP2 kombiniert", text: "Struktur und Erklärung kombiniert" },
        { key: "result", title: "Ergebnis: 64 Teilnehmende", text: "64 Teilnehmende · beide Prinzipien signifikant" },
      ],
      run: sceneStudy,
    },
    {
      title: "Plattform: HotelPulse",
      steps: [
        { key: "pipeline", title: "Datenpipeline mit Airflow", text: "4 Quellen → Airflow → Warehouse → 4 Dashboards" },
        { key: "incidents", title: "Eingebaute Störfälle", text: "Simulierte Hotels · Störfälle als Prüfstein" },
        { key: "dashboard", title: "Dashboard in Metabase", text: "Metabase · Zahlungs-Erfolgsquote 77,8 %" },
        { key: "drop", title: "Störfall: nur Mobile bricht ein", text: "Ab 22.09.2026 · Störfall A1: mobiler Zahlungsausfall" },
      ],
      run: scenePlatform,
    },
    {
      title: "Explain this chart",
      steps: [
        { key: "facts", title: "Erst Fakten berechnen", text: "Fakten-Engine · vor jeder KI" },
        { key: "narrative", title: "Dann Text formulieren", text: "LLM-Text mit Faktenverweisen" },
        { key: "check", title: "Jede Zahl prüfen", text: "Jede Zahl gegen die Fakten" },
        { key: "hypotheses", title: "Ursachen als Hypothesen", text: "Ursachen und nächste Schritte · als Hypothesen" },
        { key: "evaluation", title: "Evaluation der Erklärungen", text: "6 / 6 erkannt · 8 / 8 verifiziert · 0 / 2 Fehlalarme" },
      ],
      run: sceneExplain,
    },
  ],
}).start();
