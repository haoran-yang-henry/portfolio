// Autoplay director for the Meeting KMS demo build (loaded after the app).
// The app's demo mode (branch demo/autoplay) mocks the backend with fictional data and
// exposes window.__kmsDemo; this script drives the real UI through the DOM.
import { byText, createDirector, lastByText } from "../../demo-kit/demo-kit.js";

const CHAT_QUESTIONS = [
  "Wer erstellt die Datenschutz-Folgenabschätzung, und bis wann?",
  "Mach die Zusammenfassung kürzer – nur die Entscheidungen als Stichpunkte.",
];
const SEARCH_QUESTION = "Wie hat sich der Go-Live-Termin über die Meetings hinweg entwickelt?";

const demo = () => window.__kmsDemo;
const suggestionCard = (original) => byText("div.border.rounded-md", `"${original}"`);
const cardByTitle = (title, root = document) => byText("h3", title, root)?.closest(".rounded-lg.border") || null;
const chatInput = () => {
  const el = document.querySelector('input[placeholder^="Fragen Sie zu Ihrem Transkript"]');
  return el && !el.disabled ? el : null;
};

// ── Scene 1: upload + context-aware correction ─────────────────────────────
async function sceneCorrection(ctx) {
  const f = demo().fixtures;

  ctx.step("upload");
  demo().setPendingFile(new File([f.transcript], f.fileName, { type: "text/vtt" }));
  await ctx.click(await ctx.waitFor(() => byText("button", "Transkript hochladen")));
  const nameInput = await ctx.waitFor(() => document.querySelector('[role="dialog"] input'));
  await ctx.type(nameInput, f.meeting);
  await ctx.click(await ctx.waitFor(() => byText('[role="dialog"] button', "Weiter")));
  await ctx.click(await ctx.waitFor(() => byText('[role="dialog"] button', f.project)));
  await ctx.wait(400);
  await ctx.click(await ctx.waitFor(() => byText('[role="dialog"] button', "Weiter")));
  const contextField = await ctx.waitFor(() => document.querySelector('[role="dialog"] textarea'));
  await ctx.type(contextField, f.context);
  await ctx.click(await ctx.waitFor(() => byText('[role="dialog"] button', "Mit Kontext hochladen")));
  ctx.hideCursor();
  ctx.note("Indexierung · Korrekturprüfung · Zusammenfassung – parallel");
  await ctx.waitFor(() => suggestionCard(f.firstSuggestion), 30000);
  await ctx.hold(1500);

  ctx.step("memory");
  ctx.highlight(document.querySelector('[class*="text-purple-600"]'));
  await ctx.hold(4500);

  ctx.step("context");
  const corrections = [
    ["Asure Open AI", "Asure Open AI → Azure OpenAI · aus dem Projektgedächtnis"],
    ["Rack-Pipeline", "Rack-Pipeline → RAG-Pipeline · aus dem Glossar"],
    ["Frau Ilmaz", "Frau Ilmaz → Frau Dr. Yilmaz · aus dem Meeting-Kontext"],
  ];
  for (const [original, text] of corrections) {
    const card = await ctx.waitFor(() => suggestionCard(original));
    ctx.note(text);
    ctx.highlight(card);
    await ctx.hold(2200); // stop on the suggestion, apply it on "next"
    await ctx.click(await ctx.waitFor(() => byText("button", "Anwenden", card)));
    ctx.highlight(null);
    await ctx.wait(500);
  }
  ctx.hideCursor();

  ctx.step("human");
  const doubtful = await ctx.waitFor(() => suggestionCard("zwanzig Agents"));
  doubtful.scrollIntoView({ block: "nearest", behavior: "smooth" });
  await ctx.wait(400);
  ctx.highlight(doubtful);
  await ctx.hold(2600);
  await ctx.click(await ctx.waitFor(() => byText("button", "Beibehalten", doubtful)));
  await ctx.wait(500);
  // Approval: everything else goes in with one click.
  const applyAll = await ctx.waitFor(() => byText("button", "Alle anwenden und speichern"));
  ctx.note("Rest freigeben · Alle anwenden und speichern");
  ctx.highlight(applyAll);
  await ctx.moveTo(applyAll);
  await ctx.hold(1800);
  await ctx.press(applyAll);
  await ctx.wait(700);
  ctx.highlight(null);
  ctx.hideCursor();

  ctx.step("update");
  await ctx.waitFor(() => byText("p", "Alle Korrekturen überprüft"), 30000);
  // The app regenerates the summary from the corrected transcript, re-indexes it and refreshes the
  // project memory (summary buttons disabled meanwhile), then posts the new summary to the chat.
  ctx.highlight(cardByTitle("KI-Gruppenzusammenfassung"));
  const saveSummary = () => byText("button", "Zusammenfassung speichern");
  const posted = () => [...document.querySelectorAll("span")].filter((s) => s.textContent.trim() === "Zusammenfassung erstellt");
  await ctx.waitFor(() => saveSummary()?.disabled, 10000).catch(() => {});
  await ctx.waitFor(() => saveSummary() && !saveSummary().disabled && posted().length >= 2, 30000);
  // The new summary: RAG-Pipeline, Azure OpenAI, Jira, Dr. Selin Yilmaz instead of the recognition errors
  const fresh = posted().at(-1).closest(".rounded-lg") || posted().at(-1);
  fresh.scrollIntoView({ block: "center", behavior: "smooth" });
  await ctx.wait(600);
  ctx.highlight(fresh);
  ctx.note("Neue Zusammenfassung · aus dem korrigierten Transkript");
  await ctx.hold(5000);
}

