// ai.js — the Glacier Yellows skip: pick a shot, aim it, and throw it.
// One clear job: the computer opponent. It draws to the button, and takes out
// a red stone that is sitting shot, with a human-sized miss built in.

import { HACK, TEE, THROW, FAR_HOG_X } from './config.js';
import { speedForDistance } from './physics.js';

function distToTee(s) {
  return Math.hypot(s.x - TEE.x, s.y - TEE.y);
}

/** The red stone currently counting (closest to the button), if any. */
function shotStone(stones) {
  const reds = stones.filter((s) => !s.removed && s.team === 'red');
  if (reds.length === 0) return null;
  reds.sort((a, b) => distToTee(a) - distToTee(b));
  return reds[0];
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Choose the AI's shot: { targetX, targetY, power, curlSign, label }.
 * A take-out aims at the shot stone with extra weight; a draw aims just past
 * the button so it can nestle in behind a guard.
 */
export function chooseAiShot(stones) {
  const shot = shotStone(stones);
  const takeOut = shot && distToTee(shot) < 120 && Math.random() < 0.5;
  if (takeOut) {
    const targetX = shot.x + (Math.random() - 0.5) * 26;
    const targetY = shot.y + (Math.random() - 0.5) * 26;
    const travel = Math.hypot(targetX - HACK.x, targetY - HACK.y);
    const power = clamp((speedForDistance(travel + 260) - THROW.minSpeed) / (THROW.maxSpeed - THROW.minSpeed), 0.5, 1);
    return {
      targetX,
      targetY,
      power,
      curlSign: Math.random() < 0.5 ? 1 : -1,
      label: 'Take-out on the shot stone!',
    };
  }
  // Draw: aim a touch past the button, with a small random miss.
  const targetX = TEE.x + (Math.random() - 0.5) * 44;
  const targetY = TEE.y + (Math.random() - 0.5) * 70;
  const travel = Math.hypot(targetX - HACK.x, targetY - HACK.y);
  const power = clamp((speedForDistance(travel) - THROW.minSpeed) / (THROW.maxSpeed - THROW.minSpeed), 0.05, 1);
  return {
    targetX,
    targetY,
    power,
    curlSign: targetY < TEE.y ? -1 : 1,
    label: 'Draw to the button',
  };
}

/** Turn a chosen target into an aim angle from the hack, compensating the curl. */
export function aimAt(targetX, targetY, curlSign, power) {
  const raw = Math.atan2(targetY - HACK.y, targetX - HACK.x);
  // Curl bends the stone off its launch line, so aim a touch the other way;
  // a soft draw bends far more than a heavy take-out.
  const compensation = curlSign * 0.05 * (1 - power * 0.6);
  return clamp(raw + compensation, -0.5, 0.5);
}

export { FAR_HOG_X };
