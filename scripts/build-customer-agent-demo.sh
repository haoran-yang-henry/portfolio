#!/usr/bin/env bash
# Builds demos/customer-agent/: the real NordElektro frontend (copied unchanged) plus the
# demo module, the recorded answers from the evaluation run and the "Technik dahinter" panel.
#
#   CUSTOMER_AGENT_DIR  checkout of customer-chatbot
set -euo pipefail

portfolio="$(cd "$(dirname "$0")/.." && pwd)"
src="${CUSTOMER_AGENT_DIR:-$HOME/personal-projects/customer-chatbot}"
out="$portfolio/demos/customer-agent"

rm -rf "$out"
mkdir -p "$out"
cp "$src"/frontend/public/* "$out"/
cp "$portfolio"/demos-src/customer-agent/{demo.js,hood.js,demo.css} "$out"/
python3 "$portfolio/demos-src/customer-agent/build_cases.py" "$src" "$out/cases.js"
# The "Technik dahinter" facts come from the agent's own code: run inside its virtualenv.
"$src/.venv/bin/python" "$portfolio/demos-src/customer-agent/build_tech.py" "$src" "$out/tech.js"

# Load the demo kit stylesheet and the demo module before the app (module scripts run in order).
python3 - "$out/index.html" <<'EOF'
import re
import sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
anchor = '<script type="module" src="app.js"></script>'
if html.count(anchor) != 1:
    sys.exit(f"expected exactly one app.js script tag in {path}")
inject = ('<link rel="stylesheet" href="../../demo-kit/demo-kit.css">\n  '
          '<link rel="stylesheet" href="demo.css">\n  '
          '<script type="module" src="demo.js"></script>\n  ')
html = html.replace(anchor, inject + anchor)
# The demo copy loads the demo kit's font from this site: allow same-origin fonts only.
csp = "default-src 'none';"
if html.count(csp) != 1:
    sys.exit(f"expected the CSP default-src in {path}")
html = html.replace(csp, "default-src 'none'; font-src 'self';")
# The demo answers from recordings: it never needs the hosted backend (or any other origin).
connect = re.search(r"connect-src [^;]*;", html)
if not connect:
    sys.exit(f"expected a connect-src in {path}")
html = html.replace(connect.group(0), "connect-src 'self';")
open(path, "w", encoding="utf-8").write(html)
EOF
python3 "$portfolio/scripts/demo-head.py" "$out/index.html" "Kundenservice-Agent · Demo"
echo "Customer agent demo built into $out"
