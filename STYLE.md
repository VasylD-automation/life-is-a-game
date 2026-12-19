# Стиль графіки — «Життя – це гра»

**Затверджено:** 3D-іграшка (тестова Казарма-фортеця, 02.12.2026). Цей файл — еталон для **кожного** промпта.

## Style DNA

```text
Medium & technique: stylized 3D render, chunky toy-like proportions, soft rounded bevels on every edge, matte vinyl-toy surfaces with subtle hand-made unevenness
Shape language:     rounded and soft, slightly oversized details (doors, cannons, flags), thick walls, short and stocky silhouettes, readable at small size
Palette & light:    warm grey-violet stone #8E8A96, wood #8B4A2B, grass #7DB84A, accent red #E2453C and blue #2F6FDB; soft global illumination, warm key light from the upper left, gentle rim light, short soft contact shadow only
Reject list:        photoreal textures, long cast shadows outside the tile, harsh specular shine, thin spiky details, text, logos, national insignia, people unless asked
```

## Модель і параметри

- **Nano Banana Pro** · 2k · 1:1 для одиночних кадрів; **4k** для аркушів. Додатково: GPT Image 2.5 з прозорим фоном для фіналу.
- **Референс:** завжди прикріплювати затверджену Казарму. Роль: `Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building.`
- **Фон:** простий світлий `#EEF2F5`, потім прибрати фон. Або одразу прозорий у GPT Image 2.5.
- **Назва файлу** = id з `catalog.json` (наприклад `tank_t34_2.png`).

## ID-блок героя (дослівно в кожному промпті героя)

Герой схожий на Марка. Фото Марка — лише для першого кадру (`outfit_start`); далі референс — затверджений `outfit_start.png`.

```text
a cheerful 7-year-old boy with a very short dark-brown buzz-cut (slightly longer on top), a round face with full soft cheeks and a light rosy blush, light grey-blue eyes, straight dark eyebrows, a small straight nose, ears that stick out slightly, a gentle closed-mouth smile, fair skin
```

## Одиночні шаблони

### Будівля (на плитці)

```text
Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building.

Isometric game asset for a kids' base-building game: <BUILDING DESCRIPTION> standing on a single rounded square grass tile with thick soft edges, fixed three-quarter isometric view from the upper right.
Style: stylized 3D render, chunky toy-like proportions, soft rounded bevels, matte vinyl-toy surfaces, soft global illumination, warm key light from the upper left, gentle rim light, short soft contact shadow under the tile only.
Palette: stone #8E8A96, wood #8B4A2B, grass #7DB84A, accents red #E2453C and blue #2F6FDB.
Plain flat light background #EEF2F5, the asset centered with generous empty space around it.
Use case: a building sprite placed on a game map; it must match a series of assets in the same style.
Constraints: no long cast shadow, no characters, no text, no logos or insignia, nothing outside the single tile.
```

Розмір будівлі росте зі стадією: стадія 1 займає приблизно половину плитки, стадія 10 — всю плитку й тягнеться вгору. Плитка завжди та сама. На Казармі **немає прапора** — він окремий спрайт (`flag_up.png` / `flag_down.png`).

### Техніка / юніт (з 13.12 — БЕЗ підставки)

З 13.12 техніка стоїть на площадках (бетон, вода, платформи), тому трав'яний кружок під нею прибрано. Нові юніти: замість «standing on a small round grass pad…» писати «standing directly on the plain background with only a small soft contact shadow under its wheels/tracks»; кораблі — «hull cut cleanly at the waterline with a thin band of white foam». Шаблон нижче — історичний, з підставкою.

### Техніка / юніт (старий шаблон, з підставкою)

```text
Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building.

Isometric game asset for a kids' base-building game: <VEHICLE DESCRIPTION, UPGRADE LEVEL DETAILS> standing on a small round grass pad with a soft thick edge, fixed three-quarter isometric view, facing lower left.
Style: stylized 3D toy model, chunky and cute proportions (slightly short and wide), soft rounded bevels, matte vinyl-toy surfaces, soft global illumination, warm key light from the upper left, short soft contact shadow only.
Plain flat light background #EEF2F5, centered with generous empty space.
Use case: a unit sprite on a game map, part of a consistent series.
Constraints: no crew or people, no text, no numbers, no national insignia — only a small round emblem with a white star on a blue circle, no long shadow.
```

