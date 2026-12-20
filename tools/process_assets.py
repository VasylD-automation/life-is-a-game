#!/usr/bin/env python3
"""Обробка згенерованих асетів «Життя – це гра»: прибрати фон, обрізати,
вирівняти розмір за типом, стиснути PNG.

Використання:
  pip install rembg onnxruntime pngquant-cli
  python3 tools/process_assets.py assets file1.png [file2.png ...]
Назва вхідного файлу = id з catalog.json (наприклад barracks_1.png).
Файл кладеться в підпапку assets/, яку очікує app.js (див. folder_of).
Превʼю партії: python3 tools/preview_sheet.py preview.jpg assets/buildings/barracks_1.png ...

Типи (за префіксом id):
  figure   outfit_*, family_*        полотно 640×1024, фігура 960 px заввишки, ноги внизу
  building barracks_*, academy_*, workshop_*   полотно 768×960, плитка 704 px завширшки, низ вирівняний
  item     усе інше                  полотно 768×768, вписати в 704×704, низ вирівняний
"""
import shutil
import subprocess
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from rembg import new_session, remove

sys.path.insert(0, str(Path(__file__).parent))
import strip_shadow  # noqa: E402

SESSIONS = {}
MARGIN = 32
# isnet краще тримає фігури людей, u2net — плитки й п'єдестали (isnet «з'їдає» траву)
MODEL = {"figure": "isnet-general-use", "building": "u2net", "item": "u2net"}


def kind_of(name: str) -> str:
    if name.startswith(("outfit_", "family_")):
        return "figure"
    if name.startswith(("barracks_", "academy_", "workshop_", "bank_")):
        return "building"
    return "item"


def folder_of(name: str) -> str:
    """Підпапка assets/ — як у app.js (FOLDER, buildingPic, family)."""
    if name.startswith(("outfit_", "hammer_")):
        return "outfits"
    if name.startswith(("barracks_", "academy_", "workshop_", "bank_", "flag_")):
        return "buildings"
    if name.startswith(("farm_", "deco_", "family_")):
        return "decor"
    if name.startswith(("bg_", "yard_")):
        return "backgrounds"
    if name.startswith("dream_"):
        return "dreams"
    if name.startswith("book_"):
        return "books"
    if name.startswith(("enemy_", "ally_", "dino_", "pirate_", "alien_", "ice_")):
        return "defense"
    return "vehicles"


def repair_mask(rgb: Image.Image, alpha: Image.Image) -> Image.Image:
    """Модель інколи «з'їдає» частину плитки. Фон у нас завжди рівний #EEF2F5,
    тож явно кольорові пікселі далеко від фону — точно об'єкт; і заповнюємо дірки
    всередині силуету (каміння, доріжки), яких не торкається зовнішній фон."""
    arr = np.asarray(rgb).astype(np.int16)
    edge = np.concatenate([arr[:4].reshape(-1, 3), arr[-4:].reshape(-1, 3), arr[:, :4].reshape(-1, 3), arr[:, -4:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    dist = np.abs(arr - bg).sum(2)
    sat = arr.max(2) - arr.min(2)
    a = np.asarray(alpha).copy()
    a[(dist > 60) & (sat > 40)] = 255           # кольорове й далеко від фону (затінений край плитки ~64); синювато-сіра тінь ~16 сюди не потрапляє
    g = arr[:, :, 1]
    a[(dist > 60) & (g > arr[:, :, 0] + 15) & (g > arr[:, :, 2] + 15)] = 255   # трава в тіні техніки: зелена, але бліда (sat ~35)
    # дірки: прозоре, не з'єднане з краєм кадру і не схоже на фон
    solid = Image.fromarray(np.where(a > 128, 255, 0).astype(np.uint8))
    pad = Image.new("L", (solid.width + 2, solid.height + 2), 0)
    pad.paste(solid, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    outside = np.asarray(pad)[1:-1, 1:-1] == 128
    a[(~outside) & (a < 128) & (dist > 25)] = 255
    return Image.fromarray(a.astype(np.uint8))


def cut(img: Image.Image, kind: str) -> Image.Image:
    model = os.environ.get("REMBG_MODEL") or MODEL[kind]   # перевизначити для проблемних аркушів
    if model not in SESSIONS:
        SESSIONS[model] = new_session(model)
    rgb = img.convert("RGB")
    rgb.thumbnail((1100, 1100))   # швидше прибирання фону; на виході однаково ≤ 768 px
    out = remove(rgb, session=SESSIONS[model], post_process_mask=True)
    # прибрати напівпрозорий «туман» тіні: дуже слабку альфу обнуляємо
    a = out.getchannel("A").point(lambda v: 0 if v < 24 else v)
    out = rgb.convert("RGBA")   # колір — з оригіналу: rembg обнуляє RGB там, де вважав фоном
    a = repair_mask(rgb, a)
    out.putalpha(a)
    bbox = a.point(lambda v: 255 if v > 8 else 0).getbbox()   # межі — за виправленою маскою
    return out.crop(bbox)


def place(sprite: Image.Image, kind: str) -> Image.Image:
    w, h = sprite.size
    if kind == "figure":
        cw, ch = 640, 1024
        s = (ch - 2 * MARGIN) / h
        if w * s > cw - 2 * MARGIN:
            s = (cw - 2 * MARGIN) / w
    elif kind == "building":
        cw, ch = 768, 960
        s = (cw - 2 * MARGIN) / w
        if h * s > ch - 2 * MARGIN:
            s = (ch - 2 * MARGIN) / h
            print(f"  ! будівля вища за полотно, зменшено до {s:.2f}")
    else:
        cw, ch = 768, 768
        s = min((cw - 2 * MARGIN) / w, (ch - 2 * MARGIN) / h)
    sprite = sprite.resize((round(w * s), round(h * s)), Image.LANCZOS)
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    x = (cw - sprite.width) // 2
    y = ch - MARGIN - sprite.height
    canvas.alpha_composite(sprite, (x, y))
    if kind != "figure":                      # у фігур тінь під ногами задумана
        canvas, _ = strip_shadow.strip_image(canvas)
    return canvas


def save_small(img: Image.Image, path: Path) -> None:
    """pngquant (якісніше, pip install pngquant-cli), інакше квантування Pillow."""
    img.save(path, optimize=True)
    if shutil.which("pngquant"):
        r = subprocess.run(["pngquant", "--quality=70-95", "--speed=1", "--force", "--skip-if-larger",
                            "--output", str(path), str(path)])
        if r.returncode in (0, 98, 99):
            return
    q = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(path, optimize=True)


def main() -> None:
    assets = Path(sys.argv[1])
    for f in sys.argv[2:]:
        p = Path(f)
        kind = kind_of(p.stem)
        img = place(cut(Image.open(p), kind), kind)
        out_dir = assets / folder_of(p.stem)
        out_dir.mkdir(parents=True, exist_ok=True)
        dst = out_dir / (p.stem + ".png")
        save_small(img, dst)
        print(f"{p.name} → {dst} [{kind}] {img.size[0]}×{img.size[1]}, {dst.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
