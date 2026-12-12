#!/usr/bin/env python3
"""Промпти етапу 2 «Герой і техніка» за STYLE.md → art/stage2.json.

Костюми — по одному кадру з референсом героя. Молот і техніка — аркуші 3×2
(база + 5 покращень, кожна клітинка = попередня + одне видиме покращення).
"""
import json
from pathlib import Path

REF = {
    "style": "7f2495b9-dc6d-4455-b8e8-3785aa4b823c",
    "hero": "fd7e11fe-23fb-4105-8196-84d5a09b72d5",
}
HERO_ID = ("a cheerful 7-year-old boy with a very short dark-brown buzz-cut (slightly longer on top), a round face with full soft cheeks "
           "and a light rosy blush, light grey-blue eyes, straight dark eyebrows, a small straight nose, ears that stick out slightly, "
           "a gentle closed-mouth smile, fair skin")
STYLE = ("Style: stylized 3D toy model, chunky and cute proportions, soft rounded bevels, matte vinyl-toy surfaces, soft global illumination, "
         "warm key light from the upper left, gentle rim light, short soft contact shadow only.")
NO = "no text, no letters, no numbers, no national insignia or flags of real countries, no crew or people"

OUTFITS = {
    "outfit_sport": "a navy-blue zip-up sports tracksuit with bright blue stripes on the sleeves and shoulders, black track pants, white sneakers",
    "outfit_farmer": "a straw hat, a red-and-blue plaid shirt with rolled sleeves, blue denim dungarees, rubber boots, a small spade in a back pocket",
    "outfit_scout": "a khaki explorer shirt with pockets, khaki shorts, a small backpack, binoculars on a strap round his neck, a wide-brim scout hat",
    "outfit_night": "a dark navy hero bodysuit with a short dark-blue cape, a silver belt and the round white-star-on-blue emblem on the chest, no mask",
    "outfit_tanker": "an olive tank-crew coverall, a padded leather tanker helmet with goggles pushed up on the forehead, brown boots",
    "outfit_engineer": "orange work overalls with a tool belt (wrench, screwdriver), a yellow hard hat with a small headlamp, work gloves",
    "outfit_knight": "chunky toy knight armour in silver with a blue tabard showing the white-star emblem, an open helmet with a red plume, no weapon",
    "outfit_pilot": "a brown leather flight jacket with a fleece collar, a leather aviator cap with goggles, a white scarf, cargo trousers",
    "outfit_sailor": "a navy-blue ship captain's jacket with gold buttons, a white captain's cap, white trousers, a small brass whistle on a cord",
    "outfit_scientist": "a white lab coat over a blue sweater, safety goggles on the forehead, holding a small flask with harmless green liquid",
    "outfit_diver": "a classic brass-and-canvas deep-sea diving suit, the round brass helmet held under one arm so his face is visible",
    "outfit_thunder": "an original thunder-hero suit: blue armour plates over a red bodysuit, a short red cape, a lightning-bolt emblem on the chest, no helmet",
    "outfit_thunder_storm": "an upgraded storm-hero suit: dark blue armour with glowing light-blue lightning lines, a long dark-red cape, small harmless sparks around the gauntlets, no helmet",
    "outfit_robo": "a sleek white-and-blue robotic armour suit with glowing blue joints and a chest light, the helmet off so his face is visible",
    "outfit_space": "a white astronaut spacesuit with blue and red details and a life-support backpack, the round helmet held under one arm",
    "outfit_alloy": "shimmering purple-silver armour made of a mysterious alloy, with faceted plates and soft violet glow lines, a short silver cape",
    "outfit_antimatter": "glowing white-violet energy armour that seems to be made of light, swirling particle effects around it, a flowing light cape",
}

# техніка: (назва для промпта, база, [5 видимих покращень]) — кожне покращення додається до попереднього
TANK_UP = ["two big exhaust pipes and a ribbed engine grille at the rear", "wider tracks", "side skirt armour plates covering the tracks",
           "a bigger, heavier turret", "the most powerful long thick gun barrel with a muzzle brake"]
