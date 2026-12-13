#!/usr/bin/env python3
"""Аркуш карток (квадратні сцени на світлому фоні) → окремі квадратні PNG.

python3 tools/cut_cards.py 3x2 sheet.png OUT_DIR id1 id2 ... [--size 512] [--prefix dream_]  (для знахідок: --prefix "")
Клітинки — зліва направо, згори вниз. Кожна картка обрізається по своїй сцені (без полів фону),
до квадрата по центру, і стискається pngquant.
"""
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from split_sheet import split_grid  # noqa: E402


def card(cell: Image.Image, size: int) -> Image.Image:
    a = np.asarray(cell.convert("RGB")).astype(int)
    edge = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
    m = np.abs(a - np.median(edge, 0)).sum(2) > 30
    rows, cols = np.where(m.mean(1) > 0.5)[0], np.where(m.mean(0) > 0.5)[0]   # рядки/стовпці, що здебільшого — сцена
    box = (cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)
    c = cell.crop(box)
    w, h = c.size
    s = min(w, h) - 8                      # 4 px з кожного боку — прибрати згладжений край
    c = c.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    return c.convert("RGB").resize((size, size), Image.LANCZOS)


def main():
    args = sys.argv[1:]
    size = 512
    prefix = "dream_"
    if "--prefix" in args:
        i = args.index("--prefix"); prefix = args[i + 1]; del args[i:i + 2]
    if "--size" in args:
        i = args.index("--size"); size = int(args[i + 1]); del args[i:i + 2]
    grid, src, out, *ids = args
    cols, rows = map(int, grid.lower().split("x"))
    Path(out).mkdir(parents=True, exist_ok=True)
    img = Image.open(src)
    cells = split_grid(img, cols, rows) if cols * rows > 1 else [img]
    for cid, cell in zip(ids, cells):
        if not cid or cid == "-":
            continue
        p = Path(out) / f"{prefix}{cid}.png"
        card(cell, size).save(p)
        if shutil.which("pngquant"):
            subprocess.run(["pngquant", "--quality=70-92", "--speed=1", "--force", "--output", str(p), str(p)])
        print(p, p.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
