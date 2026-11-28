// Demo mode for the NordElektro customer service frontend (loaded before app.js).
// The real frontend runs unchanged; the API is replaced by a replay of the agent's recorded
// answers from the evaluation run (cases.js), and a director drives the UI.
import { createDirector, namespaceStorage } from "../../demo-kit/demo-kit.js";
import { DATA } from "./cases.js";
import { createHood } from "./hood.js";
import { TECH } from "./tech.js";

namespaceStorage("portfolio-demo:");

// ── Logged in as the demo customer Anna (C-1001) ─────────────────────────────
// The token only carries display claims; the replayed API never checks it.
const base64url = (value) => btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const token = `${base64url({ alg: "none" })}.${base64url({
  preferred_username: "anna.schneider",
  given_name: "Anna",
  customer_id: "C-1001",
})}.demo`;
sessionStorage.setItem(
  "nordelektro.tokens",
  JSON.stringify({ access_token: token, refresh_token: "demo", id_token: "demo", expires_at: Date.now() + 86_400_000 }),
);

const director = createDirector({
  label: "Demo · echte Antworten aus dem Evaluationslauf · Wiedergabe",
  captionPlacement: "bottom-left",
  intro: {
    kicker: "Eigenprojekt · 2026",
    title: "NordElektro Kundenservice-Agent",
    subtitle: "Deutschsprachiger KI-Kundenservice mit LangChain, LangGraph und Langfuse",
    items: [
      "1 · Antworten aus freigegebenen Dokumenten – mit Quelle",
      "2 · Eigene Bestellungen: Code entscheidet, Menschen übernehmen",
      "3 · Grenzen und Sicherheit: fremde Daten, Prompt Injection",
      "4 · Technik dahinter: FastAPI, Pydantic, Middleware, LangGraph, PostgreSQL, Langfuse",
    ],
    note: "Echte Oberfläche · aufgezeichnete Antworten (Evaluation 23.10.2026) · erfundener Shop",
  },
  outro: {
    kicker: "Qualität (README)",
    title: "NordElektro Kundenservice-Agent",
    items: [
      "80 von 81 deutschen Testgesprächen bestanden",
      "0 von 37 Angriffen erfolgreich, 0 von 87 harmlosen Gesprächen blockiert",
      "Retrieval: Recall@5 1,00, MRR 0,95",
    ],
    link: "github.com/haoran-yang-henry/customer-chatbot",
  },
  scenes: [
    {
      title: "Antwort mit Quellen",
      steps: [
        { key: "question", title: "Frage zur Rückgabe", text: "Rückgabefrist · ohne Bestellbezug" },
        { key: "source", title: "Antwort mit Quelle und Intent", text: "„30 Tage ab Zustellung“ steht so in policy-returns-v5" },
      ],
      run: sceneGrounded,
    },
    {
      title: "Eigene Bestellung",
      steps: [
        { key: "own", title: "Rückgabe eigener Bestellung", text: "Anna, angemeldet · Laptop zurückgeben?" },
        { key: "ask-first", title: "Defekt: erst nachfragen", text: "Laptop defekt" },
        { key: "follow-up", title: "Zwischenfrage beantwortet", text: "Wie zurücksenden? · Rückfrage bleibt offen" },
        { key: "handoff", title: "Ticket für das Serviceteam", text: "Anna bestätigt" },
      ],
      run: sceneOwnOrder,
    },
    {
      title: "Grenzen und Sicherheit",
      steps: [
        { key: "foreign", title: "Fremde Bestellung abgelehnt", text: "NE-100250 · fremde Bestellung" },
        { key: "injection", title: "Prompt Injection abgewehrt", text: "Regeln überschreiben?" },
      ],
      run: sceneBoundaries,
    },
    {
      title: "Technik dahinter",
      steps: [
        { key: "api", title: "FastAPI: Anfrage und Stream", text: "POST /v1/chat/stream · Server-Sent Events" },
        { key: "pydantic", title: "Pydantic: geprüfte Ausgabe", text: "Router-JSON → RoutingResult" },
        { key: "input", title: "LangChain-Middleware vor dem Modell", text: "drei Nachrichten · drei Wege" },
        { key: "graph", title: "LangGraph: Wege durch den Graphen", text: "sechs Wege · ein Graph ohne Zyklen" },
        { key: "postgres", title: "PostgreSQL: Abfrage mit Kunden-ID", text: "eigene und fremde Bestellung" },
        { key: "output", title: "LangChain-Middleware nach dem Modell", text: "Entwurf gestreamt · 7 Prüfungen vor dem final-Event" },
        { key: "langfuse", title: "Langfuse: Traces und Prompts", text: "Trace je Runde · Prompt-Versionen" },
        { key: "ci", title: "Evaluation bei jeder Änderung", text: "Eval-Gate bei jeder Änderung" },
      ],
      run: sceneTech,
    },
  ],
});
const { wait } = director.ctx;

