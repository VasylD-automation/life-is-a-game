#!/usr/bin/env python3
"""Промпти етапу 1 «База й ферма» за STYLE.md → art/stage1.json.

Кожен запис: id (= назва файлу або аркуша), kind (single | sheet2x2), files (що вирізати з результату),
model params, refs (ролі референсів). Генерація — Higgsfield nano_banana_3.
"""
import json
from pathlib import Path

REF = {
    "style": "7f2495b9-dc6d-4455-b8e8-3785aa4b823c",      # затверджена Казарма-фортеця
    "hero": "fd7e11fe-23fb-4105-8196-84d5a09b72d5",       # outfit_start
    "barracks_1": "6ea4ec08-a9cc-49c9-9931-1331a837d7b2",
    "academy_1": "43d25b45-cdf7-4bec-9a10-364db8e838ff",  # job id виправленої Академії
    "workshop_1": "0dd22e80-90e8-4fa5-95ef-b56902bebb2d",
}

STYLE = ("Style: stylized 3D render, chunky toy-like proportions, soft rounded bevels, matte vinyl-toy surfaces, "
         "soft global illumination, warm key light from the upper left, gentle rim light, short soft contact shadow only. "
         "Palette: stone #8E8A96, wood #8B4A2B, grass #7DB84A, accents red #E2453C and blue #2F6FDB.")
BG = "Plain flat light background #EEF2F5, the asset centered with generous empty space around it."
NO = "no text, no letters, no numbers, no logos, no national insignia, no people unless described, no long cast shadow"

# ---------- будівлі ----------
BUILD = {
    "barracks": ("Barracks (training camp of a young hero commander)", [
        "a small field camp: two chunky canvas army tents side by side, a wooden pull-up bar, a short log fence and a stack of round training stones",
        "a small sturdy wooden log barracks with a plank roof and a big wooden door, a pull-up bar and a straw training dummy beside it",
        "a wooden log barracks surrounded by a short pointed-log palisade with an open gate, a training dummy and a small wooden watch post",
        "a small stone fortress with thick grey-violet stone walls, two round corner towers with red cone roofs and a big wooden gate",
        "a bigger stone fortress with four round towers with red cone roofs, battlements, an inner training yard with a small cannon",
        "a stone fortress wall at the back with a big arched tank hangar in front: rounded metal roof, open doors, a chunky toy tank peeking out",
        "a tank hangar beside a small training ground with tyre tracks, a dirt ramp, sandbag walls and a round water tower",
        "a compact military base: a headquarters building with a radio antenna, a tank hangar, a watchtower and sandbag walls",
        "a grand military base filling the whole tile: big headquarters with a blue roof and a radar dish, two hangars, a watchtower, a chunky toy tank and a jeep parked in front",
    ]),
    "academy": ("Academy of knowledge (school of a young hero)", [
        "an open wooden shelter with a plank roof over two small school desks and a blank chalkboard on an easel, with the small stone campfire ring beside it",
        "a small one-room wooden schoolhouse with a red roof, square windows and a little brass bell above the door",
        "a bigger stone-and-wood schoolhouse with a tall bell tower with a brass bell and a big globe on a stand by the entrance",
        "a stone library with tall arched windows, two columns at the entrance, stacks of chunky books visible through the windows and a blue roof",
        "the stone library grown with a side wing and a big globe on top of a small roof dome",
        "a grand university hall with columns, wide entrance steps, two wings, a dome and a round stained-glass window",
        "the university hall plus a laboratory annex with a glass roof, glowing green flasks visible inside and a small chimney with a puff of steam",
        "a university campus with a white observatory tower whose domed roof is open with a telescope poking out",
        "a grand academy campus filling the whole tile: university hall, library wing and a huge observatory dome with a big brass telescope pointing at the sky, a small planet model on a pedestal",
    ]),
    "workshop": ("Workshop of a young engineer", [
        "a small wooden shed workshop with an open front showing a workbench with a vise, tools hanging on the wall, big gears leaning outside and a red toolbox",
        "a stone-and-wood blacksmith forge with a chimney, glowing orange coals, an anvil on a tree stump in front and a water barrel",
        "the forge with a big wooden water wheel on its side turning in a little blue stream, gears connected to it",
        "a two-storey brick workshop with big brass gears on the wall, a small crane hook and crates of parts",
        "a metal machine hall with a sawtooth roof, a conveyor belt with gears, a chimney and an open garage door with a lathe inside",
        "a workshop with an electric lab wing: a tall copper coil tower with small friendly blue sparks, cables to the roof and glowing light bulbs",
        "the electric lab with a big round generator drum, power cables on poles, solar panels on the roof and glowing blue windows",
        "a robot factory: a large hall with a conveyor belt carrying cute toy robot parts, a robotic arm on the roof and two chimneys",
        "a grand robot factory complex filling the whole tile: two halls, a big robotic arm, a giant friendly robot statue at the gate, conveyor bridges and glowing blue windows",
    ]),
}


