// KGMistral case study, set like a paper figure: one competency question through the pipeline,
// with the pipeline's own outputs (data.js is generated from KGMistral/outputs and the graph).
import { createDirector } from "../../demo-kit/demo-kit.js";
import { DATA } from "./data.js";
import { PAPER } from "./paper.js";

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const decimal = (value, digits = 3) =>
  Number(value).toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const shortUri = (uri) => uri.replace("http://demo.fiz-karlsruhe.de/matwerk/", "matwerk:");
const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()} …` : text);
const projectName = (label) => label.split(" (")[0];

const EDGE = DATA.candidateRelations[0].uri;
const HITS = DATA.groundTruth.filter((p) => DATA.answerWithKg.includes(p) || DATA.answerWithKg.includes(projectName(p))).length;
const WRONG = "ElectroMagnetic Manipulation of Organisms";
const SCORES = DATA.scores;

// ── Page ─────────────────────────────────────────────────────────────────────
/** Shows a section and highlights its pipeline stage(s) in Abb. 1 (0: none). */
function showStage(section, pipeline = Number(section) || 0) {
  const active = [].concat(pipeline);
  const last = Math.max(...active);
  for (const li of document.querySelectorAll(".pipeline li")) {
    const stage = Number(li.dataset.stage);
    li.classList.toggle("active", active.includes(stage));
    li.classList.toggle("todo", stage > last);
  }
  for (const s of document.querySelectorAll(".stage")) s.classList.toggle("on", s.dataset.stage === String(section));
}

function prepareQuestion() {
  $("question").textContent = DATA.question;
  $("question-meta").textContent = `Beispiel aus ${DATA.questionCount} Fragen`;
}

async function typeInto(ctx, element, text, { chunk = 2, delay = 18 } = {}) {
  element.textContent = "";
  for (let i = 0; i < text.length; i += chunk) {
    element.textContent = text.slice(0, i + chunk);
    await ctx.wait(delay);
  }
}

/** Wraps the first occurrence of `phrase` in `element`'s text in a span. */
function markPhrase(element, phrase, className) {
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const index = node.textContent.indexOf(phrase);
    if (index < 0) continue;
    const after = node.splitText(index);
    after.splitText(phrase.length);
    const span = make("span", className, after.textContent);
    after.replaceWith(span);
    return span;
  }
  return null;
}

function tableHead(table, columns) {
  const thead = make("thead");
  const tr = make("tr");
  for (const [text, className] of columns) tr.append(make("th", className || "", text));
  thead.append(tr);
  table.replaceChildren(thead);
}

async function reveal(ctx, items, delay) {
  for (const item of items) {
    item.classList.add("shown");
    await ctx.wait(delay);
  }
}

// 1 · case
function buildSetup() {
  const table = $("setup");
  table.replaceChildren();
  const body = make("tbody");
  for (const [key, value] of [
    ["Datensatz", `${DATA.questionCount} Kompetenzfragen mit Referenzantwort`],
    ["Wissensgraph", "RDF · NFDI MatWerk"],
    ["Sprachmodell", "Mistral-7B-Instruct · 4-Bit · lokal"],
    ["Bedingungen", "ohne vs. mit Fakten aus dem Graphen"],
    ["Metriken", "ROUGE-1-F1 · SBERT-Ähnlichkeit"],
  ]) {
    const tr = make("tr", "rv");
    tr.append(make("td", "key", key), make("td", "", value));
    body.append(tr);
  }
  table.append(body);
  return Array.from(body.children);
}

function buildReference() {
  const table = $("reference");
  tableHead(table, [[`${DATA.groundTruth.length} Projekte (Laufzeit)`]]);
  const body = make("tbody");
  const tr = make("tr");
  const td = make("td", "refs");
  for (const project of DATA.groundTruth) td.append(make("span", "rv", project));
  tr.append(td);
  body.append(tr);
  table.append(body);
  return Array.from(td.children);
}

// 2 · entity and relation
function buildAnnotated() {
  const sentence = $("annotated");
  sentence.replaceChildren(document.createTextNode(DATA.question));
  const rel = markPhrase(sentence, "research projects associated", "ann rel");
  const ent = markPhrase(sentence, DATA.entities, "ann ent");
  rel.dataset.tag = "Relation";
  ent.dataset.tag = "Entität";
  $("pair-entity").textContent = DATA.entities;
  $("pair-relation").textContent = DATA.predicate;
  for (const part of $("pair").children) part.classList.remove("shown");
  return { ent, rel };
}

// 3 · entity linking
function buildCandidates() {
  const fill = (table, candidates, max, uri) => {
    tableHead(table, [["#", "num"], ["Label"], ["URI"]]);
    const body = make("tbody");
    candidates.forEach((c, i) => {
      const tr = make("tr", "rv");
      tr.append(make("td", "num", String(i + 1)), make("td", "", clip(c.label, max)), make("td", "uri mono", uri(c.uri)));
      body.append(tr);
    });
    table.append(body);
    return Array.from(body.children);
  };
  return {
    entRows: fill($("cand-entities"), DATA.candidateEntities, 52, shortUri),
    relRows: fill($("cand-relations"), DATA.candidateRelations, 32, (u) => u),
  };
}

// 4 · query and subgraph
function resetQuery() {
  $("gutter").textContent = DATA.sparql.split("\n").map((_, i) => i + 1).join("\n");
  $("sparql").textContent = "";
  $("graph").replaceChildren();
  $("graph-figure").classList.remove("shown");
}

/** Appends SPARQL text with bold keywords. */
function appendSparql(target, text) {
  const keywords = /\b(PREFIX|SELECT|WHERE|FILTER)\b/g;
  let last = 0;
  for (let m = keywords.exec(text); m; m = keywords.exec(text)) {
    target.append(document.createTextNode(text.slice(last, m.index)), make("b", "", m[0]));
    last = m.index + m[0].length;
  }
  target.append(document.createTextNode(text.slice(last)));
}

function formatSparql(code) {
  code.replaceChildren();
  appendSparql(code, DATA.sparql);
}

function drawGraph() {
  const svg = $("graph");
  const ns = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent = svg) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    parent.append(node);
    return node;
  };
  svg.replaceChildren();
  const marker = el("marker", { id: "arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, el("defs", {}));
  el("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: "#555" }, marker);

  const cx = 590;
  const cy = 128;
  const rx = 92;
  const ry = 25;
  const head = el("g", { class: "node head part" });
  el("ellipse", { cx, cy, rx, ry }, head);
  el("text", { x: cx, y: cy + 5, "text-anchor": "middle" }, head).textContent = "EMMO";
  const label = el("text", { class: "edge-label part", x: cx, y: cy - 42, "text-anchor": "middle" });
  label.textContent = `${EDGE} (×${DATA.projects.length})`;

  const half = Math.ceil(DATA.projects.length / 2);
  const width = 214;
  const height = 28;
  const items = DATA.projects.map((project, i) => {
    const left = i < half;
    const count = left ? half : DATA.projects.length - half;
    const index = left ? i : i - half;
    const y = 18 + (index * 220) / Math.max(1, count - 1);
    const bx = left ? 172 : 1008;
    const tx = left ? bx + width / 2 : bx - width / 2; // box side facing EMMO
    const dx = tx - cx;
    const dy = y - cy;
    const t = 1 / Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2);
    const edge = el("line", {
      class: "edge part",
      x1: cx + dx * t,
      y1: cy + dy * t,
      x2: tx + (left ? 2 : -2),
      y2: y,
      "marker-end": "url(#arrow)",
    });
    const node = el("g", { class: "node part" });
    el("rect", { x: bx - width / 2, y: y - height / 2, width, height, rx: 2 }, node);
    el("text", { x: bx, y: y + 4.5, "text-anchor": "middle" }, node).textContent = project.label;
    return [edge, node];
  });
  return { head, label, items };
}

// 5 · verbalisation
function buildContext() {
  const list = $("context");
  list.replaceChildren();
  $("context-caption").textContent = `${DATA.context.length} verbalisierte Tripel · grau: unpassende Kandidaten`;
  return DATA.context.map((sentence, i) => {
    const li = make("li", `rv ${sentence.includes(`(${DATA.entities})`) ? "relevant" : "noise"}`);
    li.append(make("span", "n", `(${i + 1})`), make("span", "", clip(sentence, 150)));
    list.append(li);
    return li;
  });
}

// 6 · answers
function resetAnswers() {
  for (const id of ["answer-no", "answer-kg", "finding-no", "finding-kg"]) $(id).textContent = "";
  $("finding-no").classList.remove("shown");
  $("finding-kg").classList.remove("shown");
}

// 7 · evaluation
function buildScores() {
  const table = $("scores");
  tableHead(table, [["Bedingung"], ["ROUGE-1-F1", "num"], ["SBERT", "num"]]);
  const body = make("tbody");
  for (const [label, s, best] of [
    ["ohne Graph", SCORES.withoutKg, false],
    ["mit Graph", SCORES.withKg, true],
  ]) {
    const tr = make("tr");
    tr.append(make("td", "", label), make("td", `num${best ? " best" : ""}`, decimal(s.rouge1)), make("td", `num${best ? " best" : ""}`, decimal(s.sbert)));
    body.append(tr);
  }
  table.append(body);
  const formula = $("formula");
  formula.classList.remove("shown");
  formula.replaceChildren();
  formula.append(make("i", "", "F"), make("sub", "", "1"), document.createTextNode(" = 2"), make("i", "", "PR"), document.createTextNode(" / ("), make("i", "", "P"), document.createTextNode(" + "), make("i", "", "R"), document.createTextNode(")"));
  formula.append(make("small", "", "P, R: Präzision und Recall der Unigramme"));
}

function drawChart() {
  const svg = $("chart");
  const ns = "http://www.w3.org/2000/svg";
  const el = (tag, attrs) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
    return node;
  };
  svg.replaceChildren();
  const x0 = 46;
  const x1 = 430;
  const top = 26;
  const bottom = 158;
  const y = (v) => bottom - v * (bottom - top);
  for (const v of [0, 0.5, 1]) {
    if (v > 0) el("line", { class: "grid", x1: x0, x2: x1, y1: y(v), y2: y(v) });
    el("text", { x: x0 - 8, y: y(v) + 4, "text-anchor": "end" }).textContent = decimal(v, 1);
  }
  el("line", { class: "axis", x1: x0, x2: x1, y1: bottom, y2: bottom });
  el("line", { class: "axis", x1: x0, x2: x0, y1: top - 6, y2: bottom });
  const bars = [];
  const values = [];
  [
    ["ROUGE-1-F1", "rouge1", 150],
    ["SBERT", "sbert", 330],
  ].forEach(([name, key, cx]) => {
    [
      ["no", SCORES.withoutKg[key], cx - 26],
      ["kg", SCORES.withKg[key], cx + 26],
    ].forEach(([cls, value, bx]) => {
      const h = Math.max(1.5, value * (bottom - top));
      bars.push(el("rect", { class: `bar ${cls}`, x: bx - 22, y: bottom - h, width: 44, height: h }));
      const label = el("text", { class: "value", x: bx, y: bottom - h - 6, "text-anchor": "middle" });
      label.textContent = decimal(value);
      values.push(label);
    });
    el("text", { x: cx, y: bottom + 20, "text-anchor": "middle" }).textContent = name;
  });
  el("rect", { class: "bar no grown", x: 262, y: 6, width: 12, height: 10 });
  el("text", { x: 280, y: 15 }).textContent = "ohne Graph";
  el("rect", { class: "bar kg grown", x: 352, y: 6, width: 12, height: 10 });
  el("text", { x: 370, y: 15 }).textContent = "mit Graph";
  return { bars, values };
}

function buildSecond() {
  const s = DATA.second;
  $("second-caption").textContent = `Zweites Beispiel · „${s.question}“`;
  const table = $("second-table");
  tableHead(table, [["Bedingung"], ["Antwort"], ["ROUGE-1-F1", "num"]]);
  const body = make("tbody");
  for (const [label, text, score, cls] of [
    ["Referenz", s.groundTruth, "", ""],
    ["ohne Graph", `✗ ${s.answerWithoutKg.split(". ")[0]} …`, decimal(s.rouge1WithoutKg), "bad"],
    ["mit Graph", `✓ ${s.answerWithKg}`, decimal(s.rouge1WithKg), "good"],
  ]) {
    const tr = make("tr");
    tr.append(make("td", "", label), make("td", cls, text), make("td", "num", score));
    body.append(tr);
  }
  table.append(body);
  const mean = $("mean");
  mean.replaceChildren(
    document.createTextNode(`Ø ROUGE-1-F1 mit Graph über alle ${DATA.questionCount} Kompetenzfragen: `),
    make("b", "", decimal(DATA.meanRouge1WithKg)),
  );
  $("second").classList.remove("shown");
}

// ── Case 2: multi-hop ────────────────────────────────────────────────────────
const MH = DATA.multiHop;
const MH_PAIRS = MH.entities.length * MH.relations.length;
const MH_HIT_PAIRS = MH.cells.flat().filter((c) => c.some(Boolean)).length;
const MH_SUM = MH.cells.flat().reduce((sum, c) => sum.map((v, k) => v + c[k]), [0, 0, 0]);
const MH_FOUND = MH.hop2.map((p) => p.label).filter((name) => MH.groundTruth.includes(name));
const MH_REL = MH.relations.indexOf(MH.relation);
const svgMaker = (svg) => (tag, attrs, parent = svg) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent.append(node);
  return node;
};

function buildMatrix() {
  const table = $("mh-matrix");
  const thead = make("thead");
  const head = make("tr");
  head.append(make("th", "ent", ""));
  for (const relation of MH.relations) {
    const [prefix, name] = relation.split(":");
    const label = make("span");
    label.append(make("small", "", `${prefix}:`), document.createTextNode(name));
    const turn = make("div");
    turn.append(label);
    const th = make("th", "rot");
    th.append(turn);
    head.append(th);
  }
  thead.append(head);
  const body = make("tbody");
  const cells = [];
  MH.entities.forEach((entity, i) => {
    const tr = make("tr", i === 0 ? "main" : "");
    const th = make("th", "ent");
    th.append(make("b", "", String(i + 1)), document.createTextNode(entity.label));
    tr.append(th);
    MH.relations.forEach((_, j) => {
      const td = make("td", "cell");
      td.append(make("span", "wait", "·"));
      tr.append(td);
      cells.push({ td, counts: MH.cells[i][j], i, j });
    });
    body.append(tr);
  });
  table.replaceChildren(thead, body);

  $("mh-given").replaceChildren(
    document.createTextNode("Aus Schritt 2–3: "),
    make("i", "", "e"),
    document.createTextNode(` = ${MH.entity} · `),
    make("i", "", "r"),
    document.createTextNode(` = ${MH.predicate} → ${MH.entities.length} Knoten × ${MH.relations.length} Kanten`),
  );
  $("mh-space-caption").textContent = `Suchraum der SPARQL-Stufe · ${MH_PAIRS} Paare, je 3 Muster`;
  $("mh-legend").replaceChildren(
    document.createTextNode("● Hop 1 ⟨e, r, ?t⟩ · ▲ eingehend ⟨?h, r, e⟩ · "),
    make("span", "two", "◆ Hop 2"),
    document.createTextNode(" ⟨e, r, ?t⟩ + ⟨?h′, r, ?t⟩ · – kein Treffer"),
  );
  const tally = $("mh-tally");
  tally.classList.remove("shown");
  tally.replaceChildren(
    make("b", "", `${MH_HIT_PAIRS} von ${MH_PAIRS}`),
    document.createTextNode(` Paaren mit Treffern · ${MH_SUM[0]} Tripel über Hop 1 · ${MH_SUM[1]} eingehend · `),
    make("b", "", `${MH_SUM[2]} über Hop 2`),
    document.createTextNode(` · ${MH.storedTriples} Tripel im Kontext`),
  );
  return cells;
}

function fillCell({ td, counts }) {
  const [tail, head, two] = counts;
  td.replaceChildren();
  if (!tail && !head && !two) {
    td.append(make("span", "none", "–"));
    return;
  }
  if (tail) td.append(make("span", "t", `● ${tail}`));
  if (head) td.append(make("span", "h", `▲ ${head}`));
  if (two) td.append(make("span", "two", `◆ ${two}`));
}

function drawPath() {
  const svg = $("mh-path");
  svg.replaceChildren();
  const el = svgMaker(svg);
  const defs = el("defs", {});
  for (const [id, color] of [["mh-arrow", "#1b1b1b"], ["mh-arrow-2", "#1f4e8c"]]) {
    const marker = el("marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, defs);
    el("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: color }, marker);
  }
  const box = (x, y, w, h, label, className) => {
    const g = el("g", { class: `node part ${className}` });
    el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 2 }, g);
    el("text", { x, y: y + 4.5, "text-anchor": "middle" }, g).textContent = label;
    return g;
  };
  const hx = 160;
  const hy = 109;
  const rx = 104;
  const ry = 26;
  const head = el("g", { class: "node head part" });
  el("ellipse", { cx: hx, cy: hy, rx, ry }, head);
  el("text", { x: hx, y: hy + 5, "text-anchor": "middle" }, head).textContent = MH.head.label;

  const midX = 585;
  const midW = 280;
  const mids = MH.hop1.map((node, i) => ({ ...node, y: MH.hop1.length === 1 ? hy : 58 + (i * 102) / Math.max(1, MH.hop1.length - 1) }));
  const hop1 = [];
  for (const mid of mids) {
    const tx = midX - midW / 2;
    const dx = tx - hx;
    const dy = mid.y - hy;
    const t = 1 / Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2);
    hop1.push(el("line", { class: "edge hop1 part", x1: hx + dx * t, y1: hy + dy * t, x2: tx - 2, y2: mid.y, "marker-end": "url(#mh-arrow)" }));
    hop1.push(box(midX, mid.y, midW, 32, mid.label, "mid"));
  }
  const label1 = el("text", { class: "edge-label part", x: 352, y: 66, "text-anchor": "middle" });
  label1.textContent = MH.relation;
  hop1.push(label1);
  const badge = (x, y, n) => {
    const g = el("g", { class: "badge part" });
    el("circle", { cx: x, cy: y, r: 11 }, g);
    el("text", { x, y: y + 4.5, "text-anchor": "middle" }, g).textContent = String(n);
    return g;
  };
  const badge1 = badge(352, 112, 1);

  const personX = 945;
  const personW = 230;
  const hop2 = [];
  const checks = [];
  const groups = new Map();
  for (const p of MH.hop2) groups.set(p.via, [...(groups.get(p.via) || []), p]);
  let lowest = null;
  for (const [via, people] of groups) {
    const mid = mids.find((m) => m.label === via);
    people.forEach((p, i) => {
      const y = mid.y - ((people.length - 1) * 64) / 2 + i * 64;
      hop2.push(el("line", { class: "edge hop2 part", x1: personX - personW / 2 - 2, y1: y, x2: midX + midW / 2 + 2, y2: mid.y, "marker-end": "url(#mh-arrow-2)" }));
      hop2.push(box(personX, y, personW, 30, p.label, "person"));
      if (MH.groundTruth.includes(p.label)) {
        const check = el("text", { class: "check part", x: personX + personW / 2 + 10, y: y + 4.5 });
        check.textContent = "✓ Referenz";
        checks.push(check);
      }
      if (!lowest || y > lowest.y) lowest = { y, mid };
    });
  }
  // below the lowest second-hop edge, between the middle column and the people
  const between = (midX + midW / 2 + personX - personW / 2) / 2;
  const label2 = el("text", { class: "edge-label part", x: between, y: lowest.y + 30, "text-anchor": "middle" });
  label2.textContent = MH.relation;
  hop2.push(label2);
  const badge2 = badge(between, lowest.y + 54, 2);
  $("mh-path-caption").textContent = `Pfad über ${MH.relation} · Hop 1: ${MH.head.label} → Expertise · Hop 2: weitere Personen mit derselben Expertise`;
  return { head, hop1, badge1, hop2, badge2, checks };
}

function buildQuery() {
  const lines = MH.query.split("\n");
  $("mh-gutter").textContent = lines.map((_, i) => i + 1).join("\n");
  const code = $("mh-query");
  code.replaceChildren();
  const sides = { 4: "← Hop 1", 5: "← Hop 2", 6: "← ohne Ausgangsperson" };
  return lines.map((text, i) => {
    const line = make("span", "line");
    appendSparql(line, text);
    if (sides[i]) line.append(make("span", "side", sides[i]));
    code.append(line);
    return line;
  });
}

function buildMultiHopAnswer() {
  $("mh-reference").textContent = MH.groundTruth.join(" · ");
  for (const id of ["mh-answer-no", "mh-answer-kg", "mh-finding-no", "mh-finding-kg", "mh-point"]) {
    $(id).textContent = "";
    $(id).classList.remove("shown");
  }
  const table = $("mh-scores");
  tableHead(table, [["Bedingung"], ["ROUGE-1-F1", "num"], ["SBERT", "num"]]);
  const body = make("tbody");
  for (const [label, s, best] of [
    ["ohne Graph", MH.scores.withoutKg, false],
    ["mit Graph", MH.scores.withKg, true],
  ]) {
    const tr = make("tr");
    tr.append(make("td", "", label), make("td", `num${best ? " best" : ""}`, decimal(s.rouge1)), make("td", `num${best ? " best" : ""}`, decimal(s.sbert)));
    body.append(tr);
  }
  table.append(body);
}

/** Marks the people named in the answer: in the reference or not. */
function markNames(element) {
  const names = [...new Set([...MH.hop2.map((p) => p.label), ...MH.entities.map((e) => e.label)])];
  const wrong = [];
  for (const name of names) {
    if (!element.textContent.includes(name)) continue;
    const ok = MH.groundTruth.includes(name);
    markPhrase(element, name, ok ? "hit" : "wrong");
    if (!ok) wrong.push(name);
  }
  return wrong;
}

// ── The paper: page view, zoom, highlighter ──────────────────────────────────
const SHEET_W = 1400; // base width of the page in px; zoomed views stay at or below the image resolution

/** Fits a region of the page (fractions) into the viewer; null shows the whole page. */
function viewPaper(region, { instant = false } = {}) {
  const viewer = $("viewer");
  const sheet = $("sheet");
  const W = SHEET_W;
  const H = W / PAPER.aspect;
  const r = region || { x: 0, y: 0, w: 1, h: 1 };
  const pad = region ? 18 : 22;
  const s = Math.min((viewer.clientWidth - 2 * pad) / (r.w * W), (viewer.clientHeight - 2 * pad) / (r.h * H));
  const tx = viewer.clientWidth / 2 - s * (r.x + r.w / 2) * W;
  const ty = viewer.clientHeight / 2 - s * (r.y + r.h / 2) * H;
  if (instant) sheet.classList.add("instant");
  sheet.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
  if (instant) {
    void sheet.offsetWidth;
    sheet.classList.remove("instant");
  }
}

function showPaperPage(page) {
  for (const img of $("sheet").querySelectorAll("img")) img.classList.toggle("on", img.dataset.page === String(page));
  $("page-label").textContent = PAPER.pages[page].label;
  $("sheet-marks").replaceChildren();
}

function paperMark(rect, className = "", tag = "") {
  const mark = make("div", `mark ${className}`);
  Object.assign(mark.style, { left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` });
  if (tag) mark.append(make("span", "tag", tag));
  $("sheet-marks").append(mark);
  return mark;
}