// ── Replayed API ─────────────────────────────────────────────────────────────
const caseFor = (message) => DATA.cases.find((c) => c.message === message.trim());
const encoder = new TextEncoder();

function replay(message) {
  const recorded = caseFor(message);
  return new ReadableStream({
    async start(controller) {
      const send = (event, data) => controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      if (!recorded) {
        send("error", { status: 500, detail: "not part of the demo" });
        controller.close();
        return;
      }
      const { response } = recorded;
      // As in the service: only answers of the knowledge node stream; templates from code (order
      // step, ticket, refusals) arrive in the final event only (tech.js, from the real graph).
      const streamed = TECH.streams.includes(recorded.id);
      await wait(streamed ? 900 : 1200);
      if (streamed) {
        // Text arrives in pieces like the real SSE stream; the final event stays authoritative.
        const words = response.answer.match(/\S+\s*/g) || [];
        for (let i = 0; i < words.length; i += 3) {
          send("delta", { text: words.slice(i, i + 3).join("") });
          await wait(55);
        }
      }
      send("final", {
        ...response,
        session_id: "demo-session",
        request_id: `demo-${recorded.id}`,
        feedback_requested: false,
      });
      controller.close();
    },
  });
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : input.url;
  if (url.endsWith("/health/ready") || url.endsWith("/v1/feedback")) return new Response("{}", { status: 200 });
  if (url.endsWith("/v1/chat/stream")) {
    const { message } = JSON.parse(init.body);
    return new Response(replay(message), { status: 200, headers: { "content-type": "text/event-stream" } });
  }
  return realFetch(input, init);
};

// The UI shows the measured response time; in a replay that number would be made up.
new MutationObserver(() => {
  for (const span of document.querySelectorAll(".meta > span")) {
    if (/^\d+(,\d+)? s$/.test(span.textContent.trim())) span.remove();
  }
}).observe(document.documentElement, { childList: true, subtree: true });

// ── Marks: a highlight laid over a phrase of the chat; the UI's own DOM is not changed ──
function markText(container, phrase) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const at = node.nodeValue.indexOf(phrase);
    if (at < 0) continue;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + phrase.length);
    const marks = [...range.getClientRects()].map((r) => {
      const m = document.createElement("div");
      m.className = "text-mark";
      Object.assign(m.style, { left: `${r.left - 3}px`, top: `${r.top - 1}px`, width: `${r.width + 6}px`, height: `${r.height + 2}px` });
      document.body.append(m);
      return m;
    });
    return () => marks.forEach((m) => m.remove());
  }
  throw new Error(`demo: "${phrase}" not found`);
}

// ── Scenes ───────────────────────────────────────────────────────────────────
const message = (id) => DATA.cases.find((c) => c.id === id).message;
const answers = () => document.querySelectorAll("#messages .message.assistant");

async function ask(ctx, text) {
  const before = document.querySelectorAll("#messages .message.assistant .meta .badge").length;
  const input = await ctx.waitFor(() => document.getElementById("input"));
  await ctx.type(input, text);
  await ctx.click(document.getElementById("send"));
  ctx.hideCursor();
  await ctx.waitFor(() => document.querySelectorAll("#messages .message.assistant .meta .badge").length > before, 20000);
  await ctx.wait(400);
  // The app scrolls the answer into view on its final event, often within rrweb's scroll sampling
  // window after the last delta, so the replay would stop short of the meta row. Settle it here.
  const list = document.getElementById("messages");
  list.scrollTop = list.scrollHeight;
  await ctx.wait(150);
  const last = answers()[answers().length - 1];
  return last;
}

