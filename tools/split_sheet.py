#!/usr/bin/env python3
"""Розрізати аркуш (сітка COLSxROWS на рівному фоні) на клітинки за проміжками.

python3 tools/split_sheet.py 3x2 sheet.png OUT_DIR name
→ OUT_DIR/name_0.png … name_5.png (зліва направо, згори вниз)
Межу між клітинками шукаємо там, де найменше «не-фонових» пікселів, біля номінальної лінії сітки.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def split_grid(img, cols, rows):
    a = np.asarray(img.convert("RGB")).astype(int)
    h, w, _ = a.shape
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    m = np.abs(a - np.median(border, 0)).sum(2) > 40
    col, row = m.sum(0), m.sum(1)

    def cuts(prof, n, size):
        out = [0]
        for k in range(1, n):
            c, win = int(size * k / n), int(size * 0.12)
            out.append(c - win + int(np.argmin(prof[c - win:c + win])))
        return out + [size]

    xs, ys = cuts(col, cols, w), cuts(row, rows, h)
    return [img.crop((xs[c], ys[r], xs[c + 1], ys[r + 1])) for r in range(rows) for c in range(cols)]


if __name__ == "__main__":
    grid, src, out, name = sys.argv[1:5]
    cols, rows = map(int, grid.lower().split("x"))
    Path(out).mkdir(parents=True, exist_ok=True)
    for k, cell in enumerate(split_grid(Image.open(src), cols, rows)):
        cell.save(Path(out) / f"{name}_{k}.png")
    print(name, cols * rows, "cells")