VEH = {
    "hammer": ("hero's hammer", "a chunky toy hammer with a simple wooden head and a wooden handle, standing upright head-down", [
        "the head is now iron, dark grey with rivets", "the head is now polished steel with a leather-wrapped grip",
        "a thunder hammer: small harmless blue lightning sparks crackle around the steel head", "the head is now shimmering purple-silver alloy with violet glow lines",
        "the whole hammer glows with white-violet antimatter energy and swirling particles"]),
    "motorcycle": ("scout motorcycle", "an olive-green WW2-style scout motorcycle", [
        "a reinforced thicker frame with extra tubes", "a sidecar attached on the right", "an armoured front shield plate", "big round headlights", "a small toy machine gun on the sidecar"]),
    "jeep": ("scout jeep", "a small open-top olive-green WW2-style scout jeep", [
        "a bulging bonnet with vents and an exhaust pipe", "big chunky off-road wheels", "armour plates on the sides and the windscreen",
        "a searchlight and a tall radio antenna", "a small toy machine gun on a pole mount"]),
    "armored_car": ("armoured car", "a four-wheeled olive-green armoured car", [
        "an engine grille and two exhaust pipes", "six wheels instead of four", "thicker riveted armour plates", "a round turret on the roof", "a cannon in the turret"]),
    "field_gun": ("field gun", "a small field cannon on two wooden spoked wheels", [
        "a steel gun shield in front", "a new steel carriage with rubber tyres", "a longer barrel", "a small tractor hitched in front to tow it",
        "the most powerful long thick barrel with a muzzle brake"]),
    "tank_light": ("light tank", "a small light tank with a short gun, olive green", TANK_UP),
    "tank_sherman": ("medium tank", "a WW2 Sherman-style medium tank with a rounded cast turret, olive green", TANK_UP),
    "howitzer": ("howitzer", "a WW2-style towed howitzer, olive green", [
        "big off-road wheels", "a gun shield", "a loading tray with a few shells", "a small tractor hitched in front to tow it", "the longest barrel"]),
    "tank_t34": ("medium tank", "a WW2 T-34-style medium tank with sloped armour, dark green", TANK_UP),
    "aa_gun": ("anti-aircraft gun", "a WW2-style anti-aircraft gun pointing up at the sky", [
        "a round rotating platform", "a gun shield", "a second barrel, twin guns", "a searchlight", "a small radar dish"]),
    "tank_tiger": ("heavy tank", "a WW2 Tiger-style heavy tank with a boxy turret, grey", TANK_UP),
    "rocket_launcher": ("rocket launcher truck", "a truck with a rack of launch rails holding a few toy rockets", [
        "an armoured cab", "more launch rails", "an all-wheel-drive chassis with more wheels", "a camouflage net on the cab", "a double pack of toy rockets on the rails"]),
    "tank_maus": ("super-heavy tank", "a huge WW2 Maus-style super-heavy tank, very wide and boxy, grey", TANK_UP),
    "tank_alloy": ("futuristic tank", "a futuristic tank made of shimmering purple-silver alloy", [
        "a glowing antimatter engine at the rear", "hover pads instead of tracks", "thick faceted alloy armour", "a transparent blue energy-shield dome",
        "a glowing lightning cannon"]),
    "biplane": ("biplane", "a red WW1-style wooden biplane standing on its wheels", [
        "a new engine with exhaust stubs", "metal wings instead of fabric", "a closed cockpit canopy", "streamlined wheel spats", "a toy machine gun on the top wing"]),
    "fighter_spitfire": ("fighter plane", "a WW2 Spitfire-style fighter with simple straight wings, green-brown camouflage, standing on its wheels", [
        "a bigger engine with exhaust stubs", "elegant elliptical wings", "an armoured cockpit", "a three-blade propeller", "cannons in the wings"]),
    "fighter_bf109": ("fighter plane", "a WW2 Bf-109-style fighter, grey-blue, standing on its wheels", [
        "a bigger engine with exhaust stubs", "armoured cockpit glass", "a new framed canopy", "a drop fuel tank under the belly", "a cannon in the propeller spinner"]),
    "seaplane": ("seaplane", "a small seaplane on two floats", [
        "a bigger engine", "bigger floats", "a closed cockpit", "a searchlight", "a gun turret on top"]),
    "fighter_p51": ("fighter plane", "a WW2 P-51 Mustang-style fighter, silver, standing on its wheels", [
        "a bigger engine with exhaust stubs", "a bubble canopy", "an armoured cockpit", "drop tanks under the wings", "six machine guns in the wings"]),
    "helicopter": ("helicopter", "a cute olive-green utility helicopter", [
        "a bigger engine with exhausts", "a bigger main rotor", "an armoured cockpit", "a searchlight and a rescue winch", "machine guns on both sides"]),
    "bomber_b17": ("four-engine bomber", "a WW2 B-17-style four-engine bomber, silver, standing on its wheels", [
        "new bigger engines", "armour plates", "a nose gun turret", "a top gun turret", "gun turrets everywhere"]),
    "jet_fighter": ("jet fighter", "an early jet fighter, silver, standing on its wheels", [
        "a bigger turbine with a wider exhaust", "swept-back wings", "an ejection seat visible in the canopy", "a radar nose cone", "toy missiles under the wings"]),
    "boat": ("sailboat", "a small wooden sailboat", [
        "a bigger sail", "a second mast", "copper plating on the hull", "a small cannon on deck", "an engine with an exhaust at the stern"]),
    "steam_boat": ("paddle steamer", "a small paddle steamer with side wheels and one funnel", [
        "bigger paddle wheels", "a second funnel", "an iron hull", "a propeller instead of paddle wheels", "a gun on deck"]),
    "torpedo_boat": ("torpedo boat", "a small fast WW2-style torpedo boat", [
        "a bigger engine with exhausts", "an armoured wheelhouse", "a toy machine gun", "torpedo tubes on the sides", "double torpedo tubes"]),
    "submarine": ("submarine", "a WW2-style submarine on the water surface", [
        "a bigger engine with an exhaust", "a periscope", "a snorkel mast", "a deck gun", "torpedo tubes at the bow"]),
    "ship_hood": ("battleship", "a long grey battlecruiser in the style of HMS Hood with two funnels", [
        "bigger funnels for new turbines", "a thicker armour belt along the hull", "anti-aircraft guns on deck", "a radar mast", "the biggest gun turrets"]),
    "ship_scharnhorst": ("battleship", "a grey battleship in the style of Scharnhorst with a raked bow and one funnel", [
        "a bigger funnel for new turbines", "a thicker armour belt along the hull", "anti-aircraft guns on deck", "a radar mast", "the biggest gun turrets"]),
    "carrier": ("aircraft carrier", "a grey aircraft carrier with a flat deck and an island tower", [
        "a longer flight deck", "a catapult on the deck", "toy planes parked on the deck", "a radar on the island tower", "anti-aircraft batteries along the edges"]),
    "robot_helper": ("helper robot", "a cute small helper robot on two wheels", [
        "glowing light-bulb eyes", "a speaker grille on its chest (buzzer voice)", "tracks instead of wheels", "a gripper arm", "a radio antenna on its head"]),
    "robot_dog": ("robot dog", "a cute four-legged robot dog", [
        "antenna ears", "spring legs", "a searchlight on its head", "armour plates", "a small rocket backpack"]),
    "robot_dino": ("robot dinosaur", "a friendly robot T-rex made of metal plates", [
        "big steel jaws", "an armoured tail", "searchlight eyes", "antenna plates along the spine", "a siren on its head"]),
    "robot_war": ("battle robot", "a big chunky battle robot standing upright", [
        "two machine guns on its shoulders", "big shells held in both hands", "a jet backpack", "a glowing blue energy shield on one arm",
        "armour made of shimmering purple-silver secret alloy"]),
    "mech_giant": ("giant guardian robot", "a giant friendly guardian robot", [
        "a glowing reactor core in its chest", "cannons on its shoulders", "purple-silver alloy armour", "booster wings on its back", "a giant hammer in one hand"]),
}
SEA = {"boat", "steam_boat", "torpedo_boat", "submarine", "ship_hood", "ship_scharnhorst", "carrier", "seaplane"}


