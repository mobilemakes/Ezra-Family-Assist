# DEAD AIR 無音放送

An open-world 1v1 fighting game drawn like 1980s anime cels. Static files, no build step.

    cd dead-air && python3 -m http.server 8000

Then open http://localhost:8000. Append `?low` for the lighter graphics setting.

- `src/` game code: `main.js` (loop, free roam), `story.js` (scenes and endings), `script.js` (dialogue), `fight.js` and `moves.js` (combat), `world.js`, `sky.js`, `geo.js`, `paint.js` (city), `actor.js`, `anim.js`, `toon.js` (characters)
- `references.html` and `ref/` reference pictures with artist, licence and source, plus a viewer for the cast and motion clips
- `tools/` scripts that baked the models, motion, fonts and palettes, and the playtest scenarios. They were run from a scratch folder with the original downloads, which are not included, so paths need adjusting.

Credits: VRoid Studio sample models (pixiv), CMU Graphics Lab Motion Capture Database (NSF EIA-0196217, BVH conversion by B. Hahne), three.js (MIT), Dela Gothic One, RocknRoll One and DotGothic16 (SIL OFL), voices made with ElevenLabs. Pictures in `ref/` keep their own licences, listed in `ref/pool.json`.
