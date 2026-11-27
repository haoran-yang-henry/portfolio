// Site icons: rasterises the owl drawing (assets/owl-silhouette.svg, assets/owl-lines.svg) and lets
// scripts/chrome-owl.py turn it into a chrome owl (favicon-16/32, apple-touch-icon, icon-512).
// Usage: node scripts/make-icons.mjs   (needs python3 with pillow and numpy; PLAYWRIGHT_DIR=… if
//        playwright is installed elsewhere)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_DIR || "playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.join(here, "..", "assets");
const tmp = mkdtempSync(path.join(os.tmpdir(), "owl-"));
const SIZE = 1400;

const browser = await chromium.launch();
for (const name of ["owl-silhouette", "owl-lines"]) {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  const src = `data:image/svg+xml;base64,${readFileSync(path.join(assets, `${name}.svg`)).toString("base64")}`;
  await page.setContent(`<body style="margin:0;background:#000"><img src="${src}" width="${SIZE}" height="${SIZE}" style="display:block">`, { waitUntil: "load" });
  await page.screenshot({ path: path.join(tmp, `${name}.png`) });
  await page.close();
}
await browser.close();
execFileSync("python3", [path.join(here, "chrome-owl.py"), path.join(tmp, "owl-silhouette.png"), path.join(tmp, "owl-lines.png"), assets], { stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
