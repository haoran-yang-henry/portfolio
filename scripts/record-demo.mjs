// Records a demo as a DOM replay (rrweb) for the portfolio.
// The demo plays once in auto mode with ?record=1: the demo kit loads rrweb from this site
// (the apps' CSP stays intact), uses the shared font, and logs scene/step starts and caption
// texts as timeline marks. The portfolio replays the recording: everything, one feature or
// one step in a loop.
//
//   node scripts/record-demo.mjs <demo> [base-url]
//
// Writes demos/<demo>/replay.json: { width, height, duration, outline, marks, events }.
// PLAYWRIGHT_DIR points to an installed playwright package.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
// PLAYWRIGHT_DIR: a playwright package to use instead of one installed next to this script.
const { chromium } = require(process.env.PLAYWRIGHT_DIR || "playwright");

const [demo, base = "http://127.0.0.1:4180"] = process.argv.slice(2);
if (!demo) {
  console.error("usage: node scripts/record-demo.mjs <demo> [base-url]");
  process.exit(1);
}
// Meeting KMS: from 1680 px on, the app shows its right column completely (summary buttons,
// no scrolling). Keep 16:10 like the portfolio screen.
const VIEWPORTS = { "meeting-kms": { width: 1680, height: 1050 } };
const viewport = VIEWPORTS[demo] || { width: 1280, height: 800 };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const browser = await chromium.launch();
// German locale and time zone: dates and times in the apps render as for a German visitor.
const page = await browser.newPage({ viewport, locale: "de-DE", timezoneId: "Europe/Berlin" });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${base}/demos/${demo}/?scene=1&mode=auto&record=1`, { waitUntil: "load" });
await page.waitForFunction(() => window.__demoRecording?.done, null, { timeout: 600000, polling: 500 });

const { events, marks, outline } = await page.evaluate(() => {
  const recording = window.__demoRecording;
  recording.stop?.();
  return { events: recording.events, marks: recording.marks, outline: recording.outline };
});
const t0 = events[0].timestamp;
for (const mark of marks) mark.t -= t0;
const duration = events[events.length - 1].timestamp - t0;

// Recorded URLs point at the capture server; the page resolves the placeholder to its own base.
const json = JSON.stringify({ ...viewport, duration, outline, marks, events }).split(`${base}/`).join("__BASE__/");
const out = path.join(root, "demos", demo, "replay.json");
writeFileSync(out, json);
const steps = marks.filter((m) => m.type === "step").length;
console.log(
  `${demo}: ${(duration / 1000).toFixed(0)} s, ${outline.length} features, ${steps} steps, ${events.length} events, ` +
    `${(json.length / 1e6).toFixed(1)} MB${errors.length ? ` · page errors: ${errors.join(" | ")}` : ""}`,
);
await browser.close();
