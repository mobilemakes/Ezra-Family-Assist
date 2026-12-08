# Pulp Drop

A 3D fruit-slicing puzzle game for the browser, built with three.js and Rapier physics.

Swipe across the fruit stuck in the wooden funnel to slice it. Pieces thin enough to fit
through the gap drop into the juice jar. Fill the jar to the target line before you run
out of moves.

## Play

```bash
npm install
npm run dev      # local dev server
npm run build    # writes one self-contained file: dist/index.html
```

`dist/index.html` runs on its own (physics WASM, code and styles are all inlined), so it can
be opened from disk or hosted anywhere.

## How it works

- **Real slicing.** `src/slicer.js` cuts each piece's triangle mesh with the swipe plane, caps
  the cut face, and gives each half a convex-hull collider in Rapier.
- **Real cross-sections.** Every vertex carries its position inside the original fruit, and
  `src/fruits.js` colours skin and flesh with GLSL recipes, so any cut shows the right rind,
  pith, seeds and core.
- **Endless levels.** `src/levels.js` generates level *n* from a seed, so the same level
  always looks the same. Difficulty rises with gap width, fruit size, move budget and
  modifiers. Every 10th level is a bigger "Big squeeze".

## Fruits

Watermelon, orange, apple, lemon, kiwi, coconut (tough shell), dragon fruit, pineapple
(tough), lime, peach, cantaloupe, grapefruit and pumpkin (tough), plus a bonus golden apple.

## Challenges

| Unlocks | Modifier | What it does |
| --- | --- | --- |
| 3 | Golden apple | Juice it for +2 moves |
| 4 | Pegs | Brass pegs snag big chunks |
| 5 | Ice blocks | Clog the funnel; sliceable but not juice |
| 7 | Fruit salad | Two or three fruits at once |
| 9 | Bomb | Slicing it ends the level; let it drop out |
| 11 | Narrow gap | Slice thinner |
| 12 | Paddle wheel | Spins under the gap and bats chunks back up |
| 15 | Honey walls | Sticky walls; only small pieces slide |
| 17 | Splitter | A post splits the gap in two |
| 19 | Trapdoor | Opens and shuts under the gap on a timer |
| 22 | Beat the clock | A countdown on top of the move limit |

Stars are awarded by moves (or time) left. Progress is saved in the browser.
