#!/usr/bin/env python3
"""Прибрати світлу синювату тінь, яка лишилась по краю спрайта після прибирання фону.

Тінь на фоні #EEF2F5 — світла (яскравість > 140), майже без кольору (насиченість < 35)
і синювата (B ≥ R + 6), лежить у нижній половині спрайта. Прибираємо лише такі пікселі, з'єднані з прозорим фоном,
не далі ніж на MAX_STEPS пікселів від нього: камінь і світлі деталі всередині об'єкта лишаються.

python3 tools/strip_shadow.py assets/buildings/academy_1.png ...   (перезаписує файли; --dry — лише порахувати)
"""
import sys

import numpy as np
from PIL import Image

MAX_STEPS = 40


def strip_image(im):
    """Повертає (зображення без смужки тіні, скільки пікселів прибрано)."""
    im = im.convert("RGBA")
    a = np.asarray(im).astype(np.int16)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    sat = a[..., :3].max(2) - a[..., :3].min(2)
    ys = np.nonzero((al > 0).any(1))[0]
    lower = np.zeros_like(al, dtype=bool)
    if len(ys):
        lower[(ys[0] + ys[-1]) // 2:] = True           # тінь лежить на землі — лише нижня половина спрайта
    shadow = (al > 0) & (sat < 35) & (a[..., :3].mean(2) > 140) & (b >= r + 6) & lower
    region = al == 0
    removed = np.zeros_like(region)
    for _ in range(MAX_STEPS):
        grow = np.zeros_like(region)
        grow[1:] |= region[:-1]; grow[:-1] |= region[1:]
        grow[:, 1:] |= region[:, :-1]; grow[:, :-1] |= region[:, 1:]
        new = grow & shadow & ~removed
        if not new.any():
            break
        removed |= new
        region |= new
    out = np.asarray(im).copy()
    out[..., 3][removed] = 0
    return Image.fromarray(out), int(removed.sum())


def strip(path, dry=False):
    im, n = strip_image(Image.open(path))
    if n and not dry:
        im.save(path, optimize=True)
    return n


if __name__ == "__main__":
    dry = "--dry" in sys.argv
    for p in [x for x in sys.argv[1:] if x != "--dry"]:
        print(f"{strip(p, dry):6d}  {p}")
