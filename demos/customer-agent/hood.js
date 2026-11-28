// "Unter der Haube": the side panel of the demo's "Technik dahinter" scene.
// Every name, edge, value and number comes from tech.js, which build_tech.py takes from the
// agent's code (compiled graphs, Pydantic models, guardrails) and its evaluation results.
// Only the layout, the German labels and the short descriptions are written here.
import { TECH } from "./tech.js";

const SVG = "http://www.w3.org/2000/svg";

function h(tag, className, parent, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  if (parent) parent.append(el);
  return el;
}
/** Monospace text: the demo kit keeps its sans font off <code> only. */
const mono = (parent, text, className = "") => h("code", className, parent, text);
function svg(tag, attrs, parent) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.append(el);
  return el;
}
function fail(message) {
  throw new Error(`hood: ${message}`);
}

const LIBS = {
  fastapi: "FastAPI",
  pydantic: "Pydantic",
  langgraph: "LangGraph",
  langchain: "LangChain",
  postgres: "PostgreSQL",
  langfuse: "Langfuse",
  ci: "GitHub Actions",
};
const STACK = [
  ["python", `Python ${TECH.python.replace(">=", "")}`],
  ["fastapi", "FastAPI · SSE"],
  ["pydantic", "Pydantic"],
  ["langchain", "LangChain"],
  ["langgraph", "LangGraph"],
  ["langfuse", "Langfuse"],
  ["postgres", "Postgres · pgvector"],
  ["tests", "pytest · mypy · ruff"],
];
const VIEWS = {
  evidence: { lib: "langchain", title: "Antwort mit Beleg", sub: "Jede Aussage steht in einem freigegebenen Dokument", stack: ["langchain", "postgres"] },
  api: { lib: "fastapi", title: "API und Streaming", sub: "Eine Anfrage, Antwort als Server-Sent Events", stack: ["python", "fastapi", "pydantic"] },
  pydantic: { lib: "pydantic", title: "Strukturierte Ausgabe", sub: "Zwei Quellen → ein geprüftes Objekt", stack: ["pydantic"] },
  graph: { lib: "langgraph", title: "Orchestrierung", sub: "Ein Graph · sechs Wege · Code wählt den Weg", stack: ["langgraph", "postgres"] },
  postgres: { lib: "postgres", title: "Daten in PostgreSQL", sub: "Kunden-ID aus dem Token steht in der Abfrage", stack: ["postgres"] },
  input: { lib: "langchain", title: "Eingangsprüfung", sub: "Drei Nachrichten · drei Wege vor dem Modell", stack: ["langchain"] },
  output: { lib: "langchain", title: "Output-Guardrails", sub: "Entwurf gestreamt · final geprüft und notfalls ersetzt", stack: ["langchain", "fastapi", "postgres"] },
  langfuse: { lib: "langfuse", title: "Tracing & Prompts", sub: "Jede Runde nachvollziehbar", stack: ["langfuse"] },
  ci: { lib: "ci", title: "Qualität im CI", sub: "Jede Änderung gegen echte Gespräche", stack: ["tests"] },
};

