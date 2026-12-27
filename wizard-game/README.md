# Christian's World of Magic

A first-person wizard game for phones and computers: a wand, a castle over a lake, and 130 spoken spells, set in a snowy Christmas world. It loads image and model files, so serve the folder rather than opening the file directly: run `python3 -m http.server` in here and visit http://localhost:8000. three.js comes from a CDN, so it needs a connection.

| Do this | To get this |
| --- | --- |
| Left thumb stick, or WASD | Move |
| Tap a foe | Lock on and cast the school's quick spell |
| Tap the ground | Cast the area spell there |
| Press the red spell button and let go | Quick spell |
| Press it, slide toward one of the eight spells that pop out, let go | Cast that spell |
| Press it and hold until the ring fills, let go | Area spell |
| Flick the mouse anywhere (computer) | Same as sliding on the button |
| Tap a loose rock, then use the spell button | Lift it and throw it; slide down to drop it |
| Aim any damaging spell at stone, trees or paving | Break, burn, freeze or soak them; the marks stay (until a new game in Swarm and Duel) |
| Hold Boost while flying, or Shift | Fly more than twice as fast; slide the same thumb to steer |
| Drag anywhere else | Look around (a long drag also drops the lock) |
| Wand button at the top right, keys 1 to 0, Q/E or mouse wheel | Change school (R returns to your palette) |

Three modes. **Roam** is an open world about 1.5 km across with five towns and nine strongholds, on foot or by broom (the broom button, or F). It is always a snowy winter night there, with stars, northern lights, lamplit streets and a Christmas tree in every town. Every building, wall, bridge and tree is made of blocks that break, burn and fall when what holds them up is gone. The goal is to save nine towns and strongholds: defeat every enemy in one to save it and pick a boon. The badge at the top right counts them. The first time Roam starts, an old storyteller explains this over a flight across the land (`js/story.js`); Skip, Esc or Enter ends it, and Settings has "Watch the story". Saving all nine plays a short ending with fireworks. About forty people fill each town (stallholders, chatting groups, sword-carrying guards), families keep the farms, travellers walk the roads, and people settle again in strongholds you free. Monsters stay outside the towns, but every few minutes a band may raid the town you are in. Anyone knocked down gets up once the raid is over. Pause for the map, fast travel and "Rebuild the land". Progress, felled trees and broken blocks are saved in the browser.

**Chapters** (on the title and pause screens) lets you play any chapter at any time, or start one over without touching the others; starting The Nine Towns over also rebuilds the land. The Nine Towns is the story above. In **The Long Night** the sky turns red and frost armies attack five towns, two fronts at a time: keep each hearth fire burning (fire spells feed it), then storm the Winter Queen's palace. In **The Sky Islands** you fly courses of golden rings up through the storm clouds, free four floating islands and face the dragon at the top. **Wishing Stars** are twelve short trials between the chapters (bell songs, lamp paths, mirrors of light, a hare to catch, lost lambs, broom races) with a star on the Emberwick tree for each and new broom trails at four, eight and twelve. Each chapter opens and ends with a short narrated scene.

**Swarm** is waves of creatures with a boss every fifth wave. **Duel** is one rival wizard at a time: eight rivals who strafe, dodge, ward, heal and cast from the same schools, each tougher than the last. Both climb without a ceiling: health and damage compound every level, foes get faster, champions (red giants) join from wave 6, extra kings and brutes come later, and rivals gain bolt speed, wards, heals and second spells. `level()` in `js/creatures.js` and `rank()` in `js/duel.js` hold the curves. Legendary costs more and holds foes for less time in these two modes. Spells that meet in mid-air burst against each other.

The first time you roam, after the story, a skippable **flying lesson** teaches walking, casting, the broom, the wand button and the pause menu; Settings can replay it. The story always shows whole towns with creatures about, whatever has been wrecked, and puts the wreckage back afterwards.

**How to play** is a seven-step lesson in the courtyard with a practice goblin that cannot be beaten.

The **Spellbook** holds palettes: ten slots, one per gesture, each holding any spell. The one in hand at the start is the **All-rounder**. **Builder** is for moving and making: a quick press lifts what you look at (a stone, a goblin, a whole tree, a block out of a wall) and the next one throws it, and the slides raise walls, bridges, towers, cottages, trees and hills that are saved with the world. The wand menu has a button for each palette. **Legendary** is there to choose: ten spells that change the place itself (`js/god.js`): craters, a flood, a volcano, an earthquake, a tornado, a black hole, mass levitation, an ice age, and Miracle, which puts it all back. **Elementals** is the third set to choose (`js/elemental.js`): one great spell for each school. A hand of water that lifts a foe and throws it, a phoenix that dives like a bomb, rocks and foes hung in the air and hurled, flight with no broom, a door in the ground that opens again in the sky, a legion of ghost wizards, a serpent of lightning, a wave of ice, a pillar of sunlight, and an eclipse in which your shadow strikes every foe at once. Changing a slot in Legendary or Elementals saves the result as a new palette, so the original stays. Up to twelve palettes. The wand button still opens all ten schools, with your palette in the middle.

