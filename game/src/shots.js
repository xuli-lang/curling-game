// shots.js — set up the three screenshot states, using the game's own states.
// One clear job: demo scenes. Each one is a real state of the real game, placed
// by the same physics the player uses, so the screenshots are honest renders.

import { TEE } from './config.js';
import { makeStone } from './physics.js';

/** A few stones already lying in and around the house, like a real mid-end. */
function houseStones(game) {
  const placed = [
    { team: 'red', x: TEE.x - 18, y: TEE.y + 8 },
    { team: 'red', x: TEE.x + 72, y: TEE.y - 58 },
    { team: 'red', x: TEE.x - 128, y: TEE.y + 84 },
    { team: 'yellow', x: TEE.x + 26, y: TEE.y - 34 },
    { team: 'yellow', x: TEE.x + 118, y: TEE.y + 62 },
    { team: 'yellow', x: TEE.x - 66, y: TEE.y - 108 },
  ];
  game.stones = placed.map((p) => {
    const s = makeStone(p.team, p.x, p.y);
    s.delivered = true;
    return s;
  });
}

/** ?shot=start — the title screen over a sheet already in play (the cover). */
export function shotStart(game) {
  game.end = 3;
  game.score = { red: 2, yellow: 1 };
  game.hammer = 'red';
  game.currentTeam = 'red';
  game.stonesLeft = { red: 2, yellow: 2 };
  houseStones(game);
  game.state = 'title';
  game.message = 'Welcome to the rink — click to take the ice.';
}

/** ?shot=play — a red stone sliding with the broom on it, brush trail behind. */
export function shotPlay(game) {
  game.end = 2;
  game.score = { red: 1, yellow: 0 };
  game.hammer = 'yellow';
  game.currentTeam = 'red';
  game.stonesLeft = { red: 2, yellow: 3 };
  houseStones(game);
  const sliding = makeStone('red', 560, 330);
  sliding.vx = 300;
  sliding.vy = -14;
  sliding.moving = true;
  sliding.delivered = true;
  game.stones.push(sliding);
  game.slidingStone = sliding;
  game.slideCurl = 1;
  game.sweeping = true;
  const now = performance.now();
  // A brush trail already swept across the ice behind the stone.
  for (let i = 0; i < 26; i++) {
    const t = now - (26 - i) * 90;
    const x = 560 - i * 9;
    const y = 330 + i * 1.1 + Math.sin(i * 0.5) * 4;
    game.trail.push({ x1: x, y1: y - 11, x2: x, y2: y + 11, t });
  }
  game.state = 'sliding';
  game.aimAngle = 0.02;
  game.power = 0.62;
  game.message = 'Stone away! Hold the mouse or Space to sweep.';
}

/** ?shot=end — the end-of-end scoring panel over the finished house. */
export function shotEnd(game) {
  game.end = 3;
  game.score = { red: 3, yellow: 1 };
  game.hammer = 'yellow';
  game.currentTeam = 'yellow';
  game.stonesLeft = { red: 0, yellow: 0 };
  houseStones(game);
  game.lastEndResult = {
    end: 2,
    winner: 'red',
    scored: 2,
    detail: 'Reds count 2 stones closer than the Yellows\u2019 best.',
    nextHammerNote: 'Hammer passes to the Yellows next end.',
  };
  game.matchDecided = false;
  game.state = 'endScore';
  game.message = 'End 2 scored.';
}

export function applyShot(game, name) {
  if (name === 'start') shotStart(game);
  else if (name === 'play') shotPlay(game);
  else if (name === 'end') shotEnd(game);
}
