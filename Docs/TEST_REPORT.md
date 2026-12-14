# Island Frontier — automated test results

Run: 2026-12-11, 122 s. Environment: headless Chromium (software WebGL) in a Linux sandbox. **No real Android device was available.**

**55 / 55 passed**

| Result | Test | Detail |
|---|---|---|
| PASS | inventory: add/stack |  |
| PASS | inventory: remove + reject over-remove (no negatives) |  |
| PASS | inventory: tools do not stack |  |
| PASS | inventory: full inventory refuses add |  |
| PASS | inventory: sort keeps 36 slots + equip |  |
| PASS | crafting: valid recipe deducts exactly and outputs item |  |
| PASS | crafting: insufficient resources rejected |  |
| PASS | crafting: level-locked recipe rejected then unlocked |  |
| PASS | survival: hunger & thirst decrease over time |  |
| PASS | survival: food and water restore stats |  |
| PASS | survival: starvation damages, fed player regenerates |  |
| PASS | survival: poison damages and bandage cures |  |
| PASS | survival: damage + stamina drain when sprinting |  |
| PASS | resources: hand-gather branch (target, add item, hide, respawn rule) |  |
| PASS | resources: tree needs axe; axe chops and fells it |  |
| PASS | resources: rock needs pickaxe; pickaxe mines it |  |
| PASS | resources: depleted objects respawn after timer |  |
| PASS | building: wall requires foundation |  |
| PASS | building: foundation snaps to 3 m grid, costs wood, duplicate rejected |  |
| PASS | building: wall snaps to foundation edge; edge not reusable |  |
| PASS | building: roof requires wall then places |  |
| PASS | building: stand on foundation; free pieces place; dismantle refunds & protects parts below |  |
| PASS | building: walls block the player (collision stops at wall) |  |
| PASS | hunting: rabbit detects player and flees |  |
| PASS | hunting: deer flees from approaching player |  |
| PASS | AI: boar alerts, charges and damages the player |  |
| PASS | combat: spear hit damage + weapon durability wears |  |
| PASS | hunting: kill grants XP, corpse harvestable for raw meat |  |
| PASS | survival: campfire placed, repels wolves |  |
| PASS | cooking: raw meat -> cooked meat at campfire |  |
| PASS | AI: wolf chases and attacks (detect->chase->attack) |  |
| PASS | world: island has beach, jungle, swamp, mountain, POIs and many objects |  |
| PASS | world: same seed regenerates identical terrain & objects |  |
| PASS | save/load: position, stats, inventory, buildings, mission, time restored |  |
| PASS | save: corrupted save recovered from backup; unrecoverable rejected w/o touching state |  |
| PASS | save: delete slot removes data |  |
| PASS | missions: objectives auto-complete in sequence and reward items/XP |  |
| PASS | progression: XP levels up and raises max health (40-level curve) |  |
| PASS | localization: language switch without restart (RTL fa / LTR en) |  |
| PASS | localization: every English string key has a Persian translation |  |
| PASS | android: Back -> game(pause) / menu(close) / settings->pause / cancels build mode |  |
| PASS | android lifecycle: autosave on background (visibilitychange) and pagehide |  |
| PASS | offline: no external requests so far |  |
| PASS | no JS errors/warnings during gameplay tests |  |
| PASS | HUD layout 851x393 fa: no overlapping controls, nothing off-screen |  |
| PASS | HUD layout 851x393 en: no overlapping controls, nothing off-screen |  |
| PASS | HUD layout 640x360 fa: no overlapping controls, nothing off-screen |  |
| PASS | HUD layout 640x360 en: no overlapping controls, nothing off-screen |  |
| PASS | HUD layout 1280x600 fa: no overlapping controls, nothing off-screen |  |
| PASS | touch: virtual joystick moves player, release stops, camera drag rotates, jump button |  |
| PASS | old WebView: game boots with modern APIs removed (boot.js polyfills) |  |
| PASS | old WebView: no JS errors |  |
| PASS | diagnostics: broken game.js shows readable error page (stage, error, WebView, WebGL, size) |  |
| PASS | CSP (script-src self, no inline script/eval): game boots to menu without violations |  |
| PASS | performance: software-GL (SwiftShader) frame time at 960x540 — NOT representative of phones |  |

## What these results do NOT cover
- No real Android device or emulator was available: install, launch, WebView behaviour, real touch, real audio, battery and real-GPU performance are **untested**.
- The frame time above (a few ms) was measured with a software renderer on a desktop CPU; it says nothing about phone FPS. Heavy parts: ~900 draw calls and ~130k terrain triangles at high quality; use the Low preset on weak devices.
- Audio is synthesized with WebAudio; it was checked for errors only, nobody listened to it.
- The Gradle project, MainActivity.java and the GitHub workflow were written but never compiled or run.
- Persian text uses DejaVu Sans (readable but not a designed Persian font); add Vazirmatn to `www/fonts` for a nicer look.
- Test hooks (`window.__ic`) are part of the shipped bundle; they are harmless offline.