async function highlightLines(ctx, rects, className = "") {
  for (const rect of rects) {
    const mark = paperMark(rect, className);
    void mark.offsetWidth;
    mark.classList.add("on");
    await ctx.wait(420);
  }
}

/** Fades the page out, switches it and shows it whole. */
async function turnPaperPage(ctx, page) {
  const sheet = $("sheet");
  sheet.classList.add("fading");
  await ctx.wait(380);
  showPaperPage(page);
  viewPaper(null, { instant: true });
  sheet.classList.remove("fading");
}

// ── Scenes ───────────────────────────────────────────────────────────────────
async function sceneQuestion(ctx) {
  ctx.step("question");
  const setupRows = buildSetup();
  const references = buildReference();
  $("question-meta").textContent = `Beispiel aus ${DATA.questionCount} Fragen`;
  showStage(1);
  await ctx.wait(600);
  await typeInto(ctx, $("question"), DATA.question, { chunk: 1, delay: 30 });
  await ctx.wait(400);
  await reveal(ctx, setupRows, 170);
  ctx.highlight($("setup"));
  await ctx.wait(2200);
  await reveal(ctx, references, 90);
  ctx.note(`Referenz · ${DATA.groundTruth.length} Projekte`);
  ctx.highlight($("reference"));
  await ctx.hold(3200);
  ctx.highlight(null);

  ctx.step("entities");
  const { ent, rel } = buildAnnotated();
  showStage(2);
  await ctx.wait(1000);
  ent.classList.add("on");
  ctx.note(`Entität · ${DATA.entities}`);
  await ctx.wait(1200);
  rel.classList.add("on");
  ctx.note("Relation · research projects associated");
  await ctx.wait(1200);
  await reveal(ctx, Array.from($("pair").children), 150);
  ctx.note(`e = ${DATA.entities} · r = ${DATA.predicate}`);
  ctx.highlight($("pair"));
  await ctx.hold(3300);
  ctx.highlight(null);

  ctx.step("linking");
  const { entRows, relRows } = buildCandidates();
  showStage(3);
  await ctx.wait(700);
  for (let i = 0; i < Math.max(entRows.length, relRows.length); i++) {
    entRows[i]?.classList.add("shown");
    relRows[i]?.classList.add("shown");
    await ctx.wait(150);
  }
  await ctx.wait(600);
  entRows[0].classList.add("chosen");
  ctx.note(`Knoten · ${shortUri(DATA.head.uri)} (EMMO)`);
  ctx.highlight(entRows[0]);
  await ctx.wait(2400);
  relRows[0].classList.add("chosen");
  ctx.note(`Kante · ${EDGE}`);
  ctx.highlight(relRows[0]);
  await ctx.hold(2800);
  ctx.highlight(null);
}