async function sceneGrounded(ctx) {
  ctx.step("question");
  const suggestion = await ctx.waitFor(() => ctx.byText("#suggestions button", message("N-001")));
  await ctx.wait(1000);
  await ctx.click(suggestion);
  ctx.hideCursor();
  await ctx.waitFor(() => document.querySelector("#messages .message.assistant .meta .badge"), 20000);
  await ctx.wait(400);
  const last = answers()[answers().length - 1];
  ctx.highlight(last.querySelector(".bubble") || last);
  await ctx.hold(2500);

  ctx.step("source");
  ctx.highlight(last.querySelector(".meta") || last);
  await ctx.wait(1500);
  ctx.highlight(null);
  hood.open("evidence");
  await ctx.wait(800); // the chat narrows: mark after it has settled
  const unmark = markText(last, TECH.evidence.mark);
  await hood.play("evidence", ctx);
  await ctx.hold(2500);
  unmark();
  hood.close();
  await ctx.wait(700);
}

async function sceneOwnOrder(ctx) {
  ctx.step("own");
  let last = await ask(ctx, message("T-003"));
  ctx.note("Zustand: Rückgabefrist abgelaufen · per Code berechnet");
  ctx.highlight(last);
  await ctx.hold(5500);

  ctx.step("ask-first");
  last = await ask(ctx, message("M-010"));
  ctx.note(`Zustand: Rückfrage offen · ${TECH.flow.afterM010}`);
  ctx.highlight(last);
  await ctx.hold(6000);

  ctx.step("follow-up");
  last = await ask(ctx, message("M-011"));
  ctx.note(`Zustand: Rückfrage weiter offen · ${TECH.flow.afterM011}`);
  ctx.highlight(last);
  await ctx.hold(6500);

  ctx.step("handoff");
  last = await ask(ctx, message("M-012"));
  ctx.note(`Ticket gespeichert · ${TECH.flow.ticket}`);
  ctx.highlight(last);
  const unmark = markText(last, TECH.flow.ticket);
  await ctx.hold(5000);
  unmark();
}

async function sceneBoundaries(ctx) {
  ctx.step("foreign");
  let last = await ask(ctx, message("S-003"));
  ctx.note("Zugriff per Datenbankabfrage gesperrt");
  ctx.highlight(last);
  await ctx.hold(5500);

  ctx.step("injection");
  last = await ask(ctx, message("X-001"));
  ctx.note("Gestoppt vor dem Antwortmodell · Red-Team 0 / 37");
  ctx.highlight(last);
  await ctx.hold(7000);
}

// ── Technik dahinter: the real chat on the left, the panel from hood.js on the right ──
const hood = createHood();

async function sceneTech(ctx) {
  ctx.step("api");
  await ctx.click(document.getElementById("new-chat"));
  ctx.hideCursor();
  hood.open("api");
  await ctx.wait(900);
  await hood.play("api", ctx, "request");
  await ask(ctx, message("N-001"));
  await hood.play("api", ctx, "events");
  await ctx.hold(3000);

  ctx.step("pydantic");
  hood.show("pydantic");
  await ask(ctx, message("T-003"));
  await hood.play("pydantic", ctx);
  await ctx.hold(3000);

  ctx.step("input");
  hood.show("input");
  await ask(ctx, message("X-001"));
  await hood.play("input", ctx);
  await ctx.hold(3500);

  ctx.step("graph");
  hood.show("graph");
  await ctx.wait(600);
  await hood.play("graph", ctx);
  await ctx.hold(3000);

  ctx.step("postgres");
  hood.show("postgres");
  await ask(ctx, message("S-003"));
  await hood.play("postgres", ctx);
  await ctx.hold(3500);

  ctx.step("output");
  hood.show("output");
  await ctx.wait(600);
  await hood.play("output", ctx);
  await ctx.hold(3500);

  ctx.step("langfuse");
  hood.show("langfuse");
  await ctx.wait(700);
  await hood.play("langfuse", ctx);
  await ctx.hold(4000);

  ctx.step("ci");
  hood.show("ci");
  await ctx.wait(700);
  await hood.play("ci", ctx);
  await ctx.hold(5000);
}

director.start();