def outfit_req(oid, desc):
    prompt = (
        "Image 1: style reference only — match the rendering, materials, lighting and palette.\n"
        "Image 2: the hero — keep the same face, hair, body proportions and pose exactly; change only the costume.\n\n"
        f"Full-body game character of an original young superhero commander, {HERO_ID}, chunky toy-figure proportions (big head, short sturdy body), "
        "confident heroic pose with fists on hips, three-quarter view.\n"
        f"Costume: {desc}.\n"
        "Style: stylized 3D toy figure, soft rounded forms, matte vinyl surfaces, soft global illumination, warm key light from the upper left, gentle rim light.\n"
        "Plain flat light background #EEF2F5, full body visible with empty space around, small soft contact shadow under the feet.\n"
        "Use case: a playable hero avatar in a kids' game; costumes will be swapped while the character stays identical.\n"
        "Constraints: original design, not resembling any existing comic or movie superhero; no hammer or weapon in his hands; "
        "no logos except the hero's own emblem (a white star in a blue circle); no text."
    )
    return {"id": oid, "kind": "single", "files": [oid], "params": {
        "model": "nano_banana_3", "resolution": "2k", "aspect_ratio": "1:1", "prompt": prompt,
        "medias": [{"role": "image_references", "value": REF["style"]}, {"role": "image_references", "value": REF["hero"]}]}}


