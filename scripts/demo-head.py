"""Head of a demo page for the public site: not indexed, no social-media card of its own.

Usage: python3 scripts/demo-head.py <index.html> "<description>"

Sets the title, removes Open Graph / Twitter / author meta tags (the demos are reached through the portfolio,
whose own preview card is the one to share), sets the description and adds
<meta name="robots" content="noindex, nofollow">. Safe to run more than once.
"""

import re
import sys

path, description = sys.argv[1], sys.argv[2]
html = open(path, encoding="utf-8").read()
if html.count("</head>") != 1:
    sys.exit(f"unexpected head in {path}")
html = re.sub(r'[ \t]*<meta\s+(?:property="og:[^"]*"|name="twitter:[^"]*"|name="author")[^>]*>\s*\n?', "", html)
html = re.sub(r'[ \t]*<meta\s+name="robots"[^>]*>\s*\n?', "", html)
html = re.sub(r'[ \t]*<meta\s+name="description"[^>]*>\s*\n?', "", html)
head = (f'  <meta name="description" content="{description}">\n'
        '  <meta name="robots" content="noindex, nofollow">\n')
html = html.replace("</head>", head + "</head>")
html = re.sub(r"<title>.*?</title>", f"<title>{description}</title>", html, count=1, flags=re.S)
open(path, "w", encoding="utf-8").write(html)