async function sceneGraph(ctx, { fresh }) {
  if (fresh) prepareQuestion();
  ctx.step("sparql");
  resetQuery();
  showStage(4);
  await ctx.wait(700);
  await typeInto(ctx, $("sparql"), DATA.sparql, { chunk: 3, delay: 16 });
  formatSparql($("sparql"));
  ctx.highlight($("listing"));
  await ctx.hold(3000);
  ctx.highlight(null);

  ctx.step("subgraph");
  const graph = drawGraph();
  $("graph-caption").textContent = `Teilgraph um EMMO · ${DATA.projects.length} Projekte über ${EDGE}`;
  $("graph-figure").classList.add("shown");
  await ctx.wait(400);
  graph.head.classList.add("shown");
  graph.label.classList.add("shown");
  await ctx.wait(500);
  for (const [edge, node] of graph.items) {
    edge.classList.add("shown");
    node.classList.add("shown");
    await ctx.wait(220);
  }
  ctx.note(`${DATA.headTripleCount} Tripel zu EMMO · ${DATA.tripleCount} über alle Kandidaten`);
  ctx.highlight($("graph"));
  await ctx.hold(3800);
  ctx.highlight(null);

  ctx.step("verbalize");
  const sentences = buildContext();
  showStage(5);
  await ctx.wait(600);
  await reveal(ctx, sentences, 130);
  ctx.highlight($("context"));
  await ctx.hold(3800);
  ctx.highlight(null);
}