def building_req(bid, stage, desc, title):
    share = "about half of the tile" if stage <= 2 else (
        "most of the tile" if stage <= 6 else "almost the whole tile, rising taller" if stage <= 9 else "the whole tile, tall and impressive")
    prompt = (
        "Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building. "
        f"Image 2: the same building at stage 1 — match the exact grass tile shape, tile size, camera angle and overall scale; the building has grown since then.\n\n"
        f"Isometric game asset for a kids' base-building game: {title}, stage {stage} of 10 — {desc}; it occupies {share}. "
        "It stands on a single rounded square grass tile with thick soft edges, fixed three-quarter isometric view from the upper right.\n"
        f"{STYLE}\n{BG}\n"
        "Use case: a building sprite on a game map; each stage must look like the same building grown bigger.\n"
        f"Constraints: no flag or flagpole, {NO}, nothing outside the single tile."
    )
    return {"id": f"{bid}_{stage}", "kind": "single", "files": [f"{bid}_{stage}"],
            "params": {"model": "nano_banana_3", "resolution": "2k", "aspect_ratio": "1:1", "prompt": prompt,
                       "medias": [{"role": "image_references", "value": REF["style"]},
                                  {"role": "image_references", "value": REF[f"{bid}_1"]}]}}


# ---------- предмети на п'єдесталі ----------
def item_prompt(desc, extra_refs=""):
    return (
        "Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building. "
        f"{extra_refs}\n\n"
        f"Isometric game asset for a kids' base-building game: {desc}, standing on a small round grass pad with a soft thick edge, "
        "fixed three-quarter isometric view, facing lower left.\n"
        f"{STYLE}\n{BG}\n"
        "Use case: a sprite placed on a game map, part of a consistent series.\n"
        f"Constraints: {NO}."
    )


def sheet_prompt(name, cells):
    lines = "\n".join(f"Cell {i + 1} ({pos}): {c}." for i, (pos, c) in
                      enumerate(zip(["top left", "top right", "bottom left", "bottom right"], cells)))
    return (
        "Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building.\n\n"
        f"A 2×2 sprite sheet of four isometric game assets for a kids' base-building game: the growth stages of «{name}», "
        "each on its own small round grass pad with a soft thick edge, fixed three-quarter isometric view facing lower left. "
        "Every asset is centered in its own quarter of the image at the same scale and camera angle, with wide even gutters of plain background between them; "
        "no borders, no frames, no captions.\n"
        f"{lines}\n"
        f"{STYLE}\nPlain flat light background #EEF2F5 everywhere.\n"
        "Use case: upgrade levels of one item; the four cells will be cut into separate sprites.\n"
        f"Constraints: {NO}; each cell is clearly bigger or more developed than the previous one."
    )


FARM = {
    "farm_hay": ("Hay", ["a small pile of golden hay with a pitchfork stuck in it", "a tall rounded haystack",
                         "an open wooden hay shed on posts full of hay bales", "a red wooden barn with open doors and hay bales inside"]),
    "farm_corn": ("Corn", ["a small patch of three young corn plants", "a garden bed with a row of tall corn with yellow cobs",
                           "a small corn field with several rows", "a big corn field with a friendly straw scarecrow"]),
    "farm_garden": ("Vegetable garden", ["a tiny garden patch with carrots and a cabbage", "two neat wooden raised garden beds with vegetables",
                                         "a small greenhouse with glass panels and plants inside", "a big greenhouse with red tomatoes inside and garden beds around it"]),
    "farm_chickens": ("Chickens", ["two chunky cute chickens and a little feed bowl", "a small wooden chicken coop with a ramp and chickens around it",
                                   "a bigger coop with a fenced run and many chickens", "a poultry farm: a large coop, a fenced yard, many chickens and yellow chicks"]),
    "farm_rabbits": ("Rabbits", ["two fluffy cute rabbits with a carrot", "a small wooden rabbit hutch with rabbits",
                                 "a bigger rabbit house with a fenced lawn", "a rabbit farm: several hutches, a fenced lawn and many rabbits"]),
    "farm_bees": ("Bees", ["one wooden beehive with a few chunky cartoon bees", "two beehives among flowers",
                           "five beehives in a row among flowers", "a small wooden honey house with beehives and honey jars"]),
    "farm_goats": ("Goats", ["two cute goats", "a small wooden fenced pen with goats", "a small goat shed with a pen and goats",
                             "a goat farm with a shed, a pen, a haystack and several goats"]),
    "farm_pigs": ("Pigs", ["two cute pink pigs by a little mud puddle", "a fenced pig pen with pigs", "a wooden pigsty with pigs",
                           "a big pig farm with a wooden barn, a fenced yard and many pigs"]),
    "farm_cow": ("Cow", ["one cute black-and-white cow", "a small wooden cowshed with the cow", "the cowshed with three cows",
                         "a dairy farm: a red barn with a silo, milk cans and cows"]),
    "farm_horse": ("Horse", ["one cute brown horse", "a small wooden stable with the horse", "the stable plus a small wooden carriage",
                             "a horse ranch with a stable, a fenced paddock and two horses"]),
    "farm_mill": ("Windmill", ["a small wooden windmill", "the wooden windmill with bigger sails", "a windmill on a round stone tower",
                               "a stone windmill bakery with sacks of flour and loaves of bread"]),
    "farm_tractor": ("Tractor", ["a cute chunky red tractor", "the same red tractor with a small wooden trailer hitched behind",
                                 "the same red tractor and trailer, now with a plough attached",
                                 "the same red tractor with oversized rear wheels, trailer and plough"]),
    "deco_tree": ("Tree", ["a small mound of soil with a tiny green sprout", "a young sapling tied to a wooden stake",
                           "a young leafy tree", "a big round leafy tree"]),
}