Ten schools with ten spells each. With a target locked, bolts focus on it; with no target they spread out.

| File | Holds |
| --- | --- |
| `js/util.js` | Maths, terrain height, sculpting helpers (`loft`, `robe`, `membrane`), surface textures, the physically based material |
| `js/assets.js` | Loads everything in `assets/`, then the scripts below in order |
| `js/world.js` | Sky, lake, grass, trees, ruins, sun and contact-hardening shadows, ambient occlusion, lens blur (`lens`, `pDof`) and film grade |
| `js/fx.js` | Particles, energy meshes, lightning, sound effects and music |
| `js/elements.js` | Fire, water and ice: flipbook sprites from 3D fluid simulations (`burst.jpg`, `flame.jpg`, `splash.jpg`), and see-through water and ice that bend the scene behind them |
| `js/wind.js` | Wind: streaks of powder snow along the flow (`wisp`), flecks and leaves, and funnels, blades and domes that bend the scene behind them |
| `js/actors.js` | Skinned characters, motion blending, moving cloth (`GLSL_CLOTH`, `swayCloth`), spirit creatures made of light |
| `js/breakables.js` | Destruction, rubble, lasting marks, spreading fire, levitation |
| `js/creatures.js` | Simple models, foe stats and behaviour, spell reactions |
| `js/spells.js` | Spell building blocks and the `SPELLS` table |
| `js/land.js` | Open world: places, roads, terrain, streamed ground marks and forests |
| `js/build.js` | Open world: buildings made of blocks, what supports what, collapse, fire |
| `js/folk.js` | Townsfolk, raids, and monsters that keep outside the towns |
| `js/roam.js` | Open world: walking, swimming, the broom, strongholds, compass, map, saving |
| `js/builder.js` | The Builder: lifting and throwing, walls, bridges, towers, cottages, trees, hills, and saving what was built |
| `js/shop.js` | Legendary, Elementals and Builder in the iPhone app: the lock, buying and restoring. On the website all are free |
| `js/god.js` | Legendary spells, craters and mountains in the open world, floods, earthquakes, force fields, mending |
| `js/elemental.js` | Elementals: ten great spells, one per school, each a short show of its own (water hand, phoenix, ghost legion, eclipse) |
| `js/story.js` | The narrated flight and the ending: camera shots and captions timed to `assets/voice/*.mp3` |
| `js/chapters.js` | The Long Night and The Sky Islands: sieges, hearth fires, the Winter Queen, islands, rings, the dragon, and the Chapters screen |
| `js/trials.js` | Wishing Stars: the twelve trials and their gifts |
| `js/duel.js` | Duel mode: the rivals, their spells and how they think |
| `js/palettes.js` | Spell palettes: slots, the editor, and saving |
| `js/main.js` | Input, camera, waves, HUD, menus |

To add or change a spell, edit its row in `SPELLS`: name, description, mana cost, effect.

Palettes are saved in the browser, and on claude.ai also in the player's private space (`data/users/<id>/`), which needs the artifact to declare the `db` and `user` capabilities.

All scripts share one global scope, so a function name may be used only once across `js/`.

If a device falls behind, the game lowers its own resolution and grass, then drops shadows and ambient occlusion and takes fewer lens blur samples, and gives them back once it runs quickly again (`quality` in js/world.js, stepped in `frame` in js/main.js).

The iPhone app is in [`app/`](app/README.md): the same game in a Capacitor shell, built on GitHub.

## Credits

- Surfaces, skies and scanned props: [Poly Haven](https://polyhaven.com), CC0.
- Bodies, skin and most clothing and weapons: [MakeHuman community](http://www.makehumancommunity.org) assets, CC0, reshaped, recoloured and simplified.
- Asymmetric tunic (goblin) by DredNicolson and plague doctor mask (dark wizard) by Elvaerwyn, both from the MakeHuman community, [CC BY](https://creativecommons.org/licenses/by/4.0/), recoloured and simplified.
- Character motion: Universal Animation Library 1 and 2 by Quaternius, CC0, retargeted.
- Music by Kevin MacLeod, CC BY 4.0, and CC0 sound effects: listed in [assets/CREDITS.md](assets/CREDITS.md). The CC BY credit is shown on the Settings screen and has to stay there.