async function sceneCompare(ctx, { fresh }) {
  if (fresh) prepareQuestion();
  ctx.step("without");
  resetAnswers();
  showStage(6);
  await ctx.wait(700);
  await typeInto(ctx, $("answer-no"), DATA.answerWithoutKg, { chunk: 4, delay: 20 });
  markPhrase($("answer-no"), WRONG, "wrong");
  $("finding-no").textContent = "✗ erfundene Bedeutung von „EMMO“";
  $("finding-no").classList.add("shown");
  ctx.highlight($("row-no"));
  await ctx.hold(3800);
  ctx.highlight(null);

  ctx.step("with");
  await ctx.wait(300);
  await typeInto(ctx, $("answer-kg"), DATA.answerWithKg, { chunk: 4, delay: 20 });
  for (const project of DATA.groundTruth) {
    if (!markPhrase($("answer-kg"), project, "hit")) markPhrase($("answer-kg"), projectName(project), "hit");
  }
  $("finding-kg").textContent = `✓ ${HITS} von ${DATA.groundTruth.length} Referenzprojekten`;
  $("finding-kg").classList.add("shown");
  ctx.highlight($("row-kg"));
  await ctx.hold(3800);
  ctx.highlight(null);

  ctx.step("scores");
  buildScores();
  const chart = drawChart();
  buildSecond();
  showStage(7);
  await ctx.wait(800);
  chart.bars.forEach((bar) => bar.classList.add("grown"));
  chart.values.forEach((value) => value.classList.add("shown"));
  await ctx.wait(700);
  $("formula").classList.add("shown");
  ctx.highlight($("scores-row"));
  await ctx.hold(4200);
  ctx.highlight(null);

  ctx.step("second");
  $("second").classList.add("shown");
  await ctx.wait(400);
  ctx.highlight($("second"));
  await ctx.hold(5000);
  ctx.highlight(null);
}