DECOR = {
    "farm_well": "a round stone water well with a little wooden roof and a bucket",
    "deco_fence": "a short section of wooden picket fence",
    "deco_flowers": "a small flower bed with red, yellow and blue flowers",
    "deco_lanterns": "two wooden posts with warm glowing lanterns",
    "deco_rocks": "a cluster of three chunky grey-violet rocks",
    "deco_tent": "a small cosy camping tent in blue with an open flap",
    "deco_pine": "a chunky green pine tree",
    "deco_sandbags": "a curved low wall of stacked sandbags",
    "deco_pond": "a small round pond with blue water, lily pads and reeds",
    "deco_pier": "a short wooden pier on posts over a little patch of blue water",
    "deco_flag_tower": "a tall wooden tower with a platform and a ladder, an empty flagpole on top",
    "deco_bridge": "a small arched stone bridge over a little blue stream",
    "deco_watchtower": "a wooden watchtower on four legs with a roof and a ladder",
    "deco_dino_skeleton": "a museum-style dinosaur skeleton on a low stone plinth, friendly and not scary",
    "deco_lighthouse": "a red-and-white striped lighthouse on rocks with a glowing lamp",
    "deco_radar": "a big rotating radar dish antenna on a metal base",
    "deco_triceratops": "a cute friendly toy triceratops dinosaur",
    "deco_trex": "a cute friendly toy tyrannosaurus dinosaur, big head, tiny arms, smiling",
    "deco_mosasaurus": "a small round lake with blue water and a friendly mosasaurus (long jaw, flippers) poking its head out",
    "deco_rocket": "a tall white-and-red rocket standing on a launch pad with a small service tower",
}


def main():
    jobs = [{"id": "academy_1", "kind": "single", "files": ["academy_1"], "job_id": REF["academy_1"]}]
    for bid, (title, stages) in BUILD.items():
        for i, desc in enumerate(stages, start=2):
            jobs.append(building_req(bid, i, desc, title))
    jobs.append({"id": "flag_up", "kind": "single", "files": ["flag_up"], "params": {
        "model": "nano_banana_3", "resolution": "2k", "aspect_ratio": "1:1",
        "prompt": item_prompt("a single chunky wooden flagpole with a red #E2453C cloth flag with a white star raised at the very top, waving proudly"),
        "medias": [{"role": "image_references", "value": REF["style"]}]}})
    for iid, (name, cells) in FARM.items():
        jobs.append({"id": iid, "kind": "sheet2x2", "files": [f"{iid}_{k}" for k in range(4)], "params": {
            "model": "nano_banana_3", "resolution": "4k", "aspect_ratio": "1:1", "prompt": sheet_prompt(name, cells),
            "medias": [{"role": "image_references", "value": REF["style"]}]}})
    for iid, desc in DECOR.items():
        jobs.append({"id": iid, "kind": "single", "files": [iid], "params": {
            "model": "nano_banana_3", "resolution": "2k", "aspect_ratio": "1:1", "prompt": item_prompt(desc),
            "medias": [{"role": "image_references", "value": REF["style"]}]}})
    jobs.append({"id": "deco_statue", "kind": "single", "files": ["deco_statue"], "params": {
        "model": "nano_banana_3", "resolution": "2k", "aspect_ratio": "1:1",
        "prompt": item_prompt("a grey-violet stone statue of the hero from Image 2 in his heroic fists-on-hips pose on a square stone pedestal",
                              "Image 2: the hero — the statue shows this boy's face, haircut and pose, carved in stone."),
        "medias": [{"role": "image_references", "value": REF["style"]}, {"role": "image_references", "value": REF["hero"]}]}})
    Path(__file__).with_name("stage1.json").write_text(json.dumps(jobs, ensure_ascii=False, indent=1), encoding="utf-8")
    gens = [j for j in jobs if "params" in j]
    cost = sum(2 if j["params"]["resolution"] == "4k" else 0.75 for j in gens)
    print(len(jobs), "jobs,", len(gens), "to generate,", sum(len(j["files"]) for j in jobs), "files, ~", cost, "credits")


if __name__ == "__main__":
    main()