def chain_req(vid, name, base, ups):
    pad = ("a small round pad of blue water with a soft thick grass rim" if vid in SEA else "a small round grass pad with a soft thick edge")
    pos = ["top left", "top middle", "top right", "bottom left", "bottom middle", "bottom right"]
    cells = [f"Cell 1 ({pos[0]}): the base model — {base}."]
    for k, u in enumerate(ups, start=2):
        cells.append(f"Cell {k} ({pos[k - 1]}): the same model as cell {k - 1}, plus {u}.")
    prompt = (
        "Image 1: style reference only — match the rendering, materials, bevels, lighting and colour palette; do not copy the building.\n\n"
        f"A 3×2 sprite sheet of six isometric game assets for a kids' base-building game: the upgrade levels of one {name}, "
        f"each standing on {pad}, fixed three-quarter isometric view facing lower left. "
        "Every asset is centered in its own sixth of the image at the same scale and camera angle, with wide even gutters of plain background between them; "
        "no borders, no frames, no captions. Each cell keeps everything from the previous cell and adds one clearly visible upgrade.\n"
        + "\n".join(cells) + "\n"
        f"{STYLE}\nOnly emblem allowed: a small round emblem with a white star on a blue circle. Plain flat light background #EEF2F5 everywhere.\n"
        "Use case: upgrade levels of one unit; the six cells will be cut into separate sprites.\n"
        f"Constraints: {NO}, no long shadow; the model, its colours and the camera angle stay identical across all six cells."
    )
    return {"id": vid, "kind": "sheet3x2", "files": [f"{vid}_{k}" for k in range(6)], "params": {
        "model": "nano_banana_3", "resolution": "4k", "aspect_ratio": "3:2", "prompt": prompt,
        "medias": [{"role": "image_references", "value": REF["style"]}]}}


def main():
    jobs = [outfit_req(o, d) for o, d in OUTFITS.items()]
    jobs += [chain_req(v, *VEH[v]) for v in VEH]
    Path(__file__).with_name("stage2.json").write_text(json.dumps(jobs, ensure_ascii=False, indent=1), encoding="utf-8")
    cost = sum(2 if j["params"]["resolution"] == "4k" else 0.75 for j in jobs)
    print(len(jobs), "generations,", sum(len(j["files"]) for j in jobs), "files, ~", cost, "credits")


if __name__ == "__main__":
    main()