// ── Scene 2: agentic chat with tool routing ────────────────────────────────
async function ask(ctx, question, toolLabel) {
  const input = await ctx.waitFor(chatInput, 30000);
  await ctx.type(input, question);
  const send = input.parentElement?.querySelector("button:last-of-type");
  if (send) await ctx.click(send);
  ctx.hideCursor();
  const thinking = await ctx.waitFor(() => byText("button", toolLabel));
  ctx.highlight(thinking.closest(".bg-muted") || thinking);
  await ctx.waitFor(chatInput, 30000);
  await ctx.wait(700);
  const trigger = await ctx.waitFor(() => lastByText("button", toolLabel));
  await ctx.click(trigger); // open the router's reasoning on the answered message
  ctx.hideCursor();
  const bubble = trigger.closest("div.rounded-lg.px-4") || trigger;
  await ctx.wait(300);
  bubble.scrollIntoView({ block: "nearest", behavior: "smooth" });
  ctx.highlight(bubble);
}

async function sceneChat(ctx) {
  ctx.step("fact");
  await ctx.wait(800);
  await ask(ctx, CHAT_QUESTIONS[0], "Searching Through Transcript");
  await ctx.hold(5500);

  ctx.step("adjust");
  await ask(ctx, CHAT_QUESTIONS[1], "Refining Summary Structure");
  await ctx.hold(5500);
}

// ── Scene 3: dashboard, summaries on three layers ──────────────────────────
async function sceneLayers(ctx) {
  const f = demo().fixtures;
  ctx.step("cards");
  await ctx.wait(600);
  await ctx.click(await ctx.waitFor(() => byText("a", f.project)));
  ctx.hideCursor();
  await ctx.waitFor(() => byText("span", f.meeting, cardByTitle("Meeting Cards") || document), 30000);
  await ctx.wait(500);
  ctx.highlight(cardByTitle("Meeting Cards"));
  await ctx.hold(3500);

  const layers = () => cardByTitle("Hierarchische Zusammenfassungsebenen");
  const activePanel = () => layers()?.querySelector('[role="tabpanel"][data-state="active"]') || null;
  /** The entries of the active tab: the list itself when it is shorter than its scroll area. */
  const entries = () => {
    const panel = activePanel();
    const list = panel?.querySelector(".space-y-3");
    return list && list.getBoundingClientRect().height < panel.getBoundingClientRect().height ? list : panel;
  };
  const showTab = async (label) => {
    await ctx.click(await ctx.waitFor(() => byText('[role="tab"]', label, layers() || document)));
    ctx.hideCursor();
    await ctx.wait(300);
    ctx.highlight(entries());
  };

  ctx.step("group");
  ctx.highlight(null);
  await showTab("Gruppenzusammenfassung");
  await ctx.hold(2200);
  // one shared summary per meeting: scroll to the earlier ones
  const viewport = activePanel()?.querySelector("[data-radix-scroll-area-viewport]");
  viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
  await ctx.hold(3200);

  ctx.step("personal");
  await showTab("Persönliche Zusammenfassung");
  await ctx.hold(4000);

  ctx.step("project");
  await showTab("Projektgedächtnis");
  await ctx.waitFor(() => byText("p", `${f.project} - Projektgedächtnis`, activePanel() || document), 20000);
  ctx.highlight(activePanel());
  await ctx.hold(5500);
}

