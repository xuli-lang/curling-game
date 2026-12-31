// physics.js — how a stone slides, curls, collides and stops.
// One clear job: motion. It knows nothing about turns, scores or drawing.

import { HACK, SHEET, STONE_R, THROW, BACK_LINE_X, FAR_HOG_X } from './config.js';

/** A stone on the ice: position, velocity, team, and whether it is still sliding. */
export function makeStone(teamId, x, y) {
  return {
    team: teamId,
    x,
    y,
    vx: 0,
    vy: 0,
    moving: false,
    delivered: false, // thrown this end (vs. placed by a demo state)
    removed: false, // hogged or out of play
    removeReason: '',
  };
}

export function stoneSpeed(s) {
  return Math.hypot(s.vx, s.vy);
}

/**
 * Advance one sliding stone by dt seconds.
 * curlSign: +1 curls toward the top of the screen, -1 toward the bottom, 0 runs straight.
 * sweeping: less friction, less curl. nudge: -1/0/+1 steering while sweeping.
 */
export function stepStone(s, dt, curlSign, sweeping, nudge) {
  const speed = stoneSpeed(s);
  if (speed <= 0) return;
  const friction = sweeping ? THROW.sweepFriction : THROW.friction;
  // Friction eats speed along the direction of travel.
  const decel = friction * dt;
  const ns = Math.max(0, speed - decel);
  const kx = s.vx / speed;
  const ky = s.vy / speed;
  s.vx = kx * ns;
  s.vy = ky * ns;
  // Curl: a steady sideways push while the stone slides, so a slow draw bends
  // and a fast take-out runs almost straight, like real ice.
  const curlFactor = sweeping ? THROW.sweepCurlFactor : 1;
  s.vy += -curlSign * THROW.curl * curlFactor * dt;
  // A sweeper can steer a sliding stone a touch.
  if (sweeping && nudge !== 0) s.vy += nudge * THROW.sweepNudge * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (stoneSpeed(s) < THROW.stopSpeed) {
    s.vx = 0;
    s.vy = 0;
    s.moving = false;
  }
}

/** Push two overlapping stones apart and trade momentum along their centres. */
export function collidePair(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = STONE_R * 2;
  if (dist <= 0 || dist >= min) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  // Separate the overlap so stones never stick together.
  const overlap = (min - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  // Exchange the velocity along the line of centres, with a little loss.
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel >= 0) return true; // already moving apart
  const impulse = (-(1 + THROW.restBounce) * rel) / 2;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  a.moving = true;
  b.moving = true;
  return true;
}

/** Run every pairwise collision once; call repeatedly until nothing overlaps. */
export function resolveCollisions(stones) {
  const live = stones.filter((s) => !s.removed);
  let hit = false;
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      if (collidePair(live[i], live[j])) hit = true;
    }
  }
  return hit;
}

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

/** A stone is out of play when it crosses the back line or a side line. */
export function outOfPlay(s) {
  if (s.x - STONE_R > BACK_LINE_X) return 'past the back line';
  if (s.y < SHEET.top + 2 || s.y > SHEET.bottom - 2) return 'over the side line';
  return '';
}

/** A delivered stone that stops short of the far hog line is hogged and removed. */
export function hogged(s) {
  return s.delivered && !s.moving && s.x < FAR_HOG_X;
}

/** Ghost-simulate a throw from the hack, for the dotted aim guide. */
export function predictPath(angle, power, curlSign, steps = 90, dt = 1 / 30) {
  const speed = THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed) * power;
  const ghost = makeStone('red', HACK.x, HACK.y);
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  ghost.moving = true;
  const pts = [{ x: ghost.x, y: ghost.y }];
  for (let i = 0; i < steps; i++) {
    stepStone(ghost, dt, curlSign, false, 0);
    pts.push({ x: ghost.x, y: ghost.y });
    if (!ghost.moving) break;
    if (ghost.x > BACK_LINE_X) break;
  }
  return pts;
}

/** The launch speed a draw needs to stop a given distance down the sheet. */
export function speedForDistance(d, sweeping = false) {
  const a = sweeping ? THROW.sweepFriction : THROW.friction;
  return Math.sqrt(2 * a * Math.max(0, d));
}
