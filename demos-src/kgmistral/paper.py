"""Page images and highlight boxes for the "Im Paper" steps of the KGMistral demo.

Usage: python3 paper.py <dl4kg_paper2.pdf> <demos/kgmistral>

Source: "KGMistral: Towards Boosting the Performance of Large Language Models for Question
Answering with Knowledge Graph Integration", DL4KG @ KDD 2024, CEUR-WS Vol-3894, paper 2,
CC BY 4.0 (https://ceur-ws.org/Vol-3894/dl4kg_paper2.pdf).

Text boxes come from the PDF's own text layer (pdftotext -bbox-layout). Figure 2 is an
image without text, so its two node positions are measured by hand (in PDF points).
Writes assets/paper-p4.png, assets/paper-p5.png and paper.js.
"""

import html
import json
import re
import subprocess
import sys
from pathlib import Path

PAGE_W, PAGE_H = 595.276, 841.89
DPI = 200
PAD = 1.8  # points around a highlighted text run

# Figure 2 (page 4), measured on the rendered page: ellipse centre and radii in points
DURST = (152.8, 136.6, 44, 44)
FIELD = (268.8, 218.0, 54, 44)


def text_lines(pdf: Path, page: int) -> list[list[tuple]]:
    out = subprocess.run(
        ["pdftotext", "-f", str(page), "-l", str(page), "-bbox-layout", str(pdf), "-"],
        capture_output=True, text=True, check=True,
    ).stdout
    lines = []
    for line in re.finditer(r"<line [^>]*>(.*?)</line>", out, re.S):
        words = [
            (float(a), float(b), float(c), float(d), html.unescape(w))
            for a, b, c, d, w in re.findall(
                r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', line.group(1)
            )
        ]
        if words:
            lines.append(words)
    return lines


def text(line) -> str:
    return " ".join(w[4] for w in line)


def find(lines, needle: str) -> int:
    for i, line in enumerate(lines):
        if needle in text(line):
            return i
    raise SystemExit(f"not found on page: {needle!r}")


def run(line, first: str | None = None, last: str | None = None) -> tuple:
    """Box from the word starting with `first` (last such word) to the word starting with `last`."""
    words = line
    if first:
        start = max(i for i, w in enumerate(words) if w[4].startswith(first))
        words = words[start:]
    if last:
        end = next(i for i, w in enumerate(words) if w[4].startswith(last))
        words = words[: end + 1]
    return (words[0][0] - PAD, min(w[1] for w in words) - PAD, words[-1][2] + PAD, max(w[3] for w in words) + PAD)


def union(*boxes) -> tuple:
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def frac(box) -> dict:
    x0, y0, x1, y1 = box
    return {"x": round(x0 / PAGE_W, 5), "y": round(y0 / PAGE_H, 5), "w": round((x1 - x0) / PAGE_W, 5), "h": round((y1 - y0) / PAGE_H, 5)}


def ellipse(cx, cy, rx, ry) -> dict:
    return frac((cx - rx, cy - ry, cx + rx, cy + ry))


def main(pdf: Path, out: Path) -> None:
    (out / "assets").mkdir(parents=True, exist_ok=True)
    for page in (4, 5):
        subprocess.run(
            ["pdftoppm", "-f", str(page), "-l", str(page), "-r", str(DPI), "-png", "-singlefile", str(pdf), str(out / "assets" / f"paper-p{page}")],
            check=True, capture_output=True,
        )

    p4 = text_lines(pdf, 4)
    heading = p4[find(p4, "3.3. Extraction of relevant triples")]
    q1 = find(p4, "the question ”Who is working in the same")
    q2 = find(p4, "two-hope graph traversal")
    t3 = find(p4, "SPARQL Template 3 is created")
    t3_lines = [p4[t3], p4[t3 + 1], p4[t3 + 2]]
    if not text(t3_lines[-1]).endswith("original head entity."):
        raise SystemExit("unexpected line break around Template 3")

    p5 = text_lines(pdf, 5)
    cell_top = p5[find(p5, "SPARQL Template 3")]
    select_outer = find(p5, "SELECT ?otherHeadEntity ?tailEntity")
    inner_open = select_outer + 2  # "{{" after "WHERE {{"
    hop2 = find(p5, "?otherHeadEntity <relation_uri> ?tailEntity .")
    inner_close = hop2 - 1  # "}}" before the outer pattern
    filt = find(p5, "FILTER (?otherHeadEntity")
    cell_bottom = p5[filt + 1]  # closing "}}"
    inner = union(*(run(p5[i]) for i in range(inner_open, inner_close + 1)))

    data = {
        "citation": "KGMistral · DL4KG @ KDD 2024 · CEUR-WS Vol. 3894 · CC BY 4.0",
        "pages": {
            "4": {"src": "assets/paper-p4.png", "label": "S. 4"},
            "5": {"src": "assets/paper-p5.png", "label": "S. 5"},
        },
        "aspect": PAGE_W / PAGE_H,
        "regions": {
            "figure": frac((96, 86, 500, 452)),
            "paragraph": frac((62, heading[0][1] - 10, 536, t3_lines[-1][0][3] + 10)),
            "template": frac((112, cell_top[0][1] - 14, 585, cell_bottom[0][3] + 30)),  # room for the Hop labels
        },
        "marks": {
            "durst": ellipse(*DURST),
            "field": ellipse(*FIELD),
            "twoHop": [frac(run(p4[q1], first="”Who")), frac(run(p4[q2], last="answers."))],
            "template3": [frac(run(line)) for line in t3_lines],
            "cell": frac((121, cell_top[0][1] - 6, 475, cell_bottom[0][3] + 20)),
            "hop1": frac((inner[0] - 4, inner[1], 472, inner[3])),
            "hop2": frac(run(p5[hop2])),
            "filter": frac(run(p5[filt])),
        },
    }
    (out / "paper.js").write_text(
        "// Generated by demos-src/kgmistral/paper.py from the published paper (CC BY 4.0). Do not edit.\n"
        f"export const PAPER = {json.dumps(data, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )
    print(f"pages 4-5 at {DPI} dpi, {sum(len(v) if isinstance(v, list) else 1 for v in data['marks'].values())} marks -> {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
