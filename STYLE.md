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

- **Nano Banana Pro** · 2k · 1:1. Додатково: GPT Image 2.5 з прозорим фоном для фіналу.
- **Референс:** завжди прикріплювати затверджену Казарму. Роль: `Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building.`
- **Фон:** простий світлий `#EEF2F5`, потім прибрати фон. Або одразу прозорий у GPT Image 2.5.
- **Назва файлу** = id з `catalog.json` (наприклад `tank_t34_2.png`).

## Шаблони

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

### Техніка / юніт (на маленькому круглому п'єдесталі)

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
Image 2 (from the 2nd costume on): the hero — keep the same body proportions, face, hair and pose exactly; change only the costume.

Full-body game character of an original young superhero commander, a cheerful 7-year-old boy with short light-brown hair, chunky toy-figure proportions (big head, short sturdy body), confident heroic pose with fists on hips, three-quarter view.
Costume: <COSTUME DESCRIPTION>.
Style: stylized 3D toy figure, soft rounded forms, matte vinyl surfaces, soft global illumination, warm key light from the upper left, gentle rim light.
Plain flat light background #EEF2F5, full body visible with empty space around, small soft contact shadow under the feet.
Use case: a playable hero avatar in a kids' game; costumes will be swapped while the character stays identical.
Constraints: original design, not resembling any existing comic or movie superhero; no logos except the hero's own emblem (a white star in a blue circle); no text; no weapons that look real — gadgets only.
```

## Правила серії

1. Перший затверджений кадр кожної серії (перший костюм, перший танк) стає **другим референсом** для решти серії.
2. Рівні покращень (`_1`, `_2`, `_3`) робити **правкою** базового кадру: `Same model, same angle and pad. Change only: <що додається>.` Так техніка не «перемальовується».
3. Що не пройшло — перегенерувати, а не «приймати як є»: різнобій стилю на мапі видно одразу.
