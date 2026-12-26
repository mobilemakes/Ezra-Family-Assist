# Christian's World of Magic

A first-person wizard game for phones and computers: a wand, a castle over a lake, and a hundred spoken spells. It is a private homage to the wizarding-world genre, not an official product; some incantations come from Harry Potter and should be renamed in `WORDS` (js/spells.js) before any public or commercial release. It loads image and model files, so serve the folder rather than opening the file directly: run `python3 -m http.server` in here and visit http://localhost:8000. three.js comes from a CDN, so it needs a connection.

| Do this | To get this |
| --- | --- |
| Left thumb stick, or WASD | Move |
| Tap a foe | Lock on and cast the school's quick spell |
| Tap the ground | Cast the school's area spell there |
| Swipe on the scribble pad in one of eight directions | Cast one of eight more spells |
| Tap the pad, or draw a circle on it | Quick spell on the nearest foe, or the area spell |
| Flick the mouse anywhere (computer) | Same as a swipe on the pad |
| Tap a loose rock, then swipe | Lift it (Wingardium Leviosa) and throw it; swipe down to drop it |
| Aim any damaging spell at stone, trees or paving | Break, burn, freeze or soak them; the marks stay (until a new game in Swarm and Duel) |
| Drag anywhere else | Look around (a long drag also drops the lock) |
| Round button, keys 1 to 0, Q/E or mouse wheel | Change school (R returns to your palette) |

Three modes. **Roam** is an open world about 1.5 km across with five towns and nine strongholds, on foot or by broom (the button above the round one, or F). Every building, wall, bridge and tree is made of blocks that break, burn and fall when what holds them up is gone. Beat everyone in a stronghold to free it and pick a boon. About forty people fill each town (stallholders, chatting groups, sword-carrying guards), families keep the farms, travellers walk the roads, and people settle again in strongholds you free. Monsters stay outside the towns, but every few minutes a band may raid the town you are in. Anyone knocked down gets up once the raid is over. Pause for the map, fast travel and "Rebuild the land". Progress, felled trees and broken blocks are saved in the browser.

**Swarm** is waves of creatures with a boss every fifth wave. **Duel** is one rival wizard at a time: eight rivals who strafe, dodge, ward, heal and cast from the same schools, each tougher than the last. Spells that meet in mid-air burst against each other.

Before a fight you pick a **palette**: ten slots, one per gesture, each holding any of the hundred spells. Make, rename, shuffle and delete palettes from the main menu or the pause screen (up to twelve). The palette is what you cast by default; the round button still opens all ten schools, with your palette in the middle.

Ten schools with ten spells each. With a target locked, bolts focus on it; with no target they spread out.

| File | Holds |
| --- | --- |
| `js/util.js` | Maths, terrain height, sculpting helpers (`loft`, `robe`, `membrane`), surface textures, the physically based material |
| `js/assets.js` | Loads everything in `assets/`, then the scripts below in order |
| `js/world.js` | Sky, lake, grass, trees, ruins, sun and contact-hardening shadows, ambient occlusion, lens blur (`lens`, `pDof`) and film grade |
| `js/fx.js` | Particles, energy meshes, lightning, sound |
| `js/elements.js` | Fire, water and ice: flipbook sprites from 3D fluid simulations (`burst.jpg`, `flame.jpg`, `splash.jpg`), and see-through water and ice that bend the scene behind them |
| `js/actors.js` | Skinned characters, motion blending, moving cloth (`GLSL_CLOTH`, `swayCloth`), silver Patronus creatures |
| `js/breakables.js` | Destruction, rubble, lasting marks, spreading fire, levitation |
| `js/creatures.js` | Simple models, foe stats and behaviour, spell reactions |
| `js/spells.js` | Spell building blocks and the `SPELLS` table |
| `js/land.js` | Open world: places, roads, terrain, streamed ground marks and forests |
| `js/build.js` | Open world: buildings made of blocks, what supports what, collapse, fire |
| `js/folk.js` | Townsfolk, raids, and monsters that keep outside the towns |
| `js/roam.js` | Open world: walking, swimming, the broom, strongholds, compass, map, saving |
| `js/duel.js` | Duel mode: the rivals, their spells and how they think |
| `js/palettes.js` | Spell palettes: slots, the editor, and saving |
| `js/main.js` | Input, camera, waves, HUD, menus |

To add or change a spell, edit its row in `SPELLS`: name, description, mana cost, effect.

Palettes are saved in the browser, and on claude.ai also in the player's private space (`data/users/<id>/`), which needs the artifact to declare the `db` and `user` capabilities.

All scripts share one global scope, so a function name may be used only once across `js/`.

If a device falls behind, the game lowers its own resolution and grass, then drops shadows, ambient occlusion and lens blur (`quality` in js/world.js, stepped down in `frame` in js/main.js).

## Credits

- Surfaces, skies and scanned props: [Poly Haven](https://polyhaven.com), CC0.
- Bodies, skin and most clothing and weapons: [MakeHuman community](http://www.makehumancommunity.org) assets, CC0, reshaped, recoloured and simplified.
- Asymmetric tunic (goblin) by DredNicolson and plague doctor mask (dark wizard) by Elvaerwyn, both from the MakeHuman community, [CC BY](https://creativecommons.org/licenses/by/4.0/), recoloured and simplified.
- Character motion: Universal Animation Library 1 and 2 by Quaternius, CC0, retargeted.
