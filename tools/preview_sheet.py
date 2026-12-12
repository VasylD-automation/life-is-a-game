#!/usr/bin/env python3
"""Превʼю партії на шаховому фоні: python3 preview_sheet.py out.jpg a.png b.png ..."""
import sys

from PIL import Image

H = 360


def checker(size, cell=18):
    bg = Image.new("RGBA", size, (245, 245, 245, 255))
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                bg.paste((205, 205, 205, 255), (x, y, x + cell, y + cell))
    return bg


ims = [Image.open(f).convert("RGBA") for f in sys.argv[2:]]
tiles = []
for im in ims:
    s = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    t = checker(s.size)
    t.alpha_composite(s)
    tiles.append(t)
sheet = Image.new("RGB", (sum(t.width for t in tiles) + 10 * (len(tiles) + 1), H + 20), (255, 255, 255))
x = 10
for t in tiles:
    sheet.paste(t.convert("RGB"), (x, 10))
    x += t.width + 10
sheet.save(sys.argv[1], quality=88)
