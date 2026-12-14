# Island Frontier: Survive the Wild (مرز بقا)
Offline 3D low-poly island survival game for Android (WebGL inside a WebView shell). Package `com.hamidyarali.islandfrontier`, version 1.0.0. By Hamid Yarali.

> **Status:** playable and tested in a desktop-Chromium phone emulation (55 automated checks). Two signed APKs were produced with a hand-written packager (`scripts/build_apk.py`; no Android SDK in the authoring sandbox) and checked only by an independent parser + jarsigner — never installed on a real phone. Use the Gradle/CI route for an official-toolchain build.

## What is implemented
- Procedural island (seeded; same seed = same island): beach, jungle, mountain, swamp, ancient ruins, shipwreck, abandoned camp, two springs. ~1,000 objects, about 4 ha, roughly 230 m across.
- Third-person character, camera collision, touch joystick + camera drag + buttons (keyboard/mouse on desktop).
- Survival: health, hunger, thirst, stamina, poison, bandages; day/night cycle (20 min), rain.
- Gathering with tools (hand, axe for trees, pickaxe for rocks), respawn timers, 36-slot inventory with stacking, quick bar, durability.
- Crafting (tools, survival items) with level-locked recipes; building with ghost preview, grid snapping, validation, collision, floors you can stand on, dismantle/refund: foundation, wall, door wall, roof, small shelter, campfire, storage box (12 slots), rain water collector.
- Hunting/AI: rabbits & deer flee (herd alarm), wild boars alert→charge→attack, wolves at night (repelled by fire/torch); melee combat with hit detection, durability, corpses to harvest; cooking at campfires.
- Map with fog of war, compass, coordinates, custom markers, zoom; 16 chained missions; XP and 40 levels.
- 3 save slots + autosave (visibility/pagehide/60 s), checksum + backup recovery.
- Persian (RTL, Persian digits) and English, switchable at runtime; synthesized audio (no audio files); 3 quality presets.

## Not implemented (honest list vs. the original design brief)
Farming, fishing, animal taming, caves/underground, sleeping & temperature, storms/fog, crocodile/snakes/cave guardian, bow/crossbow/iron & advanced tiers, armor & equipment slots, building repair/durability decay, water purifier, 24 of the 40 planned missions, world size 1.5 km (the island is about 230 m across), real character animation clips (procedural limb swing only), shadow maps (blob shadows), Godot/GDScript (the web stack was used instead).

## Controls
Touch: left half = joystick, right half drag = camera, buttons: attack, jump, sprint (hold), interact (orange). Top-right: backpack, craft, build, map, missions, pause. Desktop: WASD, mouse drag, E, F, Space, Shift, I/C/B/M/Q, R rotate / Enter place in build mode, Esc.

## Build
```
npm install && npm run build          # bundles src/ -> www/game.js (ES2018, Chrome 61)
python3 -m http.server -d www 8000     # try it in a desktop browser
cd android && gradle assembleRelease   # needs keystore.properties (see keystore.properties.example)
```
CI: `.github/workflows/android.yml` (secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). Release builds refuse to run without a real key and CI rejects a debug certificate.

## Structure
`src/engine.js` math/mesh builder/WebGL • `world.js` terrain & placement • `models.js` procedural models • `game.js` simulation & render • `ui.js` HUD/panels/input • `data.js` items, recipes, quests, translations • `audio.js` synth • `www/boot.js` ES5 polyfills + diagnostics screen • `android/` Gradle shell • `tests/run_tests.py`.

## Tests
`pip install playwright && playwright install chromium && python3 tests/run_tests.py` (writes `tests/TEST_RESULTS.md`). Software WebGL; not a device test.

## Offline / privacy
No permissions, no network (the shell blocks every host except its virtual asset origin; CSP forbids external scripts). No ads, accounts or purchases.

## Credits & license
Copyright © 2026 Hamid Yarali. All rights reserved (see LICENSE; change it as you wish). All models/textures/sounds are procedurally generated. Font: DejaVu Sans (free license in `www/fonts/DejaVu-LICENSE.txt`). The reference screenshots you supplied were used only for mood; no third-party assets or characters were copied.