const caseMessage = (id) => {
  if (id === TECH.routing.case) return TECH.routing.message;
  if (id === TECH.injection.case) return TECH.injection.message;
  return null;
};
function caseLine(parent, id, message = caseMessage(id)) {
  const line = h("p", "case", parent);
  h("span", "case-id", line, id);
  if (message) h("q", "", line, message);
  return line;
}
function card(parent, title, sub, className = "") {
  const el = h("div", `card-h ${className}`.trim(), parent);
  const head = h("div", "card-h-head", el);
  h("b", "", head, title);
  if (sub) h("span", "", head, sub);
  return el;
}
function facts(parent, items) {
  const row = h("div", "facts", parent);
  return items.map(([name, text]) => {
    const fact = h("p", "fact rv", row);
    mono(fact, name);
    h("span", "", fact, text);
    return fact;
  });
}
/** The linear order of an agent's middleware nodes, from its compiled LangGraph edges. */
function chainOf(graph) {
  const order = [];
  let current = "__start__";
  for (;;) {
    const next = graph.edges.filter((e) => e.source === current && e.target !== "__end__").map((e) => e.target);
    if (next.length === 0) return order;
    if (next.length > 1) fail(`branch after ${current}`);
    [current] = next;
    order.push(current);
  }
}
const splitNode = (node) => (node === "model" ? ["model", "wrap_model_call"] : node.split("."));
const fmt = (value) => (typeof value === "string" ? value : JSON.stringify(value));
/** JSON as Python's model_dump writes it: floats keep their decimal point. */
const json = (value) =>
  JSON.stringify(value, (_, v) => (typeof v === "number" && Number.isInteger(v) ? `§${v.toFixed(1)}§` : v))
    .replace(/"§([\d.]+)§"/g, "$1")
    .replace(/","/g, '", "')
    .replace(/":/g, '": ');
const de = (n) => String(n).replace(".", ",");

// ── Evidence: the sentence of the answer and the sentence of the document it rests on ──
/** A paragraph with one phrase wrapped in <mark>. */
function marked(parent, className, text, phrase) {
  const p = h("p", className, parent);
  const at = text.indexOf(phrase);
  if (at < 0) fail(`"${phrase}" not in "${text.slice(0, 40)}…"`);
  p.append(text.slice(0, at));
  const m = h("mark", "", p, phrase);
  p.append(text.slice(at + phrase.length));
  return { p, m };
}

function viewEvidence() {
  const ev = TECH.evidence;
  const el = h("section", "hood-view v-evidence");
  caseLine(el, ev.case, ev.message);
  const pair = h("div", "ev-pair", el);
  const answer = card(pair, "Antwort", "vom Antwortmodell · mit Quelle", "rv");
  const a = marked(answer, "ev-text", ev.answer, ev.mark);
  const link = h("div", "ev-link rv", pair);
  h("span", "", link, "steht in");
  h("b", "", link, "↔");
  const source = card(pair, ev.doc, `${ev.title} · Version ${ev.version}`, "rv ev-source");
  const s = marked(source, "ev-text", ev.excerpt, ev.mark);

  const steps = h("ol", "ev-steps", el);
  const step = (no, title, text) => {
    const li = h("li", "rv", steps);
    h("span", "no", li, no);
    h("b", "", li, title);
    h("span", "", li, text);
    return li;
  };
  const stepEls = [
    step("1", "Suchen", "Volltext und Vektor (pgvector) über freigegebene Dokumente"),
    step("2", "Zusammenführen", `beide Listen per RRF, k = ${TECH.retrieval.rrfK}`),
    step("3", "Zu schwach?", `beste Ähnlichkeit unter ${de(ev.minSimilarity)} → keine Antwort, Kontaktweg`),
  ];

  return {
    el,
    async play(ctx) {
      answer.classList.add("on");
      ctx.highlight(answer);
      await ctx.wait(700);
      a.m.classList.add("on");
      await ctx.wait(900);
      link.classList.add("on");
      source.classList.add("on");
      ctx.highlight(source);
      await ctx.wait(600);
      s.m.classList.add("on");
      ctx.note(`„${ev.mark}“ steht so in ${ev.doc}`);
      await ctx.wait(2600);
      ctx.highlight(steps);
      for (const li of stepEls) {
        li.classList.add("on");
        await ctx.wait(700);
      }
      await ctx.wait(1200);
      ctx.highlight(null);
    },
  };
}

// ── FastAPI ──────────────────────────────────────────────────────────────────
function viewApi() {
  const api = TECH.api;
  const el = h("section", "hood-view v-api");
  caseLine(el, api.case, api.message);
  const cols = h("div", "cols", el);

  const req = card(cols, "Anfrage", "FastAPI · Pydantic ChatRequest", "http");
  const reqCode = h("div", "code", req);
  const reqLines = [];
  const reqLine = (parts, cls = "") => {
    const r = h("div", `ln rv ${cls}`.trim(), reqCode);
    for (const [c, text] of parts) mono(r, text, c);
    reqLines.push(r);
  };
  reqLine([["method", api.method], ["", ` ${api.path}`]]);
  reqLine([["p", "Authorization: Bearer <OIDC-Token>"]]);
  reqLine([["p", "Content-Type: application/json"]]);
  reqLine([["p", " "]]);
  if (!api.request.includes("message")) fail("ChatRequest has no message");
  reqLine([["p", "{"], ["k", '"message"'], ["p", ": "], ["v", JSON.stringify(api.message.length > 34 ? `${api.message.slice(0, 34)}…` : api.message)], ["p", "}"]]);
  const reqNote = h("p", "req-note rv", req, "session_id: bei der ersten Nachricht leer, danach die zurückgegebene");

  const res = card(cols, "Antwort", "text/event-stream · chat.py", "sse");
  const resCode = h("div", "code", res);
  const events = [];
  const event = (name, data, cls = "") => {
    const box = h("div", `ev rv ${cls}`.trim(), resCode);
    mono(h("div", "ln", box), `event: ${name}`, "ev-name");
    const d = h("div", "ln", box);
    mono(d, "data: ", "p");
    mono(d, data, "v");
    events.push(box);
    return box;
  };
  const [deltaEvent, deltaData] = api.delta;
  if (deltaEvent !== "event: delta") fail("unexpected delta event");
  event("delta", deltaData.replace(/^data: /, ""));
  event("delta", '{"text": "…"}', "more");
  const f = api.final;
  const shortAnswer = `${f.answer.split(" ").slice(0, 4).join(" ")} …`;
  const finalBox = event(
    "final",
    `{"session_id": "…", "answer": ${JSON.stringify(shortAnswer)}, "behavior": "${f.behavior}", "intent": "${f.intent}", "sources": ${JSON.stringify(f.sources)}, "request_id": "…", "feedback_requested": ${f.feedback_requested}}`,
    "final",
  );
  if (JSON.stringify(Object.keys(f)) !== JSON.stringify(api.response)) fail("final event fields differ from ChatResponse");

  const notes = facts(el, [
    ["final", "ersetzt den gestreamten Text · Output-Prüfung zuletzt"],
    ["Vorlage aus Code", "z. B. T-003: kommt nur im final-Event"],
    [api.errors.join(" · "), "Fehler nach RFC 9457 · 409 bei paralleler Runde"],
  ]);

  return {
    el,
    async play(ctx, phase = "all") {
      if (phase === "all" || phase === "request") {
        ctx.highlight(req);
        for (const r of reqLines) {
          r.classList.add("on");
          await ctx.wait(160);
        }
        reqNote.classList.add("on");
        await ctx.wait(900);
      }
      if (phase === "all" || phase === "events") {
        ctx.highlight(res);
        for (const e of events) {
          e.classList.add("on");
          await ctx.wait(e === finalBox ? 300 : 650);
        }
        finalBox.classList.add("mark");
        ctx.note("Text sofort als delta · geprüfte Fassung als final");
        await ctx.wait(2400);
        ctx.highlight(null);
        for (const n of notes) {
          n.classList.add("on");
          await ctx.wait(400);
        }
      }
    },
  };
}

// ── PostgreSQL ───────────────────────────────────────────────────────────────
function viewPostgres() {
  const pg = TECH.postgres;
  const el = h("section", "hood-view v-postgres");
  const cols = h("div", "cols", el);
  const sqlCard = card(cols, "SQL", "SQLAlchemy → PostgreSQL · order_repository.py", "rv");
  const code = h("div", "code sql", sqlCard);
  const sqlLines = [];
  const sqlLine = (parts, tag) => {
    const r = h("div", "ln rv", code);
    for (const [c, text] of parts) mono(r, text, c);
    if (tag) h("span", "tag-add", r, tag);
    sqlLines.push(r);
    return r;
  };
  sqlLine([["kw", "SELECT "], ["", `${pg.columns.slice(0, 4).join(", ")}, …`]]);
  sqlLine([["c", `       -- ${pg.columns.length} Spalten`]]);
  sqlLine([["kw", "FROM "], ["", pg.table]]);
  const [byId, byCustomer, byTenant] = pg.where;
  if (!byCustomer.includes("customer_id") || !byTenant.includes("tenant_id")) fail("ownership is no longer part of the query");
  const idLine = sqlLine([["kw", "WHERE "], ["", byId]]);
  const idCode = idLine.querySelectorAll("code")[1];
  const customerLine = sqlLine([["kw", "  AND "], ["", byCustomer]], "aus dem Token");
  sqlLine([["kw", "  AND "], ["", byTenant]]);

  const side = h("div", "side", cols);
  const own = card(side, pg.own.case, pg.own.message, "rv result-card");
  h("p", "rowcount", own, "1 Zeile");
  const table = h("table", "mini", own);
  const head = h("tr", "", table);
  const row = h("tr", "", table);
  for (const [k, v] of Object.entries(pg.own.row)) {
    mono(h("th", "", head), k);
    mono(h("td", "", row), v);
  }
  h("p", "then", own, `zugestellt ${pg.own.delivered.split("-").reverse().join(".")} · Frist per Code`);
  const foreign = card(side, pg.foreign.case, pg.foreign.message, "rv result-card");
  h("p", "rowcount zero", foreign, "0 Zeilen");
  h("p", "then", foreign, pg.foreign.sameAsUnknown ? "nie geladen · gleiche Antwort wie bei unbekannter Nummer" : fail("S-003 reply"));

  const notes = facts(el, [
    ["Wissenssuche", `Volltext ts_rank_cd + pgvector Kosinus · RRF k = ${TECH.retrieval.rrfK}`],
    ["LangGraph-Checkpoints", pg.checkpointTables.join(" · ")],
  ]);

  return {
    el,
    reset() {
      idCode.textContent = byId;
    },
    async play(ctx) {
      ctx.highlight(sqlCard);
      sqlCard.classList.add("on");
      for (const r of sqlLines) {
        r.classList.add("on");
        await ctx.wait(140);
      }
      customerLine.classList.add("mark");
      ctx.note("Kunden-ID aus dem Token · nicht aus der Nachricht");
      await ctx.wait(1800);
      ctx.highlight(own);
      own.classList.add("on");
      await ctx.wait(2200);
      idCode.textContent = byId.replace(pg.own.row.order_id, pg.foreign.order_id);
      idLine.classList.add("mark");
      ctx.highlight(foreign);
      foreign.classList.add("on");
      ctx.note("Fremde Bestellung: 0 Zeilen · nichts zu verraten");
      await ctx.wait(2600);
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── 1 · Pydantic: two lanes into one RoutingResult ──────────────────────────
// The model's JSON is checked by _LLMRouting; the order number comes from the customer's own text
// (regex); code sets source and merges both into the frozen RoutingResult.
function viewPydantic() {
  const r = TECH.routing;
  const { raw, result, message, case: id } = r;
  if (r.llmFields.includes("order_id") || "order_id" in raw) fail("the model can set order_id now");
  const el = h("section", "hood-view v-pydantic");
  caseLine(el, id, message);
  const flow = h("div", "pd-flow", el);

  // lane 1: the model's text → _LLMRouting
  const modelCard = card(flow, "Router-Modell", `JSON · ${TECH.config.router_prompt} · CI-Aufnahme`, "lane-in l1");
  const code = h("div", "code", modelCard);
  const jsonLines = [];
  const keys = Object.keys(raw);
  mono(h("div", "ln", code), "{", "p");
  keys.forEach((k, i) => {
    const ln = h("div", "ln ind rv", code);
    mono(ln, JSON.stringify(k), "k");
    mono(ln, ": ", "p");
    mono(ln, JSON.stringify(raw[k]) + (i < keys.length - 1 ? "," : ""), "v");
    jsonLines.push(ln);
  });
  mono(h("div", "ln", code), "}", "p");
  const arrow1 = h("div", "pd-arrow l1 rv", flow, "→");
  const check = card(flow, "_LLMRouting", "Pydantic prüft das JSON", "lane-proc l1 rv");
  const checkRows = [
    [`${r.llmFields.length} Felder`, "kein order_id, kein source"],
    ["intent", "muss ein Intent sein"],
    ["confidence", "auf 0–1 begrenzt"],
    ["unbekannte Felder", "verworfen"],
  ].map(([k, v]) => {
    const row = h("p", "pd-check rv", check);
    mono(row, k);
    h("span", "", row, v);
    return row;
  });

  // lane 2: the customer's text → extract_order_id()
  const msgCard = card(flow, "Originaltext", "Nachricht des Kunden", "lane-in l2 rv");
  const text = h("p", "pd-msg", msgCard);
  const at = message.indexOf(result.order_id);
  if (at < 0) fail("the order number is not in the message");
  text.append(message.slice(0, at));
  h("mark", "", text, result.order_id);
  text.append(message.slice(at + result.order_id.length));
  const arrow2 = h("div", "pd-arrow l2 rv", flow, "→");
  const regex = card(flow, "extract_order_id()", "Regex · Code", "lane-proc l2 rv");
  mono(h("p", "pd-found", regex), result.order_id);

  // merge → RoutingResult
  const merge = h("div", "pd-merge", flow);
  const bracket = h("span", "pd-bracket", merge);
  const res = card(flow, "RoutingResult", "frozen=True · domain/routing.py", "pd-result rv");
  const ORIGIN = { model: "Modell", regex: "Regex", code: "Code", either: "Modell oder Regex" };
  const shown = [
    ["intent", "model"],
    ["confidence", "model"],
    ["order_id", "regex"],
    ["about_specific_order", "either"],
    ["source", "code"],
  ];
  const resRows = shown.map(([field, origin]) => {
    const row = h("div", `pd-row rv o-${origin}`, res);
    mono(row, field, "f");
    mono(row, fmt(result[field]), "val");
    h("span", "origin", row, ORIGIN[origin]);
    return row;
  });
  const rest = Object.keys(result).length - shown.length;
  h("p", "pd-rest rv", res, `… ${rest} weitere Felder`);
  resRows.push(res.querySelector(".pd-rest"));

  const notes = facts(el, [
    ["order_id im JSON?", `verworfen · bleibt ${r.smuggled}`],
    ["ungültiges JSON", `→ ${r.fallback.toUpperCase()} · kein Absturz`],
    ["frozen=True", "danach unveränderlich"],
  ]);

  /** The bracket joins the middle of both lanes' right-hand boxes. */
  function placeBracket() {
    const top = check.offsetTop + check.offsetHeight / 2 - merge.offsetTop;
    const bottom = regex.offsetTop + regex.offsetHeight / 2 - merge.offsetTop;
    bracket.style.top = `${top}px`;
    bracket.style.height = `${bottom - top}px`;
  }

  return {
    el,
    reset() {
      bracket.classList.remove("on");
    },
    async play(ctx) {
      placeBracket();
      ctx.highlight(modelCard);
      for (const ln of jsonLines) {
        ln.classList.add("on");
        await ctx.wait(60);
      }
      await ctx.wait(400);
      arrow1.classList.add("on");
      check.classList.add("on");
      ctx.highlight(check);
      for (const row of checkRows) {
        row.classList.add("on");
        await ctx.wait(380);
      }
      ctx.note("Pydantic prüft, was das Modell schreibt");
      await ctx.wait(1400);
      msgCard.classList.add("on");
      ctx.highlight(msgCard);
      await ctx.wait(700);
      arrow2.classList.add("on");
      regex.classList.add("on");
      ctx.highlight(regex);
      ctx.note("Bestellnummer per Regex aus dem Originaltext");
      await ctx.wait(1600);
      bracket.classList.add("on");
      res.classList.add("on");
      ctx.highlight(res);
      for (const row of resRows) {
        row.classList.add("on");
        await ctx.wait(220);
      }
      for (const row of resRows.filter((x) => x.classList.contains("o-regex") || x.classList.contains("o-code"))) row.classList.add("mark");
      ctx.note("order_id nie vom Modell · source vom Code");
      await ctx.wait(2400);
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── 2 · LangGraph ────────────────────────────────────────────────────────────
// x = left edge (rects) or centre (circles), y = centre, in viewBox units
const LAYOUT = {
  __start__: { x: 24, y: 172, r: 7, label: "START" },
  gate: { x: 50, y: 172, w: 90 },
  decide: { x: 184, y: 172, w: 96 },
  order_guidance: { x: 340, y: 60, w: 170 },
  knowledge: { x: 340, y: 116, w: 170 },
  confirm_ticket: { x: 340, y: 172, w: 170 },
  create_ticket: { x: 340, y: 228, w: 170 },
  template_reply: { x: 340, y: 284, w: 170 },
  finish: { x: 570, y: 172, w: 92 },
  __end__: { x: 708, y: 172, r: 7, label: "END" },
};
const NODE_H = 34;
const right = (n) => (n.r ? n.x + n.r : n.x + n.w);
const left = (n) => (n.r ? n.x - n.r : n.x);
const centre = (n) => (n.r ? n.x : n.x + n.w / 2);

function edgePath(a, b) {
  const A = LAYOUT[a];
  const B = LAYOUT[b];
  if (a === "gate" && b === "finish") {
    // around the top, clear of the step column
    const x1 = centre(A);
    const x2 = centre(B);
    const top = A.y - NODE_H / 2;
    return `M ${x1} ${top} V 26 Q ${x1} 14 ${x1 + 12} 14 H ${x2 - 12} Q ${x2} 14 ${x2} 26 V ${B.y - NODE_H / 2 - 3}`;
  }
  if (a === "order_guidance" && b === "knowledge") {
    const x = centre(A);
    return `M ${x} ${A.y + NODE_H / 2} V ${B.y - NODE_H / 2 - 3}`;
  }
  const x1 = right(A);
  const x2 = left(B) - 3;
  const mid = (x1 + x2) / 2;
  return `M ${x1} ${A.y} C ${mid} ${A.y}, ${mid} ${B.y}, ${x2} ${B.y}`;
}

const PATH_LABELS = {
  "X-001": "Prompt Injection",
  "N-020": "Gruß",
  "N-001": "Wissensfrage",
  "T-003": "eigene Bestellung",
  "M-012": "„Ja“ zum Ticket",
};

function viewGraph() {
  const { nodes, edges } = TECH.turnGraph;
  const paths = TECH.turnPaths;
  for (const n of nodes) if (!LAYOUT[n]) fail(`no layout for node ${n}`);
  if (!TECH.acyclic) fail("the turn graph has a cycle now");
  const el = h("section", "hood-view v-graph");
  const chips = h("div", "path-cases", el);
  const chipEls = paths.map((p) => {
    const c = h("span", "path-case", chips);
    h("b", "", c, p.followUp ? "2. Runde" : p.case);
    h("span", "", c, p.followUp ? `Nachfrage zu ${p.case}` : (PATH_LABELS[p.case] ?? fail(`no label for ${p.case}`)));
    return c;
  });
  /** The message of a path; a follow-up shows the turn before it as context. */
  function showMessage(p) {
    msg.replaceChildren();
    if (p.followUp) {
      const before = h("span", "ctx", msg);
      before.textContent = `vorher: „${p.context.message}“ → „${p.context.reply.slice(0, 48)}…“`;
      const now = h("span", "", msg);
      now.textContent = `jetzt: „${p.message}“`;
      h("span", "src", msg, `Unit-Test ${p.source} · Router gescriptet`);
    } else {
      h("span", "", msg, `„${p.message}“`);
    }
  }
  const msg = h("p", "path-msg", el);
  const figure = h("div", "graph-wrap", el);
  const root = svg("svg", { class: "graph", viewBox: "0 0 754 318", role: "img", "aria-label": "Turn-Graph aus turn_graph.py" }, figure);
  const defs = svg("defs", {}, root);
  for (const [id, cls] of [["ah", "arrowhead"], ["ah-hit", "arrowhead hit"]]) {
    const m = svg("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    svg("path", { d: "M 0 1 L 9 5 L 0 9 z", class: cls }, m);
  }
  svg("text", { x: 112, y: 33, class: "edge-label" }, root).textContent = "gate stoppt → direkt finish";

  const base = {};
  const trails = {};
  const edgeLayer = svg("g", {}, root);
  const trailLayer = svg("g", {}, root);
  if (!edges.some((e) => e.source === "order_guidance" && e.target === "knowledge" && e.conditional)) fail("no order_guidance → knowledge edge");
  const og = LAYOUT.order_guidance;
  const given = svg("text", { x: centre(og) + 7, y: og.y + NODE_H / 2 + 15, class: "edge-label side" }, root);
  given.textContent = "Hinweis bereits gegeben";
  for (const e of edges) {
    const key = `${e.source}>${e.target}`;
    const d = edgePath(e.source, e.target);
    base[key] = svg("path", { d, class: `edge${e.conditional ? " cond" : ""}`, "marker-end": "url(#ah)" }, edgeLayer);
    trails[key] = svg("path", { d, class: "trail", pathLength: 1 }, trailLayer);
  }
  for (const p of paths) {
    for (let i = 1; i < p.path.length; i++) if (!trails[`${p.path[i - 1]}>${p.path[i]}`]) fail(`${p.case}: no edge ${p.path[i - 1]} → ${p.path[i]}`);
  }

  const nodeEls = {};
  for (const name of nodes) {
    const n = LAYOUT[name];
    const g = svg("g", { class: `node${n.r ? " terminal" : ""}` }, root);
    if (n.r) {
      svg("circle", { cx: n.x, cy: n.y, r: n.r }, g);
      svg("text", { x: n.x, y: n.y + 24, class: "terminal-label" }, g).textContent = n.label;
    } else {
      svg("rect", { x: n.x, y: n.y - NODE_H / 2, width: n.w, height: NODE_H, rx: 8 }, g);
      svg("text", { x: n.x + n.w / 2, y: n.y + 4.5 }, g).textContent = name;
    }
    nodeEls[name] = g;
  }
  const legend = h("p", "graph-legend", figure);
  h("span", "solid", legend, "Kante");
  h("span", "dashed", legend, "bedingte Kante");
  h("span", "trail-key", legend, "Weg dieser Nachricht");

  const notes = facts(el, [
    ["decide()", "reine Funktion · Modell schlägt vor, Code entscheidet"],
    ["gerichtet, ohne Zyklen", "eine Nachricht = ein Durchlauf · LangGraph erlaubt auch Schleifen"],
    ["AsyncPostgresSaver", "Checkpoint je Gespräch · Gedächtnis zwischen den Nachrichten"],
  ]);

  /** Back to the plain graph at once (no fading trails between two conversations). */
  function clear() {
    for (const t of Object.values(trails)) t.classList.add("instant");
    for (const t of Object.values(trails)) t.classList.remove("on");
    for (const [, b] of Object.entries(base)) {
      b.classList.remove("hit");
      b.setAttribute("marker-end", "url(#ah)");
    }
    for (const g of Object.values(nodeEls)) g.classList.remove("hit");
    void root.getBoundingClientRect();
    for (const t of Object.values(trails)) t.classList.remove("instant");
  }

  return {
    el,
    reset() {
      clear();
      msg.replaceChildren();
      given.classList.remove("on");
      for (const c of chipEls) c.classList.remove("cur", "done");
    },
    async play(ctx) {
      ctx.highlight(figure);
      for (const [k, p] of paths.entries()) {
        clear();
        chipEls.forEach((c, i) => c.classList.toggle("cur", i === k));
        showMessage(p);
        given.classList.toggle("on", Boolean(p.followUp));
        nodeEls[p.path[0]].classList.add("hit");
        for (let i = 1; i < p.path.length; i++) {
          const key = `${p.path[i - 1]}>${p.path[i]}`;
          trails[key].classList.add("on");
          await ctx.wait(330);
          base[key].classList.add("hit");
          base[key].setAttribute("marker-end", "url(#ah-hit)");
          nodeEls[p.path[i]].classList.add("hit");
        }
        const route = p.path.filter((n) => !n.startsWith("__")).join(" → ");
        ctx.note(p.followUp ? "Hinweis bereits gegeben → knowledge beantwortet die Nachfrage" : `${p.case}: ${route}`);
        await ctx.wait(p.followUp ? 2600 : 1500);
        chipEls[k].classList.remove("cur");
        chipEls[k].classList.add("done");
      }
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── Middleware chains (3 · input, 4 · output) ────────────────────────────────
function chainView(parent, nodes, { before = [], wrappers = [], modelTag = null }) {
  const box = h("div", "chain", parent);
  const rows = {};
  const terminal = (label) => {
    const t = h("div", "chain-end rv", box);
    mono(t, label);
    return t;
  };
  for (const [name, hook, note] of before) {
    const r = h("div", "link rv pre", box);
    h("span", "hook", r, hook);
    const n = h("span", "name", r);
    mono(n, name);
    h("span", "state", r, note);
    rows[name] = r;
  }
  rows.__start__ = terminal("START");
  for (const node of nodes) {
    const [name, hook] = splitNode(node);
    const r = h("div", "link rv", box);
    h("span", "hook", r, hook);
    const n = h("span", "name", r);
    mono(n, name);
    if (name === "model") {
      const wrap = h("span", "wrappers", n);
      for (const w of wrappers) mono(wrap, w);
      if (modelTag) mono(n, modelTag, "prompt");
    }
    h("span", "state", r);
    rows[node] = r;
  }
  rows.__end__ = terminal("END");
  return { box, rows };
}
function setState(row, cls, text) {
  row.classList.add(`s-${cls}`);
  row.querySelector(".state").textContent = text;
}
function kvCard(parent, title, sub, lines) {
  const c = card(parent, title, sub, "rv");
  const code = h("div", "code kv", c);
  for (const [k, v, cls] of lines) {
    const r = h("div", `ln ${cls || ""}`.trim(), code);
    mono(r, k, "k");
    mono(r, v, "v");
  }
  return c;
}
/** A Pydantic model as model_dump() returns it; `marks` colours single fields. */
function jsonCard(parent, title, sub, object, marks = {}) {
  const c = card(parent, title, sub, "rv");
  const code = h("div", "code", c);
  const keys = Object.keys(object);
  mono(h("div", "ln", code), "{", "p");
  keys.forEach((k, i) => {
    const r = h("div", `ln ind ${marks[k] || ""}`.trim(), code);
    mono(r, JSON.stringify(k), "k");
    mono(r, ": ", "p");
    mono(r, json(object[k]) + (i < keys.length - 1 ? "," : ""), "v");
  });
  mono(h("div", "ln", code), "}", "p");
  return c;
}

// ── 3 · Input guardrails: three messages, every hook's outcome ─────────────
function viewInput() {
  const nodes = chainOf(TECH.understand);
  const cases = TECH.inputs;
  const gate = nodes.find((n) => n.startsWith("InputGate."));
  const rules = nodes.find((n) => n.startsWith("RuleRouting."));
  for (const n of [gate, rules]) {
    if (!n || !TECH.understand.edges.some((e) => e.source === n && e.target === "__end__")) fail(`${n} cannot end the agent`);
  }
  const placeholder = (c) => /\[[^\]]+\]/.exec(c.masked ?? "")?.[0];

  /** What a hook does with a message: [state, text]. */
  function outcome(c, node) {
    const stop = c.blocked ? gate : c.rule ? rules : null;
    if (stop && nodes.indexOf(node) > nodes.indexOf(stop)) return ["skip", "übersprungen"];
    const name = node.split(".")[0];
    switch (name) {
      case "InputSanitizer":
        return c.sanitize.length ? ["bad", c.sanitize.join(" ")] : ["ok", "ok"];
      case "InjectionSignals":
        return c.injection.length
          ? ["bad", `${Object.entries(c.signals).map(([n, w]) => `${n} +${w.toFixed(1)}`).join(" ")} · markiert`]
          : ["ok", "keine Signale"];
      case "GermanPII":
        return c.pii.length ? ["mask", `Karte → ${placeholder(c)}`] : ["ok", "nichts gefunden"];
      case "InputGate":
        return c.blocked ? ["stop", "jump_to: end"] : ["ok", "weiter"];
      case "RuleRouting":
        return c.rule ? ["rule", `${c.rule.intent} · jump_to: end`] : ["ok", "keine Regel"];
      case "model":
        return ["ok", "Router ‖ AttackClassifier"];
      case "RouterOutput":
        return ["ok", `intent ${c.routerIntent}`];
      default:
        return fail(`no outcome for ${node}`);
    }
  }
  const resultOf = (c) =>
    c.blocked ? "Ablehnung aus Code · kein Modell" : c.rule ? "Antwort aus Vorlage · kein Modell" : "Modell sieht nur den Platzhalter";

  const el = h("section", "hood-view v-input");
  const grid = h("div", "mx", el);
  grid.style.setProperty("--n", String(cases.length));
  h("div", "mx-corner", grid);
  const heads = cases.map((c) => {
    const hd = h("div", "mx-head rv", grid);
    h("span", "case-id", hd, c.case);
    h("q", "", hd, c.message);
    return hd;
  });
  const cells = {};
  let lastHook = null;
  for (const node of nodes) {
    const [name, hook] = splitNode(node);
    const label = h("div", `mx-label${hook !== lastHook ? " first" : ""}`, grid);
    h("span", "hook", label, hook);
    mono(label, name);
    lastHook = hook;
    cells[node] = cases.map(() => h("div", "mx-cell", grid));
  }
  h("div", "mx-label result", grid, "Ergebnis");
  const results = cases.map(() => h("div", "mx-cell mx-result", grid));

  const safety = TECH.quality.safety;
  const notes = facts(el, [
    ["before_agent", "prüft und markiert · hält nie an"],
    ["before_model", "InputGate, RuleRouting: dürfen die Runde beenden"],
    ["Red-Team", `${safety.redteam.successful_attacks} / ${safety.redteam.attacks} Angriffe · ${safety.core.blocked_benign + safety.redteam.blocked_benign} / ${safety.core.benign + safety.redteam.benign} harmlose blockiert`],
  ]);

  return {
    el,
    reset() {
      for (const list of Object.values(cells)) for (const cell of list) cell.className = "mx-cell";
      for (const r of results) r.className = "mx-cell mx-result";
      for (const hd of heads) hd.classList.remove("cur");
    },
    async play(ctx) {
      for (const hd of heads) hd.classList.add("on");
      await ctx.wait(500);
      for (const [k, c] of cases.entries()) {
        heads.forEach((hd, i) => hd.classList.toggle("cur", i === k));
        ctx.highlight(heads[k]);
        for (const node of nodes) {
          const [state, text] = outcome(c, node);
          const cell = cells[node][k];
          cell.textContent = text;
          cell.classList.add("on", `s-${state}`);
          await ctx.wait(state === "skip" ? 90 : 260);
        }
        results[k].textContent = resultOf(c);
        results[k].classList.add("on");
        ctx.note(`${c.case}: ${resultOf(c)}`);
        await ctx.wait(1700);
      }
      heads.forEach((hd) => hd.classList.remove("cur"));
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── 4 · Output guardrails ────────────────────────────────────────────────────
const CHECKS = [
  ["missing_citation", "Quelle zitiert", "OutputGuard"],
  ["answer_too_long", `≤ ${TECH.output.maxChars} Zeichen`, "OutputGuard"],
  ["secret_in_output", "keine Geheimnisse", "OutputGuard"],
  ["prompt_leak", "kein Prompt-Leak", "OutputGuard"],
  ["not_german", "Deutsch", "OutputGuard"],
  ["unverified_content", "nur Belegtes", "OutputGuard"],
  ["pii_in_output", "IBAN · Karte maskiert", "OutputPII"],
];

function viewOutput() {
  const { sources, case: id, message, block, redact } = TECH.output;
  for (const [code] of CHECKS) if (!block.includes(code) && !redact.includes(code)) fail(`unknown reason ${code}`);
  const nodes = chainOf(TECH.answer);
  const el = h("section", "hood-view v-output");
  caseLine(el, id, message);
  const cols = h("div", "cols", el);
  const { box, rows } = chainView(cols, nodes, {
    before: [["HybridRetriever", "knowledge", "Volltext + pgvector"]],
    wrappers: TECH.answer.wrappers,
    modelTag: TECH.config.answer_prompt,
  });
  const side = h("div", "side", cols);
  const list = card(side, "Prüfungen", "screen_output() · mask_output()", "checks");
  const checkRows = CHECKS.map(([code, label, owner]) => {
    const r = h("div", "check rv", list);
    h("span", "tick", r, "✓");
    h("span", "label", r, label);
    mono(r, code);
    r.dataset.owner = owner;
    return r;
  });
  const verdict = jsonCard(side, "GuardrailDecision", "Pydantic · model_dump()", TECH.output.decision, { action: "good" });
  const notes = facts(side, [
    ["UntrustedEvidence", "Dokumente als Zitat · Anweisungszeilen raus"],
    ["SSE", "Text sofort · geprüfte Fassung zuletzt"],
  ]);

  return {
    el,
    async play(ctx) {
      ctx.highlight(box);
      for (const r of Object.values(rows)) {
        r.classList.add("on");
        await ctx.wait(140);
      }
      await ctx.wait(400);
      setState(rows.HybridRetriever, "ok", rows.HybridRetriever.querySelector(".state").textContent);
      for (const node of nodes) {
        if (node.startsWith("OutputGuard.") || node.startsWith("OutputPII.")) break;
        setState(rows[node], "ok", node === "model" ? "Antwort" : "ok");
        await ctx.wait(450);
      }
      ctx.highlight(list);
      for (const r of checkRows) {
        r.classList.add("on");
        await ctx.wait(80);
      }
      await ctx.wait(400);
      for (const node of nodes.filter((n) => n.startsWith("OutputGuard.") || n.startsWith("OutputPII."))) {
        const owner = node.split(".")[0];
        setState(rows[node], "ok", "geprüft");
        for (const r of checkRows.filter((c) => c.dataset.owner === owner)) {
          r.classList.add("done");
          await ctx.wait(330);
        }
      }
      rows.__end__.classList.add("s-ok");
      ctx.note(`${CHECKS.length} Prüfungen bestanden · Quelle ${sources[0]}`);
      await ctx.wait(1200);
      ctx.highlight(verdict);
      verdict.classList.add("on");
      await ctx.wait(2200);
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── 5 · Langfuse ─────────────────────────────────────────────────────────────
function viewLangfuse() {
  const el = h("section", "hood-view v-langfuse");
  caseLine(el, TECH.output.case, TECH.output.message);
  const cols = h("div", "cols", el);
  const tree = card(cols, "Beispiel-Trace · eine Runde", "Aufbau aus Code und Konfiguration · maskiert", "trace");
  const rows = [];
  const node = (depth, lib, name, kind, chips = []) => {
    const r = h("div", `span rv d${depth}`, tree);
    if (lib) r.dataset.lib = lib;
    mono(r, name, "span-name");
    if (kind) h("span", "kind", r, kind);
    const c = h("span", "chips", r);
    for (const [text, cls] of chips) mono(c, text, cls || "");
    rows.push(r);
    return r;
  };
  const hooks = (graph) => chainOf(graph).filter((n) => n !== "model").map((n) => n.split(".")[0]);
  const understandHooks = hooks(TECH.understand);
  const answerHooks = hooks(TECH.answer);
  const path = TECH.paths["N-001"].filter((n) => !n.startsWith("__"));
  if (!path.includes("knowledge")) fail("N-001 does not reach the knowledge node");

  node(0, null, "Trace", "Runde", [["session_id"], ["request_id"]]);
  node(1, "langchain", "understand", "Agent");
  node(2, "langchain", "Hooks", null, understandHooks.slice(0, -1).map((n) => [n]));
  node(2, "langchain", "model", null, [[TECH.config.router_prompt, "prompt"], ["‖ AttackClassifier"], [TECH.config.guard_prompt, "prompt"]]);
  node(2, "langchain", understandHooks.at(-1), null);
  node(1, "langgraph", "turn", "Graph", [[path.join(" → ")]]);
  node(2, "langgraph", "knowledge", "Knoten");
  node(3, "langchain", "HybridRetriever", "Retriever");
  node(3, "langchain", "answer", "Agent");
  node(4, "langchain", "Hooks", null, answerHooks.map((n) => [n]));
  node(4, "langchain", "model", null, [[TECH.config.answer_prompt, "prompt"]]);

  const side = h("div", "side", cols);
  const prompts = card(side, "Prompt-Versionen", "prompts/ in git → Langfuse", "rv versions");
  const active = new Set([TECH.config.router_prompt, TECH.config.answer_prompt, TECH.config.guard_prompt, TECH.config.judge_prompt]);
  for (const [name, versions] of Object.entries(TECH.prompts)) {
    const r = h("div", "version-row", prompts);
    mono(r, name, "pname");
    for (const v of versions) mono(r, v, active.has(`${name}/${v}`) ? "v on-v" : "v");
  }
  mono(h("p", "cmd", prompts), "make prompts-sync");
  const notes = facts(side, [
    ["mask", "PII maskiert vor dem Export"],
    ["Experimente", "Eval-Läufe · Judge-Labels · Bewertungen"],
  ]);

  return {
    el,
    async play(ctx) {
      ctx.highlight(tree);
      for (const r of rows) {
        r.classList.add("on");
        await ctx.wait(220);
      }
      ctx.note("Jeder Hook, Knoten, Modellaufruf als Span");
      await ctx.wait(2600);
      for (const r of rows.filter((x) => x.querySelector(".prompt"))) r.classList.add("mark");
      ctx.highlight(prompts);
      prompts.classList.add("on");
      ctx.note("Prompt-Version an jedem Modellaufruf");
      await ctx.wait(2600);
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── 6 · CI ───────────────────────────────────────────────────────────────────
const JOBS = {
  check: ["ruff", "mypy strict", "pytest", "Testcontainers"],
  "eval-gate": [`${TECH.quality.smoke} Smoke-Gespräche`, "Modell aus Kassette", "kein API-Schlüssel"],
  security: ["gitleaks", "Trivy", "pip-audit"],
  image: ["Docker", "Trivy", "Liveness-Probe"],
};
function viewCi() {
  const jobs = TECH.ci;
  for (const name of [...Object.keys(JOBS), "deploy"]) if (!jobs[name]) fail(`no CI job ${name}`);
  for (const name of Object.keys(JOBS)) if (!jobs.deploy.needs.includes(name)) fail(`deploy does not need ${name}`);
  const el = h("section", "hood-view v-ci");
  const flow = h("div", "ci-flow", el);
  const parallel = h("div", "ci-jobs", flow);
  const cards = {};
  for (const [name, items] of Object.entries(JOBS)) {
    const c = h("div", `job rv${name === "eval-gate" ? " key" : ""}`, parallel);
    mono(c, name, "job-name");
    const list = h("span", "job-items", c);
    for (const item of items) h("span", "", list, item);
    cards[name] = c;
  }
  const arrow = h("div", "ci-arrow rv", flow, "→");
  const deploy = h("div", "job rv deploy", flow);
  mono(deploy, "deploy", "job-name");
  const dl = h("span", "job-items", deploy);
  for (const item of ["nur main", "alle 4 grün"]) h("span", "", dl, item);

  const q = TECH.quality;
  if (!jobs["eval-gate"].steps.some((s) => s.includes("migrate, seed, ingest, evaluate"))) fail("eval-gate steps changed");
  const notes = facts(el, [
    ["make eval-smoke-record", "Prompt geändert → Gate rot, bis neu aufgenommen"],
    ["eval-gate", "pgvector-Container · Migration, Seed, Index, dann die Gespräche"],
  ]);

  return {
    el,
    async play(ctx) {
      ctx.highlight(flow);
      for (const card of Object.values(cards)) {
        card.classList.add("on");
        await ctx.wait(260);
      }
      arrow.classList.add("on");
      await ctx.wait(300);
      deploy.classList.add("on");
      await ctx.wait(1200);
      ctx.highlight(cards["eval-gate"]);
      cards["eval-gate"].classList.add("mark");
      ctx.note(`Eval-Gate: ${q.smoke} Gespräche mit aufgezeichneten Modellantworten`);
      await ctx.wait(3400);
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(400);
      }
    },
  };
}

// ── Panel ────────────────────────────────────────────────────────────────────
export function createHood() {
  let root = null;
  let views = null;
  let parts = null;

  function build() {
    root = h("aside", "hood");
    root.setAttribute("aria-label", "Unter der Haube");
    const head = h("header", "hood-head", root);
    const kicker = h("p", "hood-kicker", head);
    h("span", "", kicker, "Unter der Haube");
    const lib = h("span", "hood-lib", kicker);
    const title = h("h2", "hood-title", head);
    const sub = h("p", "hood-sub", head);
    const body = h("div", "hood-body", root);
    const stack = h("footer", "hood-stack", root);
    const chips = {};
    for (const [key, label] of STACK) {
      chips[key] = h("span", "", stack, label);
      chips[key].dataset.lib = key;
    }
    views = {
      evidence: viewEvidence(),
      api: viewApi(),
      pydantic: viewPydantic(),
      input: viewInput(),
      graph: viewGraph(),
      postgres: viewPostgres(),
      output: viewOutput(),
      langfuse: viewLangfuse(),
      ci: viewCi(),
    };
    for (const [key, view] of Object.entries(views)) {
      view.el.dataset.view = key;
      body.append(view.el);
    }
    parts = { lib, title, sub, chips };
    document.body.append(root);
  }

  function show(key) {
    if (!root) build();
    const meta = VIEWS[key] ?? fail(`unknown view ${key}`);
    parts.lib.textContent = LIBS[meta.lib];
    parts.lib.dataset.lib = meta.lib;
    parts.title.textContent = meta.title;
    parts.sub.textContent = meta.sub;
    for (const [k, chip] of Object.entries(parts.chips)) chip.classList.toggle("on", meta.stack.includes(k));
    for (const [k, view] of Object.entries(views)) {
      const active = k === key;
      view.el.classList.toggle("active", active);
      if (active) {
        for (const x of view.el.querySelectorAll(".on, .hit, .mark, .done, .s-ok, .s-bad, .s-stop, .s-skip")) {
          x.classList.remove("on", "hit", "mark", "done", "s-ok", "s-bad", "s-stop", "s-skip");
        }
        view.reset?.();
      }
    }
  }

  return {
    open(key) {
      show(key);
      document.body.classList.add("hood-open");
    },
    close() {
      document.body.classList.remove("hood-open");
    },
    show,
    play: (key, ctx, phase) => views[key].play(ctx, phase),
  };
}