### Герой (костюм)

```text
Image 1: style reference only — match the rendering, materials, lighting and palette.
Image 2: the hero (approved outfit_start.png) — keep the same face, hair, body proportions and pose exactly; change only the costume.

Full-body game character of an original young superhero commander, <HERO ID BLOCK>, chunky toy-figure proportions (big head, short sturdy body), confident heroic pose with fists on hips, three-quarter view.
Costume: <COSTUME DESCRIPTION>.
Style: stylized 3D toy figure, soft rounded forms, matte vinyl surfaces, soft global illumination, warm key light from the upper left, gentle rim light.
Plain flat light background #EEF2F5, full body visible with empty space around, small soft contact shadow under the feet.
Use case: a playable hero avatar in a kids' game; costumes will be swapped while the character stays identical.
Constraints: original design, not resembling any existing comic or movie superhero; no logos except the hero's own emblem (a white star in a blue circle); no text; no weapons that look real — gadgets only; the hammer is a separate sprite, not in his hands.
```

### Родина (тато, мама)

```text
Image 1: style reference only — match the rendering, materials, lighting and palette.
Image 2: the hero (approved outfit_start.png) — match his toy-figure style, face style and rendering exactly; this is his <father / mother>, the same family look.
Image 3 (optional): a photo of the real <dad / mom> — use only hair colour, hairstyle, beard and glasses as cues; stylize into the toy figure, not a realistic portrait.

Full-body game character of the hero's <dad / mom>, <AGE, HAIR, FEATURES>, chunky toy-figure proportions in the same style as the hero but adult (head about one quarter of body height), <POSE>, three-quarter view.
Clothing: <CLOTHING>.
Style: stylized 3D toy figure, soft rounded forms, matte vinyl surfaces, soft global illumination, warm key light from the upper left, gentle rim light.
Plain flat light background #EEF2F5, full body visible with empty space around, small soft contact shadow under the feet.
Use case: a family figure standing next to buildings on the map of a kids' base-building game; must look like part of one consistent series with the hero.
Constraints: not a superhero costume, no cape, no weapons, no text, no logos.
```

## Аркуші (кілька картинок за одну генерацію)

Аркуш дає кілька асетів за раз і тримає їх у єдиному стилі. Nano Banana Pro · **4k** · формат під сітку. Кожна клітинка після нарізки має бути не менше ~1000 px.

**Загальний блок для кожного аркуша** (вставляється перед `Style:`):

```text
Layout: a <COLUMNS>×<ROWS> sprite sheet with wide, even gutters of plain background #EEF2F5 between cells; every asset centered in its own cell at the same scale and the same camera angle; no borders, no frames, no numbers, no captions.
```

| Що | Сітка · формат | Як |
|---|---|---|
| Техніка: база + 5 покращень | 3×2 · 3:2 | клітинка 1 — база, кожна наступна = попередня + одне покращення; модель, кут і п'єдестал однакові |
| Будівлі: стадії | 3×2 · 3:2 (стадії 2–7), 2×2 · 1:1 (8–10 + запас) | попередня затверджена стадія — Image 2; плитка та сама, будівля росте |
| Костюми героя | 2×2 · 1:1 | Image 2 — `outfit_start.png`; той самий хлопчик і поза в кожній клітинці, різні костюми |
| Ферма з рівнями | 2×2 · 1:1 | база + 3 рівні одного товару |
| Декор, дрібні товари | 3×3 · 1:1 | різні предмети, кожен на своїй плитці чи п'єдесталі |

**Опис клітинок** — пронумерований список зліва направо, згори вниз: `Cell 1 (top left): …`, `Cell 2: …`. Для покращень кожна клітинка називає лише **нове видиме** («+ two exhaust pipes and a ribbed engine grille at the rear»).

**Нарізка:** спершу прибрати фон з усього аркуша, потім різати по сітці на файли з назвами з `catalog.json` (скрипт `tools/split_sheet.py` у репо або Magnific `images_split_grid`).

**Якщо одна клітинка невдала** — правка цієї клітинки (`Change only cell N: …`), а не перегенерація аркуша. Якщо невдалі дві й більше — перегенерувати аркуш.

## Правила серії

