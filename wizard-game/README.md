# Spellwake

A first-person wizard game for phones and computers. Open `index.html` in a browser (it loads three.js from a CDN, so it needs a connection).

| Do this | To get this |
| --- | --- |
| Left thumb stick, or WASD | Move |
| Tap a foe | Lock on and cast the school's quick spell |
| Tap the ground | Cast the school's area spell there |
| Flick in one of eight directions | Cast one of eight more spells |
| Drag slowly | Look around (a long drag also drops the lock) |
| Round button, keys 1 to 0, Q/E or mouse wheel | Change school |

Ten schools with ten spells each. With a target locked, bolts focus on it; with no target they spread out.

| File | Holds |
| --- | --- |
| `js/util.js` | Maths, terrain height, geometry merging, creature material |
| `js/world.js` | Sky, lake, grass, trees, ruins, lighting, post-processing |
| `js/fx.js` | Particles, energy meshes, lightning, sound |
| `js/creatures.js` | Models, foe stats and behaviour, spell reactions |
| `js/spells.js` | Spell building blocks and the `SPELLS` table |
| `js/main.js` | Input, camera, waves, HUD, menus |

To add or change a spell, edit its row in `SPELLS`: name, description, mana cost, effect.
