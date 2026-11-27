#!/usr/bin/env bash
# Builds the Meeting KMS demo into demos/meeting-kms/: the app in demo mode (mocked backend,
# fictional data) plus the autoplay director and a small layout override from demos-src/meeting-kms/.
#
#   MEETING_KMS_DIR  checkout with the demo code (branch demo/autoplay)
#   DEMO_BASE        URL path the demo is served under; must match where this
#                    portfolio is hosted (default: GitHub Pages project site /portfolio/)
set -euo pipefail

portfolio="$(cd "$(dirname "$0")/.." && pwd)"
src="${MEETING_KMS_DIR:-$HOME/projects/meeting_kms_original/Meeting_KMS_OrigianlGIT/Meeting_KMS_Original-demo}"
base="${DEMO_BASE:-/portfolio/demos/meeting-kms/}"
out="$portfolio/demos/meeting-kms"

cd "$src"
VITE_DEMO_MODE=true VITE_BASE_PATH="$base" npx vite build --outDir "$out" --emptyOutDir
cp "$portfolio/demos-src/meeting-kms/director.js" "$portfolio/demos-src/meeting-kms/demo.css" "$out/"

# The director runs after the app's module script (module scripts execute in document order).
python3 - "$out/index.html" <<'EOF'
import sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
if html.count("</head>") != 1:
    sys.exit(f"unexpected index.html in {path}")
inject = ('  <link rel="stylesheet" href="../../demo-kit/demo-kit.css">\n'
          '  <link rel="stylesheet" href="./demo.css">\n'
          '  <script type="module" src="./director.js"></script>\n')
open(path, "w", encoding="utf-8").write(html.replace("</head>", inject + "</head>"))
EOF
python3 "$portfolio/scripts/demo-head.py" "$out/index.html" "Meeting KMS · Demo"
echo "Meeting KMS demo built into $out (base $base)"