1. Перший затверджений кадр кожної серії (перший костюм, перший танк) стає **другим референсом** для решти серії.
2. Рівні покращень робити **одним аркушем** або **правкою** базового кадру: `Same model, same angle and pad. Change only: <що додається>.` Так техніка не «перемальовується».
3. Що не пройшло — перегенерувати, а не «приймати як є»: різнобій стилю на мапі видно одразу.
4. Кожне покращення має бути видно на маленькому спрайті: потовщення, нові деталі, більший ствол, а не лише колір.

## Знахідки й карта експедицій (13.12.2026)

- **Знахідки** (`assets/finds/<id>.png`, 512×512, id з `expeditions.json`): аркуш 3×2 (4k, 3:2) із шести квадратних карток-сцен; у кожній один іграшковий предмет на круглому дерев'яному п'єдесталі, фон картки — пастельний градієнт кольору типу (ярмарок жовто-зелений, порятунок персиковий, розвідка блакитно-пісочний, торгівля бірюзовий, наука лавандовий). Рідкісна — кілька золотих іскорок, легендарна — золоте сяйво й кільце іскор. Нарізка: `python3 tools/cut_cards.py 3x2 sheet.png assets/finds id1 … id6 --prefix ""`.
- **Фон карти** (`assets/backgrounds/map.png`, 1920×1080): діорама-острів з п'ятьма зонами за типами (ферма — вгорі, гори з рятувальною станцією — праворуч угорі, плато з злітною смугою — праворуч унизу, пристань — ліворуч унизу, лабораторія — ліворуч угорі), посередині спокійний луг із озером. Без тексту й іконок: точки-кнопки малює гра.

## Оборона-шахи («Іржавий легіон»)
- Фігури ворога `assets/defense/enemy_<k|q|r|b|n|p>.png`: іржаві іграшкові роботи (командир, великий мех, танк, дрон, павук, болт-солдат). Палітра: іржа #B5651D, темне залізо #4A4A52, червоні очі #E2453C. Без п'єдесталу, лише мала контактна тінь.
- Піхотинець Марка `assets/defense/ally_p.png`: іграшковий солдатик у синьому з прапорцем; єдина емблема — біла зірка в синьому колі.
- Дошка `assets/backgrounds/chess_board.png` 1024², 8×8, зібрана з двох світлих і двох темних плиток (низький контраст, щоб фігури читались). Без рамки й координат — їх малює код.
- Роутинг у `tools/process_assets.py`: префікси `enemy_`/`ally_` → `assets/defense`.

## Лабораторія (19.12.2026)
- `assets/lab/` 512²: картки місій `<missionId>.png` (c1…r3, id з `lab.json`), іконки треків `track_<circuit|magnet|light|solder|robot>.png`, `lab_badge.png` (досягнення «Юний інженер»), `lab_hub.png`, `lab_goggles.png` (правила безпеки).
- Формат як у знахідок: іграшковий предмет на круглому дерев'яному п'єдесталі, пастельний градієнт за треком (електрика жовтий, магніти рожевий, світло й звук блакитний, паяння персиковий, роботи лавандовий). Нарізка: `python3 tools/cut_cards.py 3x2 sheet.png assets/lab id1 … id6 --prefix ""`.

## Фракції оборони (19.12.2026)
- `assets/defense/<art>_<k|q|r|b|n|p>.png` (768², прозорий фон): `dino` (🦖 палітра зелений #5FA04E, пісочний, помаранчевий), `pirate` (⚓ дерево, кремові вітрила, червоний, синій), `alien` (👽 фіолетовий #7A4FB5, бірюзове сяйво, лаймовий), `ice` (🧊 крижано-блакитний, білий, темно-синій). Іржавий легіон лишається `enemy_*`.
- Ролі: k вожак/командир/король, q найбільша фігура (Тиранозавр, галеон, мати-тарілка, мамонт), r броньований «танк», b літун, n швидкий бігун/вершник, p дрібний солдатик.
- Генерація: Nano Banana 3, 4k 3:2, аркуш 3×2 (рядок 1: k q r, рядок 2: b n p), референс стилю 7f2495b9…; різання `tools/split_sheet.py`, потім `tools/process_assets.py` (префікси dino_/pirate_/alien_/ice_ → assets/defense). Для світлого «ice» не запускати `strip_shadow.py` (з'їдає лід); дрібні відірвані шматки прибирати за компонентами зв'язності.
