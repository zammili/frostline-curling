# frostline-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/zammili/frostline-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/zammili/frostline-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Frostline** is a complete curling game played from above on a desktop browser: Aurora Curling Club (blue) against Borealis Curling Club (gold) over four ends of five stones each. Draw to the button, curl around guards, throw take-outs, and sweep to carry the stone further and straighter. Stones slide with ice drag and a curl that grows as they slow, collide as equal-mass granite, and settle where the physics says they should; the house is scored at the end, the hammer passes to the side that did not score, and the closest stone to the button decides the count.

No libraries, no build step and no network request: `game/index.html` loads its own ES modules and sounds are synthesised with the Web Audio API. `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` into the output folder and writes `dossier.json` with the vendored `buildDossier` from `vendor/makefun-game.ts`.

**How to play:** move the mouse across the sheet to aim; press **A** or **D** to curl left (out-turn) or right (in-turn); hold **Space** (or the mouse button) to fill the weight meter and release to throw; hold **Space** (or click) while your stone runs to sweep; **Enter** moves on after each end.

## Run it

```sh
# hand in the entry: writes out/game, out/screenshots and out/dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

# play it locally (any static server works)
node serve.ts            # then open http://localhost:8080

# screenshots: the four scenes behind ?shot=cover|aim|house|end
#   http://localhost:8080/?shot=cover&seed=1
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=nj55s4jw&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
