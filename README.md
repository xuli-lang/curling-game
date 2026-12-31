# Sweep Shot Curling

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/xuli-lang/curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/xuli-lang/curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Bounty: [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125)

## The entry

A complete curling match on a top-down sheet: 6 ends, 4 stones a side, hammer and
last-stone advantage, sweeping that bends the line, curl, take-outs and draws —
you play the Ember Reds against the Glacier Yellows, who draw to the button and
take out anything sitting shot.

## How to play

- **Aim** with the mouse — the dotted line previews the stone's path, curl included.
- **Hold the mouse** (or Space) to charge the power bar, **release to throw**.
- While a stone slides, **hold the mouse or Space to sweep**: sweeping carries the
  stone further and straightens its curl; arrow keys steer it a touch.
- **T** switches in-turn / out-turn. **M** mutes. **R** restarts at the end.
- Scoring is curling's own: after each end, every stone closer to the button than
  the opponent's best counts one. The team that did not score takes the hammer
  next end; a level match after 6 ends goes to an extra end.

## How to run

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network
requests: every script, sound and pixel is made by the files under `game/`.

## Layout

- `game/index.html` — the page.
- `game/src/config.js` — rink, match and physics constants.
- `game/src/physics.js` — sliding, curl, friction, collisions, hog rule.
- `game/src/ai.js` — the Glacier Yellows skip: draws and take-outs.
- `game/src/render.js` — ice, house, stones, brush trail, scoreboard, overlays.
- `game/src/game.js` — ends, turns, throws, sweeping and scoring.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files).
- `game/src/shots.js` — the three screenshot states (`?shot=start|play|end`).
- `game/src/main.js` — boot and frame loop.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