// ── Scene 4: across meetings ───────────────────────────────────────────────
async function sceneSearch(ctx) {
  ctx.step("ask");
  await ctx.wait(600);
  await ctx.click(await ctx.waitFor(() => byText("a", "Suche & Chat")));
  const input = await ctx.waitFor(() => document.querySelector('input[placeholder^="Fragen Sie zu Ihren Meetings"]'));
  await ctx.wait(600);
  await ctx.type(input, SEARCH_QUESTION);
  const send = input.parentElement?.querySelector("button");
  if (send) await ctx.click(send);
  ctx.hideCursor();
  await ctx.waitFor(() => byText("div.border-t", "Basierend auf"), 30000);
  await ctx.hold(2000);

  ctx.step("sources");
  const sources = byText("div.border-t", "Basierend auf");
  ctx.highlight(sources.closest(".bg-muted") || sources);
  await ctx.hold(6500);
}

async function waitForApp() {
  for (let i = 0; i < 200 && !window.__kmsDemo; i++) await new Promise((r) => setTimeout(r, 25));
}

await waitForApp();
createDirector({
  label: "Demo · fiktive Daten · vorbereitete Antworten",
  captionPlacement: "top-sidebar",
  intro: {
    kicker: "Masterarbeit · Industriepartner × KIT",
    title: "Meeting KMS",
    subtitle: "Agentisches Wissensmanagement für Remote-Meetings",
    items: [
      "1 · Kontextgestützte Transkriptkorrektur mit Human-in-the-Loop",
      "2 · Agentischer Chat mit Tool-Routing",
      "3 · Zusammenfassung auf drei Ebenen: Gruppe, persönlich, Projektgedächtnis",
      "4 · Suche über alle Meetings eines Projekts",
    ],
    note: "Echte Oberfläche · fiktive Daten · vorbereitete Antworten",
  },
  outro: {
    kicker: "Ergebnisse der Masterarbeit",
    title: "Meeting KMS",
    items: [
      "10 Interviews → 12 Anforderungen → 4 Designprinzipien (Design Science Research)",
      "Feldtest in realen Meetings: 30+ Teilnehmende, 80+ Fragebögen",
      "Angenommen bei der ICIS 2026",
    ],
    link: "github.com/haoran-yang-henry/Meeting_KMS_Original",
  },
  scenes: [
    {
      title: "Kontextgestützte Korrektur",
      steps: [
        { key: "upload", title: "Transkript hochladen", text: "Transkript · Projekt ATLAS · Meeting-Kontext" },
        { key: "memory", title: "Projektgedächtnis als Kontext", text: "Glossar · Meeting-Kontext · frühere Meetings" },
        { key: "context", title: "Korrekturen aus dem Kontext", text: "Fachbegriffe und Namen · minimale Änderungen" },
        { key: "human", title: "Mensch prüft Vorschläge", text: "„Agents“ bleibt · Vorschlag verworfen" },
        { key: "update", title: "Zusammenfassung aktualisieren", text: "Transkript · Zusammenfassung · Projektgedächtnis aktualisiert" },
      ],
      run: sceneCorrection,
    },
    {
      title: "Agentischer Chat mit Tool-Routing",
      steps: [
        { key: "fact", title: "Faktenfrage zum Transkript", text: "Router → Transkriptsuche · Konfidenz und Begründung" },
        { key: "adjust", title: "Zusammenfassung per Chat ändern", text: "Router → Zusammenfassung anpassen · ohne Prompt" },
      ],
      run: sceneChat,
    },
    {
      title: "Zusammenfassung auf drei Ebenen",
      steps: [
        { key: "cards", title: "Meeting Cards im Projekt", text: "Alle ATLAS-Meetings · Themen · Schlüsselwörter" },
        { key: "group", title: "Gruppenzusammenfassung", text: "Gemeinsame Zusammenfassung · je Meeting" },
        { key: "personal", title: "Persönliche Zusammenfassung", text: "Eigene Fassung · aus dem Chat" },
        { key: "project", title: "Projektgedächtnis über Meetings", text: "Über alle Meetings verdichtet · Stand Sprint-Review 3" },
      ],
      run: sceneLayers,
    },
    {
      title: "Suche über alle Meetings",
      steps: [
        { key: "ask", title: "Frage über alle Meetings", text: "Suche über alle Meetings des Projekts" },
        { key: "sources", title: "Antwort mit Quellen", text: "Drei Meetings · mit Quellen" },
      ],
      run: sceneSearch,
    },
  ],
}).start();
