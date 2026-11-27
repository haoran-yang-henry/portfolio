// Renders assets/og.png (1200×630 link preview) as a poster: ivory, a halftone saddle surface in
// cobalt on the right (scripts/og-dots.png, white-balanced to pure white so it multiplies cleanly onto
// the ivory, fading out towards the text), classical serif type (Cinzel, Cormorant Garamond;
// vendor/fonts, OFL).
// Usage: node scripts/make-og.mjs [base-url]   (site served, see README;
//        PLAYWRIGHT_DIR=… if playwright is installed elsewhere)
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_DIR || "playwright");
const base = process.argv[2] || "http://127.0.0.1:4180";
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "..", "assets", "og.png");
const dots = `data:image/png;base64,${readFileSync(path.join(here, "og-dots.png")).toString("base64")}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
// the fonts need the same origin as the page: start from a plain file on the site
await page.goto(`${base}/vendor/fonts/cinzel/OFL.txt`);

// where the picture sits (75 %): its fold right of centre, its ridge leaving the poster at the top
// right; it fades in from 24 % to 41 % of its width, so the text stays clear
const PIC = { left: 242, top: -67, width: 1254, fade0: 24, fade1: 41 };

const html = `<!doctype html><html><head><style>
  @font-face { font-family: Cinzel; src: url("${base}/vendor/fonts/cinzel/cinzel-latin-600-normal.woff2"); font-weight: 600; }
  @font-face { font-family: Cormorant; src: url("${base}/vendor/fonts/cormorant-garamond/cormorant-garamond-latin-400-italic.woff2"); font-style: italic; }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; color: #151515;
         background: #f5f2eb; }
  .grain { position: absolute; inset: 0; opacity: 0.35; }
  .dots { position: absolute; left: ${PIC.left}px; top: ${PIC.top}px; width: ${PIC.width}px; mix-blend-mode: multiply;
          mask-image: linear-gradient(90deg, transparent ${PIC.fade0}%, #000 ${PIC.fade1}%); }
  .text { position: absolute; left: 72px; top: 96px; width: 600px; }
  .kicker { font: 600 15px Cinzel; letter-spacing: 0.32em; color: #1f39f5; }
  h1 { margin: 24px 0 0; font: 600 78px/1.02 Cinzel; letter-spacing: 0.04em; }
  .rule { width: 120px; height: 2px; background: #1f39f5; margin: 30px 0 22px; }
  p { margin: 0; font: italic 31px/1.3 Cormorant; color: rgba(21, 21, 21, 0.82); }
  ol { list-style: none; margin: 38px 0 0; padding: 0; font: 600 15px/2.05 Cinzel; letter-spacing: 0.16em; }
  ol b { display: inline-block; width: 46px; font-weight: 600; color: #1f39f5; }
</style></head><body>
  <svg class="grain" width="1200" height="630"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.08  0 0 0 0 0.08  0 0 0 0 0.08  0 0 0 0.09 0"/></filter><rect width="1200" height="630" filter="url(#n)"/></svg>
  <img class="dots" src="${dots}" alt="">
  <div class="text">
    <div class="kicker">Portfolio</div>
    <h1>Haoran<br>Yang</h1>
    <div class="rule"></div>
    <p>Projects with live demos</p>
    <ol><li><b>I</b>Meeting Knowledge Management System</li><li><b>II</b>Customer Service Agent</li><li><b>III</b>KGMistral</li><li><b>IV</b>Data Storytelling × HotelPulse</li></ol>
  </div>
</body></html>`;

await page.setContent(html, { waitUntil: "load" });
const loaded = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family); });
if (!loaded.includes("Cinzel") || !loaded.includes("Cormorant")) throw new Error(`fonts not loaded: ${loaded}`);
await page.screenshot({ path: out });
await browser.close();
console.log(`og image -> ${out}`);
