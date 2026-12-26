# Spellwake

A first-person wizard game for phones and computers: a wand, a castle over a lake, and a hundred spoken spells. It is a private homage to the wizarding-world genre, not an official product; some incantations come from Harry Potter and should be renamed in `WORDS` (js/spells.js) before any public or commercial release. Open `index.html` in a browser (it loads three.js from a CDN, so it needs a connection).

| Do this | To get this |
| --- | --- |
| Left thumb stick, or WASD | Move |
| Tap a foe | Lock on and cast the school's quick spell |
| Tap the ground | Cast the school's area spell there |
| Swipe on the scribble pad in one of eight directions | Cast one of eight more spells |
| Tap the pad, or draw a circle on it | Quick spell on the nearest foe, or the area spell |
| Flick the mouse anywhere (computer) | Same as a swipe on the pad |
| Drag anywhere else | Look around (a long drag also drops the lock) |
| Round button, keys 1 to 0, Q/E or mouse wheel | Change school |

Ten schools with ten spells each. With a target locked, bolts focus on it; with no target they spread out.

| File | Holds |
| --- | --- |
| `js/util.js` | Maths, terrain height, sculpting helpers (`loft`, `robe`, `membrane`), surface textures, the physically based material |
| `js/world.js` | Sky, lake, grass, trees, ruins, lighting, ambient occlusion and other post-processing |
| `js/fx.js` | Particles, energy meshes, lightning, sound |
| `js/creatures.js` | Models, foe stats and behaviour, spell reactions |
| `js/spells.js` | Spell building blocks and the `SPELLS` table |
| `js/main.js` | Input, camera, waves, HUD, menus |

To add or change a spell, edit its row in `SPELLS`: name, description, mana cost, effect.

Everything is drawn from code, with no image or model files. If a device falls behind, the game lowers its own resolution and grass, then drops shadows and ambient occlusion (`quality` in js/world.js, stepped down in `frame` in js/main.js).