async function sceneMultiHop(ctx) {
  ctx.step("mh-question");
  const cells = buildMatrix();
  $("question-meta").textContent = "Fallbeispiel 2 · Multi-Hop";
  showStage("mh1", 4);
  await ctx.wait(500);
  await typeInto(ctx, $("question"), MH.question, { chunk: 1, delay: 24 });
  await ctx.wait(300);
  ctx.highlight($("mh-given"));
  await ctx.hold(2600);
  ctx.highlight(null);

  ctx.step("mh-space");
  for (const cell of cells) {
    fillCell(cell);
    await ctx.wait(cell.counts.some(Boolean) ? 140 : 30);
  }
  $("mh-tally").classList.add("shown");
  ctx.note(`${MH_HIT_PAIRS} von ${MH_PAIRS} Paaren mit Treffern · ${MH.storedTriples} Tripel`);
  ctx.highlight($("mh-matrix"));
  await ctx.wait(2800);
  const focus = cells.find((c) => c.i === 0 && c.j === MH_REL);
  focus.td.classList.add("focus");
  ctx.note(`${MH.head.label} × ${MH.relation} · Hop 1 und Hop 2`);
  ctx.highlight(focus.td);
  await ctx.hold(2800);
  ctx.highlight(null);

  ctx.step("mh-hop1");
  const path = drawPath();
  const lines = buildQuery();
  showStage("mh2", 4);
  await ctx.wait(700);
  path.head.classList.add("shown");
  await ctx.wait(400);
  lines[4].classList.add("hl");
  for (const part of path.hop1) {
    part.classList.add("shown");
    await ctx.wait(220);
  }
  path.badge1.classList.add("shown");
  ctx.note(`${MH.head.label} → ${MH.hop1.map((h) => h.label).join(" · ")}`);
  ctx.highlight($("mh-path"));
  await ctx.hold(3000);

  ctx.step("mh-hop2");
  lines[4].classList.remove("hl");
  lines[5].classList.add("hl");
  lines[6].classList.add("hl");
  for (const part of path.hop2) {
    part.classList.add("shown");
    await ctx.wait(300);
  }
  path.badge2.classList.add("shown");
  await ctx.wait(500);
  for (const check of path.checks) check.classList.add("shown");
  ctx.note(`${MH.hop2.map((p) => p.label).join(" · ")} · beide in der Referenz`);
  ctx.highlight($("mh-path"));
  await ctx.hold(3500);
  ctx.highlight(null);

  ctx.step("mh-answer");
  buildMultiHopAnswer();
  showStage("mh3", [6, 7]);
  await ctx.wait(700);
  await typeInto(ctx, $("mh-answer-no"), MH.answerWithoutKg, { chunk: 5, delay: 16 });
  $("mh-finding-no").textContent = "✗ keine Antwort";
  $("mh-finding-no").classList.add("shown");
  await ctx.wait(500);
  await typeInto(ctx, $("mh-answer-kg"), MH.answerWithKg, { chunk: 4, delay: 18 });
  const wrong = markNames($("mh-answer-kg"));
  const finding = $("mh-finding-kg");
  finding.replaceChildren(
    make("span", "line-good", `✓ ${MH_FOUND.length} von ${MH.groundTruth.length} Kollegen · Hop 2`),
    make("span", "line-bad", `✗ ${wrong.length} falsche Namen`),
  );
  finding.classList.add("shown");
  ctx.highlight($("mh-row-kg"));
  await ctx.wait(3000);
  const point = $("mh-point");
  point.replaceChildren(
    make("b", "", MH_FOUND.join(" und ")),
    document.createTextNode(" nur über Hop 2 im Kontext · ohne Multi-Hop keine Grundlage für diese Namen"),
  );
  point.classList.add("shown");
  ctx.highlight(point.parentElement);
  await ctx.hold(4200);
  ctx.highlight(null);

  ctx.step("mh-paper");
  showPaperPage(4);
  $("paper-sub").textContent = "DL4KG @ KDD 2024 · Abschnitt 3.3";
  $("paper-caption").textContent = PAPER.citation;
  showStage("paper", 4);
  viewPaper(null, { instant: true });
  await ctx.wait(1400);
  viewPaper(PAPER.regions.figure);
  ctx.note("Abb. 2 im Paper · gleiches Muster wie Fallbeispiel 2");
  await ctx.wait(1700);
  for (const key of ["durst", "field"]) {
    const ring = paperMark(PAPER.marks[key], "ring");
    void ring.offsetWidth;
    ring.classList.add("on");
    await ctx.wait(550);
  }
  await ctx.wait(1900);
  viewPaper(PAPER.regions.paragraph);
  ctx.note("Zwei-Hop-Frage im Paper");
  await ctx.wait(1700);
  await highlightLines(ctx, PAPER.marks.twoHop);
  await ctx.wait(1600);
  ctx.note("Template 3 · Multi-Hop-Fakten");
  await highlightLines(ctx, PAPER.marks.template3);
  await ctx.hold(3200);

  ctx.step("mh-template");
  await turnPaperPage(ctx, 5);
  $("paper-sub").textContent = "DL4KG @ KDD 2024 · Tabelle 1";
  await ctx.wait(900);
  viewPaper(PAPER.regions.template);
  await ctx.wait(1700);
  const cell = paperMark(PAPER.marks.cell, "box");
  void cell.offsetWidth;
  cell.classList.add("on");
  await ctx.wait(700);
  for (const [key, className, tag, note] of [
    ["hop1", "blue", "Hop 1", "Innere Abfrage · Hop 1"],
    ["hop2", "", "Hop 2", "Äußeres Muster · Hop 2"],
    ["filter", "grey", "≠ Ausgangsknoten", "Filter · ohne Ausgangsknoten"],
  ]) {
    const rect = PAPER.marks[key];
    const mark = paperMark(rect, className);
    // labels in one column, right of the table cell
    const label = paperMark({ x: PAPER.marks.cell.x + PAPER.marks.cell.w + 0.018, y: rect.y, w: 0.001, h: rect.h }, "label", tag);
    void mark.offsetWidth;
    mark.classList.add("on");
    label.classList.add("on");
    ctx.note(note);
    await ctx.wait(1500);
  }
  ctx.note("Template 3 = Listing 2 · search_related_head_entities()");
  await ctx.hold(3600);
}

