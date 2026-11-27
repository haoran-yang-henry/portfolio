"""Chrome owl icons, palette silver × black/white (#BFC4CA, #F5F5F2, #22252A, #717780, deep #0D0E10).

The silhouette becomes a rounded cast body (distance to the outline, circular cross-section), the
drawing's lines raised ridges. The body reflects a dark studio: a large area light upper left, a
softbox above, strip lights, a back light on the shadow side, so the owl reads in chiaroscuro.
A fine dark outline keeps the shape on light backgrounds, the back light on dark ones.
Usage: python3 scripts/chrome-owl.py <silhouette png> <lines png> <assets dir>   (pillow, numpy)
Called by scripts/make-icons.mjs, which rasterises assets/owl-silhouette.svg and owl-lines.svg.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

BLACK = np.array([0x0D, 0x0E, 0x10], float)
INK = np.array([0x22, 0x25, 0x2A], float)
GRAY = np.array([0x71, 0x77, 0x80], float)
SILVER = np.array([0xBF, 0xC4, 0xCA], float)
WHITE = np.array([0xF5, 0xF5, 0xF2], float)


def blur8(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), float) / 255


def box(a, r, axis):
    """Mean over 2r+1 samples along one axis (edges clamped), via cumulative sums."""
    pad = [(0, 0), (0, 0)]
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis)
    n = c.shape[axis]
    return (np.take(c, range(2 * r + 1, n), axis=axis) - np.take(c, range(0, n - 2 * r - 1), axis=axis)) / (2 * r + 1)


def fblur(a, sigma):
    """Float Gaussian blur, approximated by three box blurs per axis."""
    r = max(1, int(round((np.sqrt(4 * sigma * sigma + 1) - 1) / 2)))
    for _ in range(3):
        a = box(box(a, r, 0), r, 1)
    return a


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def chrome(mask: Image.Image, lines: np.ndarray, outline: float = 0.006) -> Image.Image:
    N = mask.width
    # distance to the outline by repeated erosion, 2 px per step
    dist, cur = np.zeros((N, N)), mask
    while True:
        a = np.asarray(cur, float) / 255
        if not a.any():
            break
        dist += a * 2
        cur = cur.filter(ImageFilter.MinFilter(5))
    dist = fblur(dist, 3)
    R = dist.max()
    h = R * np.sqrt(np.clip(1 - (1 - np.clip(dist / R, 0, 1)) ** 2, 0, 1))   # round cross-section
    h = fblur(h + 8 * blur8(lines * (dist > 2), N / 300), 1.5)               # raised ridges
    gy, gx = np.gradient(h)
    ln = np.sqrt(gx ** 2 + gy ** 2 + 1)
    nx, ny, nz = -gx / ln, -gy / ln, 1 / ln
    rx, ry = 2 * nz * nx, 2 * nz * ny                                         # reflected view ray
    c = np.full_like(rx, 0.06)                                                # dark studio
    c += 0.85 * smooth(0.05, 0.6, -(0.75 * rx + 0.65 * ry))                   # area light, upper left
    c += 0.55 * smooth(-0.3, -0.55, ry + 0.06 * np.sin(4 * rx))               # softbox above
    c += 0.8 * np.exp(-((rx - 0.45 + 0.05 * np.sin(5 * ry)) ** 2) / 0.004)   # strip light right
    c += 0.3 * np.exp(-((rx + 0.6) ** 2) / 0.006) * smooth(0.4, 0.0, ry)      # strip light left
    c += 0.35 * (1 - nz) ** 3                                                 # grazing edges
    c += 1.1 * (1 - nz) ** 2 * smooth(0.0, 0.5, 0.7 * rx + 0.7 * ry)          # back light, shadow side
    c = np.clip(c, 0, 1) ** 1.15
    rgb = np.zeros(c.shape + (3,))
    stops = [(0.0, BLACK), (0.22, INK), (0.5, GRAY), (0.78, SILVER), (1.0, WHITE)]
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        t = np.clip((c - p0) / (p1 - p0), 0, 1)[..., None]
        rgb = np.where(((c >= p0) & (c <= p1))[..., None], c0 * (1 - t) + c1 * t, rgb)
    owl = Image.fromarray(np.dstack([rgb, blur8(np.asarray(mask, float) / 255, 1.2) * 255]).astype(np.uint8), "RGBA")
    # a fine dark outline under the owl
    ring = mask.filter(ImageFilter.MaxFilter(2 * int(N * outline) + 1)).filter(ImageFilter.GaussianBlur(1))
    result = Image.new("RGBA", (N, N), tuple(int(v) for v in INK) + (255,))
    result.putalpha(ring)
    result.alpha_composite(owl)
    return result


def tight(owl: Image.Image, margin: float) -> Image.Image:
    """Square crop around the owl."""
    x0, y0, x1, y1 = owl.getchannel("A").getbbox()
    side = int(max(x1 - x0, y1 - y0) * (1 + margin))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    return owl.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2))


if __name__ == "__main__":
    mask = Image.open(sys.argv[1]).convert("L").point(lambda v: 255 if v > 127 else 0)
    lines = np.asarray(Image.open(sys.argv[2]).convert("L"), float) / 255
    out = Path(sys.argv[3])
    owl = chrome(mask, lines)
    small = tight(owl, 0.04)
    for size, name in ((32, "favicon-32.png"), (16, "favicon-16.png")):
        small.resize((size, size), Image.LANCZOS).save(out / name)
    loose = tight(owl, 0.22)
    loose.resize((512, 512), Image.LANCZOS).save(out / "icon-512.png")
    touch = Image.new("RGBA", loose.size, tuple(int(v) for v in WHITE) + (255,))  # iOS needs it opaque
    touch.alpha_composite(loose)
    touch.resize((180, 180), Image.LANCZOS).save(out / "apple-touch-icon.png")
    print("icons ->", out)
