# Portfolio

Static site: `index.html` + `assets/`. Four project sections, each with a demo that plays like a
video with chapters (features and their steps).

| Demo | Folder | Built from | Content |
|---|---|---|---|
| Meeting KMS | `demos/meeting-kms/` | branch `demo/autoplay` of Meeting_KMS_Original | real UI, fictional meetings, prepared responses |
| Customer agent | `demos/customer-agent/` | `customer-chatbot/frontend/public` + `demos-src/customer-agent/` | real UI, recorded answers from the evaluation run (`eval/results/rebuild-p3-*.json`); "Technik dahinter" panel from the agent's code (`tech.js`) |
| KGMistral | `demos/kgmistral/` | hand-built page + `data.js` from `demos-src/kgmistral/extract.py` | pipeline outputs (`outputs/*.xlsx`) and the knowledge graph |
| Data storytelling × HotelPulse | `demos/hotelpulse/` | hand-built page; screenshot copied from the repo | study summary, README screenshot, transcribed explanation, evaluation report |

Project cards at the top choose the project shown below (routes `#project`, `#project/scene`,
`#project/scene/step`; `#meeting-kms/ergebnisse` scrolls to the results under the Meeting KMS
demo: design principles, findings, value for research and practice, from the thesis, ch. 5). Every demo is played from a DOM recording of its live run (rrweb,
`vendor/rrweb/`, MIT), crisp at any size:

- **Automatisch abspielen**: everything, then from the start again
- a feature: that feature in a loop · a step: that step in a loop
- click on the screen or space: pause · ← / →: previous / next step

DE | EN in the header: German is the source text (page and recording marks); `assets/i18n.js` maps
it to English by its German wording and remembers the choice (`localStorage`, or `?lang=en`). The
recorded demo screens stay German. New German text on the page or in a recording needs an entry
there, otherwise it shows in German.

Recordings: `demos/<demo>/replay.json`, made by `node scripts/record-demo.mjs <demo>`. It opens the
demo with `?record=1`; the demo kit then loads rrweb from this site (the apps' CSP stays intact),
skips intro and captions, and logs scene/step starts and caption texts as timeline marks. All
demos use the same webfont (Inter, `vendor/fonts/inter/`, OFL) and no layout scrollbars, so a
recording looks the same on every OS. Meeting KMS is recorded at 1680×1050 (from that width on
the app shows its right column completely), the others at 1280×800. Re-record after changing a
demo.

All demos run on `demo-kit/demo-kit.js`: a scene declares `steps` and calls `ctx.step(key)` /
`ctx.hold(ms)`. KGMistral is set like a paper figure (Source Serif 4 and Source Code Pro,
`vendor/fonts/`, OFL). Its multi-hop chapter is recomputed by `extract.py` with the pipeline's own
query functions (`src/kgmistral/sparql_query.py`) and checked against `outputs/sparql_output.xlsx`.
The customer agent's 4th chapter ("Technik dahinter") narrows the real chat and opens a side
panel (`demos-src/customer-agent/hood.js`, `demo.css`). Its facts come from `build_tech.py`, which
runs in the chatbot's own virtualenv: graph nodes and edges from the compiled LangGraph turn graph
and both LangChain agents, the T-003 router JSON from the CI cassette parsed by
`parse_llm_routing()`, the X-001 input decision recomputed by the guardrails (checked against the
red-team run), prompt versions, CI jobs and eval figures. The Meeting KMS director lives in `demos-src/meeting-kms/` and drives the app through
`window.__kmsDemo` (set by the app's demo bootstrap). The app's demo backend keeps state in memory
(meetings, group and personal summaries, project memory), so the dashboard scene shows what the
earlier scenes created.

```bash
scripts/build-meeting-kms-demo.sh       # needs the demo/autoplay worktree
scripts/build-customer-agent-demo.sh    # copies the frontend, writes cases.js and tech.js (needs customer-chatbot/.venv)
python3 demos-src/kgmistral/extract.py ~/projects/KGMistral demos/kgmistral/data.js
python3 demos-src/kgmistral/paper.py dl4kg_paper2.pdf demos/kgmistral   # paper pages + highlight boxes (CEUR-WS Vol-3894, CC BY 4.0)
scripts/build-hotelpulse-demo.sh        # copies the dashboard screenshot
for d in meeting-kms customer-agent hotelpulse kgmistral; do node scripts/record-demo.mjs $d http://127.0.0.1:4180/portfolio; done  # replays (server below must run; PLAYWRIGHT_DIR=… if playwright is installed elsewhere)

python3 -m http.server 4180 --bind 127.0.0.1 --directory ..  # open http://localhost:4180/portfolio/ (same path as on GitHub Pages)
```

Publishing (GitHub Pages project site: public repo `portfolio`, served at
`https://haoran-yang-henry.github.io/portfolio/`):
the site is static, so the repo is the site. `.nojekyll` keeps GitHub from running Jekyll.
Every page carries `noindex` (reachable by link, not listed by search engines), a CSP as meta tag
(GitHub Pages cannot set headers) and no third-party requests; `datenschutz.html` is the privacy
notice. Demo pages get their head from `scripts/demo-head.py` (no own preview card, `noindex`);
the customer agent demo may only connect to its own origin. Link preview: `assets/og.png`,
rendered from the page design; `og:url` / `og:image` hold the absolute GitHub Pages URL. The replays resolve their URLs at run
time (`__BASE__/`), so they work under any path; the Meeting KMS app is built for
`/portfolio/demos/meeting-kms/` (`DEMO_BASE`).

Icons: an owl of Athens, own drawing (`assets/owl-silhouette.svg`, `assets/owl-lines.svg`), rendered as
polished chrome in silver × black/white (#BFC4CA, #F5F5F2, #22252A, #717780, deep #0D0E10), lit in
chiaroscuro: `node scripts/make-icons.mjs` rasterises the drawing, `scripts/chrome-owl.py` (pillow,
numpy) rounds it into a cast body and reflects a dark studio in it.
`node scripts/make-og.mjs` renders the link preview `assets/og.png`: ivory, a halftone saddle surface
in cobalt (`scripts/og-dots.png`, white-balanced so it multiplies cleanly onto the ivory, fading out
towards the text), English text,
Cinzel / Cormorant Garamond (`vendor/fonts/`, OFL).

Hosting at another path: rebuild Meeting KMS with `DEMO_BASE=<path>/demos/meeting-kms/` (keep
its `replay.json`, the build empties the folder) and update `og:url` / `og:image` in `index.html`;
the other demos use relative paths.