// Fonts first: the recording must use the final metrics.
await Promise.all(['16px "PaperSerif"', 'italic 16px "PaperSerif"', '16px "PaperMono"'].map((font) => document.fonts.load(font)));
showStage(0);

createDirector({
  label: "Demo · echte Pipeline-Ausgaben",
  captionPlacement: "top-center",
  intro: {
    kicker: "FIZ Karlsruhe · 2023–2024",
    title: "KGMistral",
    subtitle: "Ein Sprachmodell mit Fakten aus einem Wissensgraphen",
    items: [
      "1 · Frage verstehen: Entität, Relation, Entity Linking",
      "2 · Fakten per SPARQL · Tripel als Sätze",
      "3 · Mistral-7B mit und ohne Graph · Bewertung",
      "4 · Multi-Hop: Kollegen über gemeinsame Expertise",
    ],
    note: "Inhalte aus den Pipeline-Ausgaben · Darstellung für die Demo",
  },
  outro: {
    kicker: "Ergebnis",
    title: "KGMistral",
    items: [
      `Ø ROUGE-1-F1 mit Wissensgraph: ${decimal(DATA.meanRouge1WithKg)} über ${DATA.questionCount} Kompetenzfragen`,
      "DL4KG @ KDD 2024 · Co-Erstautor",
      "PyTorch · Hugging Face · spaCy · rdflib · LangChain",
    ],
    link: "github.com/haoran-yang-henry/KGMistral",
  },
  scenes: [
    {
      title: "Frage verstehen",
      steps: [
        { key: "question", title: "Kompetenzfrage mit Referenz", text: `Eine von ${DATA.questionCount} · mit Referenzantwort` },
        { key: "entities", title: "Entität und Relation erkennen", text: "spaCy · Entität und Verb-Lemmata" },
        { key: "linking", title: "Entity Linking im Graphen", text: "BERT-Embeddings · Knoten und Kante im Graphen" },
      ],
      run: sceneQuestion,
    },
    {
      title: "Fakten aus dem Graphen",
      steps: [
        { key: "sparql", title: "SPARQL-Abfrage bauen", text: "Knoten + Kante → Abfrage" },
        { key: "subgraph", title: "Teilgraph abrufen", text: `${DATA.projects.length} Projekte · direkt aus dem Graphen` },
        { key: "verbalize", title: "Tripel in Sätze", text: "Tripel → Sätze · mit unpassenden Treffern" },
      ],
      run: sceneGraph,
    },
    {
      title: "Mit vs. ohne Graph",
      steps: [
        { key: "without", title: "Antwort ohne Graph", text: "Nur die Frage · erfundene Bedeutung" },
        { key: "with", title: "Antwort mit Graph", text: `Frage + Fakten · ${HITS} von ${DATA.groundTruth.length} Projekten` },
        {
          key: "scores",
          title: "Bewertung: ROUGE und SBERT",
          text: `ROUGE-1 ${decimal(SCORES.withKg.rouge1)} vs. ${decimal(SCORES.withoutKg.rouge1)} · SBERT ${decimal(SCORES.withKg.sbert)} vs. ${decimal(SCORES.withoutKg.sbert)}`,
        },
        { key: "second", title: "Zweites Beispiel · alle Fragen", text: `Belegte Zugehörigkeit · Ø ROUGE-1 ${decimal(DATA.meanRouge1WithKg)} über ${DATA.questionCount} Fragen` },
      ],
      run: sceneCompare,
    },
    {
      title: "Multi-Hop über Relationen",
      steps: [
        { key: "mh-question", title: "Frage über zwei Kanten", text: "Kollegen derselben Gruppe · gesucht über zwei Kanten" },
        { key: "mh-space", title: "Suchraum: Knoten × Kanten", text: `${MH.entities.length} Knoten × ${MH.relations.length} Kanten · 3 Muster je Paar` },
        { key: "mh-hop1", title: "Hop 1: Expertise finden", text: `${MH.head.label} → Expertise` },
        { key: "mh-hop2", title: "Hop 2: Kollegen finden", text: "Weitere Personen mit derselben Expertise" },
        { key: "mh-answer", title: "Antwort aus Hop 2", text: `${MH_FOUND.length} von ${MH.groundTruth.length} Kollegen · nur über Hop 2` },
        { key: "mh-paper", title: "Im Paper: Abschnitt 3.3", text: "Zwei-Hop-Frage · Template 3 für Multi-Hop" },
        { key: "mh-template", title: "Im Paper: Template 3", text: "Tabelle 1 · gleiche Abfrage wie Listing 2" },
      ],
      run: sceneMultiHop,
    },
  ],
}).start();
