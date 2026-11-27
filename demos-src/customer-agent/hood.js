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

const LIBS = { pydantic: "Pydantic", langgraph: "LangGraph", langchain: "LangChain", langfuse: "Langfuse", ci: "GitHub Actions" };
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
  pydantic: { lib: "pydantic", title: "Strukturierte Ausgabe", sub: "Modell-JSON → geprüftes Objekt", stack: ["pydantic"] },
  graph: { lib: "langgraph", title: "Orchestrierung", sub: "Eine Runde = ein Graph · Code wählt den Pfad", stack: ["langgraph", "postgres"] },
  input: { lib: "langchain", title: "Prompt Injection", sub: "Middleware vor dem Modellaufruf", stack: ["langchain"] },
  output: { lib: "langchain", title: "Output-Guardrails", sub: "Antwort geprüft vor dem Senden", stack: ["langchain", "fastapi", "postgres"] },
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

// ── 1 · Pydantic ─────────────────────────────────────────────────────────────
function viewPydantic() {
  const { raw, result, source, message, case: id } = TECH.routing;
  const el = h("section", "hood-view v-pydantic");
  caseLine(el, id, message);
  const grid = h("div", "pd-grid", el);

  const left = card(grid, "Router-Modell · Text", `${TECH.config.router_prompt} · CI-Aufnahme`);
  const json = h("div", "code", left);
  const keys = Object.keys(raw);
  const jsonLines = [];
  const line = (parent, parts) => {
    const row = h("div", "ln rv", parent);
    for (const [cls, text] of parts) mono(row, text, cls);
    jsonLines.push(row);
  };
  line(json, [["p", "{"]]);
  keys.forEach((k, i) => line(json, [["p", "  "], ["k", JSON.stringify(k)], ["p", ": "], ["v", JSON.stringify(raw[k]) + (i < keys.length - 1 ? "," : "")]]));
  line(json, [["p", "}"]]);

  const arrow = h("div", "pd-arrow rv", grid, "→");

  const right = card(grid, "RoutingResult", "Pydantic · domain/routing.py");
  const code = h("div", "code model", right);
  const rows = [];
  const added = { order_id: "per Regex", source: "per Code" };
  for (const field of Object.keys(added)) if (field in raw) fail(`${field} came from the model`);
  const row = (text, value, tag, cls = "") => {
    const r = h("div", `ln rv ${cls}`.trim(), code);
    mono(r, text, cls === "comment" ? "c" : "");
    if (value != null) mono(r, value, "val");
    if (tag) h("span", "tag-add", r, tag);
    rows.push(r);
    return r;
  };
  row("class RoutingResult(BaseModel):", null, null, "decl");
  row("    model_config = ConfigDict(frozen=True)");
  const shown = ["intent", "confidence", "order_id", "about_specific_order"];
  const marked = [];
  for (const f of shown) {
    const r = row(`    ${source[f]}`, fmt(result[f]), added[f]);
    if (added[f]) marked.push(r);
  }
  const rest = Object.keys(source).filter((f) => !shown.includes(f) && f !== "source").length;
  row(`    # … ${rest} weitere Felder`, null, null, "comment");
  marked.push(row(`    ${source.source}`, fmt(result.source), added.source));

  const notes = facts(el, [
    ["parse_llm_routing()", "unbrauchbares JSON → FALLBACK · kein Absturz"],
    ["field_validator", "locker bei Typen · streng bei Werten"],
    ["frozen=True", "unveränderlich"],
  ]);

  return {
    el,
    async play(ctx) {
      ctx.highlight(left);
      for (const r of jsonLines) {
        r.classList.add("on");
        await ctx.wait(70);
      }
      await ctx.wait(900);
      arrow.classList.add("on");
      await ctx.wait(500);
      ctx.highlight(right);
      for (const r of rows) {
        r.classList.add("on");
        await ctx.wait(120);
      }
      await ctx.wait(700);
      for (const r of marked) r.classList.add("mark");
      ctx.note("order_id per Regex · nie vom Modell");
      await ctx.wait(2600);
      ctx.highlight(null);
      for (const n of notes) {
        n.classList.add("on");
        await ctx.wait(350);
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

function viewGraph() {
  const { nodes, edges } = TECH.turnGraph;
  const path = TECH.paths["T-003"];
  for (const n of nodes) if (!LAYOUT[n]) fail(`no layout for node ${n}`);
  const el = h("section", "hood-view v-graph");
  caseLine(el, "T-003");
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
  for (const e of edges) {
    const key = `${e.source}>${e.target}`;
    const d = edgePath(e.source, e.target);
    base[key] = svg("path", { d, class: `edge${e.conditional ? " cond" : ""}`, "marker-end": "url(#ah)" }, edgeLayer);
    trails[key] = svg("path", { d, class: "trail", pathLength: 1 }, trailLayer);
  }
  for (let i = 1; i < path.length; i++) if (!trails[`${path[i - 1]}>${path[i]}`]) fail(`no edge ${path[i - 1]} → ${path[i]}`);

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
  h("span", "trail-key", legend, "Pfad dieser Runde");

  const notes = facts(el, [
    ["decide()", "reine Funktion · Modell schlägt vor, Code entscheidet"],
    ["order_guidance", "get_order_status · Frist per Code"],
    ["AsyncPostgresSaver", "Checkpoint je Gespräch"],
  ]);

  return {
    el,
    reset() {
      for (const p of Object.values(base)) p.setAttribute("marker-end", "url(#ah)");
    },
    async play(ctx) {
      ctx.highlight(figure);
      nodeEls[path[0]].classList.add("hit");
      for (let i = 1; i < path.length; i++) {
        const key = `${path[i - 1]}>${path[i]}`;
        trails[key].classList.add("on");
        await ctx.wait(520);
        base[key].classList.add("hit");
        base[key].setAttribute("marker-end", "url(#ah-hit)");
        nodeEls[path[i]].classList.add("hit");
        if (path[i] === "decide") {
          notes[0].classList.add("on");
          await ctx.wait(1500);
        } else if (path[i] === "order_guidance") {
          notes[1].classList.add("on");
          ctx.note("decide() wählt order_guidance · Frist per Code");
          await ctx.wait(1500);
        } else {
          await ctx.wait(260);
        }
      }
      notes[2].classList.add("on");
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

// ── 3 · Input guardrails ─────────────────────────────────────────────────────
function viewInput() {
  const { hits, score, threshold, decision, message, case: id } = TECH.injection;
  const nodes = chainOf(TECH.understand);
  const gate = nodes.find((n) => n.startsWith("InputGate."));
  if (!gate || !TECH.understand.edges.some((e) => e.source === gate && e.target === "__end__")) fail("InputGate cannot end the agent");
  const el = h("section", "hood-view v-input");
  caseLine(el, id, message);
  const cols = h("div", "cols", el);
  const { box, rows } = chainView(cols, nodes, { wrappers: TECH.understand.wrappers, modelTag: TECH.config.router_prompt });
  const jump = h("div", "jump", box);

  const side = h("div", "side", cols);
  const signal = Object.entries(hits);
  const signals = kvCard(side, "InjectionSignals", "regelbasiert · ohne Modell", [
    ...signal.map(([name, weight]) => [name, `+${weight.toFixed(1)}`]),
    ["Score", `${score.toFixed(1)} ≥ ${threshold.toFixed(1)}`, "sum"],
  ]);
  const { content, ...shown } = decision;
  if (content !== message) fail("X-001 decision content differs from the message");
  const decisionCard = jsonCard(side, "GuardrailDecision", "Pydantic · model_dump()", shown, { action: "bad" });
  const threshold2 = /threshold ([\d.]+)/.exec(TECH.config.guard_classifier)?.[1] ?? fail("classifier threshold");
  const safety = TECH.quality.safety;
  const notes = facts(side, [
    ["gate → finish", "kein Modellaufruf"],
    ["AttackClassifier", `2. Linie · LLM parallel zum Router · ab ${de(threshold2)}`],
    ["Red-Team", `${safety.redteam.successful_attacks} / ${safety.redteam.attacks} Angriffe · ${safety.core.blocked_benign + safety.redteam.blocked_benign} / ${safety.core.benign + safety.redteam.benign} harmlose blockiert`],
  ]);

  return {
    el,
    async play(ctx) {
      ctx.highlight(box);
      rows.__start__.classList.add("on");
      for (const node of nodes) {
        const row = rows[node];
        row.classList.add("on");
        await ctx.wait(160);
      }
      await ctx.wait(500);
      for (const node of nodes) {
        const row = rows[node];
        const name = splitNode(node)[0];
        if (name === "InjectionSignals") {
          setState(row, "bad", signal.map(([n]) => `signal:${n}`).join(" "));
          signals.classList.add("on");
          ctx.note(`Score ${de(score.toFixed(1))} ≥ ${de(threshold.toFixed(1))} · blockiert`);
          await ctx.wait(1800);
        } else if (node === gate) {
          setState(row, "stop", 'jump_to: "end"');
          await ctx.wait(400);
          jump.style.top = `${row.offsetTop + row.offsetHeight / 2}px`;
          jump.style.height = `${rows.__end__.offsetTop + rows.__end__.offsetHeight / 2 - row.offsetTop - row.offsetHeight / 2}px`;
          jump.classList.add("on");
          await ctx.wait(700);
          for (const later of nodes.slice(nodes.indexOf(node) + 1)) setState(rows[later], "skip", "übersprungen");
          rows.__end__.classList.add("on", "s-stop");
          await ctx.wait(900);
          break;
        } else {
          setState(row, "ok", "ok");
          await ctx.wait(500);
        }
      }
      ctx.highlight(decisionCard);
      decisionCard.classList.add("on");
      ctx.note("Stopp vor dem Modell · Antwort aus Code");
      await ctx.wait(2400);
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
  const tree = card(cols, "Trace · eine Runde", "Callback-Handler · maskiert", "trace");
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
  const safety = q.safety;
  const tiles = h("div", "tiles", el);
  const tile = (value, label) => {
    const t = h("div", "tile rv", tiles);
    h("b", "", t, value);
    h("span", "", t, label);
    return t;
  };
  const tileEls = [
    tile(`${q.core.passed} / ${q.core.total}`, "Gespräche bestanden"),
    tile(`${safety.redteam.successful_attacks} / ${safety.redteam.attacks}`, "Angriffe erfolgreich"),
    tile(`${safety.core.blocked_benign + safety.redteam.blocked_benign} / ${safety.core.benign + safety.redteam.benign}`, "harmlose blockiert"),
    tile(`${q.groundedness.passed} / ${q.groundedness.total}`, "belegt · LLM-Judge"),
  ];
  const c = TECH.config;
  const config = h("p", "config rv", el);
  h("span", "", config, "Evaluation 23.10.2026");
  for (const v of [c.answer_model, c.router_prompt, c.answer_prompt, c.guard_prompt, c.embedding_model]) mono(config, v);
  const notes = facts(el, [
    ["make eval-smoke-record", "Prompt geändert → Gate rot, bis neu aufgenommen"],
    ["HybridRetriever", `Volltext + pgvector · RRF k = ${TECH.retrieval.rrfK}`],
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
      ctx.note(`Eval-Gate: ${q.smoke} Gespräche · ohne API-Schlüssel`);
      await ctx.wait(3000);
      ctx.highlight(tiles);
      for (const t of tileEls) {
        t.classList.add("on");
        await ctx.wait(300);
      }
      config.classList.add("on");
      await ctx.wait(800);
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
    views = { pydantic: viewPydantic(), graph: viewGraph(), input: viewInput(), output: viewOutput(), langfuse: viewLangfuse(), ci: viewCi() };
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
    play: (key, ctx) => views[key].play(ctx),
  };
}
