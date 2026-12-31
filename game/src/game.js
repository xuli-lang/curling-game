// game.js — the match itself: ends, turns, throws, sweeping and scoring.
// One clear job: state. It asks physics how stones move and render how to show it.

import {
  HACK,
  TEE,
  STONE_R,
  STONE_OUT_R,
  ENDS_TOTAL,
  STONES_PER_TEAM_PER_END,
  THROW,
  AIM,
  TRAIL_LIFE,
} from './config.js';
import { makeStone, stepStone, resolveCollisions, anyMoving, outOfPlay, hogged, predictPath } from './physics.js';
import { chooseAiShot, aimAt } from './ai.js';
import { SoundBank } from './audio.js';

export function distToTee(s) {
  return Math.hypot(s.x - TEE.x, s.y - TEE.y);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class Game {
  constructor() {
    this.sounds = new SoundBank();
    this.buttons = [];
    this.trail = [];
    this.resetMatch();
  }

  resetMatch() {
    this.state = 'title';
    this.end = 1;
    this.score = { red: 0, yellow: 0 };
    this.hammer = 'yellow'; // Yellows hold the hammer first, so Reds throw first.
    this.currentTeam = 'red';
    this.stones = [];
    this.stonesLeft = { red: STONES_PER_TEAM_PER_END, yellow: STONES_PER_TEAM_PER_END };
    this.aimAngle = 0;
    this.power = 0.45;
    this.curlSign = 1; // +1 in-turn (curls up the screen), -1 out-turn
    this.charging = false;
    this.chargeDir = 1;
    this.sweeping = false;
    this.sweepNudge = 0;
    this.slidingStone = null;
    this.slideCurl = 1;
    this.aimPath = [];
    this.message = 'Welcome to the rink — click to take the ice.';
    this.lastEndResult = null;
    this.matchDecided = false;
    this.aiTimer = 0;
    this.aiShot = null;
    this.sweepTickTimer = 0;
    this.updateAimPath();
  }

  startMatch() {
    this.resetMatch();
    this.state = 'aim';
    this.message = 'End 1 — Reds to throw. Aim with the mouse, hold to charge power.';
    this.sounds.ensure();
    this.sounds.click();
  }

  restart() {
    this.startMatch();
  }

  /** Begin a fresh end: clear the sheet, hammer throws last. */
  startEnd() {
    this.stones = [];
    this.stonesLeft = { red: STONES_PER_TEAM_PER_END, yellow: STONES_PER_TEAM_PER_END };
    this.currentTeam = this.hammer === 'red' ? 'yellow' : 'red';
    this.state = 'aim';
    this.message = `End ${this.end} — ${this.currentTeam === 'red' ? 'Reds' : 'Yellows'} to throw.`;
    this.updateAimPath();
  }

  updateAimPath() {
    this.aimPath = predictPath(this.aimAngle, this.power, this.curlSign);
  }

  setAimFromPoint(mx, my) {
    const raw = Math.atan2(my - HACK.y, mx - HACK.x);
    this.aimAngle = clamp(raw, -AIM.maxAngle, AIM.maxAngle);
    this.updateAimPath();
  }

  beginCharge() {
    if (this.state !== 'aim' || this.currentTeam !== 'red') return;
    this.state = 'charging';
    this.charging = true;
    this.chargeDir = 1;
    this.sounds.ensure();
  }

  /** Throw the current team's stone with the charged power. */
  throwStone() {
    if (this.state !== 'charging' && this.state !== 'aim') return;
    if (this.stonesLeft[this.currentTeam] <= 0) return;
    const speed = THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed) * this.power;
    const stone = makeStone(this.currentTeam, HACK.x, HACK.y);
    stone.vx = Math.cos(this.aimAngle) * speed;
    stone.vy = Math.sin(this.aimAngle) * speed;
    stone.moving = true;
    stone.delivered = true;
    this.stones.push(stone);
    this.stonesLeft[this.currentTeam] -= 1;
    this.slidingStone = stone;
    this.slideCurl = this.curlSign;
    this.state = 'sliding';
    this.charging = false;
    this.sweeping = false;
    this.sounds.startSlide();
    this.message =
      this.currentTeam === 'red'
        ? 'Stone away! Hold the mouse or Space to sweep.'
        : 'Yellows are sliding… hold the mouse or Space to sweep it.';
  }

  /** The AI lines up its shot, then throws it. */
  aiTakeTurn(dt) {
    if (this.state !== 'aiThink') return;
    this.aiTimer -= dt;
    if (!this.aiShot) {
      this.aiShot = chooseAiShot(this.stones);
      this.message = `Yellows: ${this.aiShot.label}`;
    }
    if (this.aiTimer > 0.55) {
      // Show the aim settling on the target before the throw.
      const t = 1 - this.aiTimer / 1.1;
      this.aimAngle = aimAt(this.aiShot.targetX, this.aiShot.targetY, this.aiShot.curlSign, this.aiShot.power);
      this.power = this.aiShot.power * (0.4 + 0.6 * t);
      this.curlSign = this.aiShot.curlSign;
      this.updateAimPath();
      return;
    }
    this.power = this.aiShot.power;
    this.curlSign = this.aiShot.curlSign;
    this.aimAngle = aimAt(this.aiShot.targetX, this.aiShot.targetY, this.aiShot.curlSign, this.aiShot.power);
    this.aiShot = null;
    // throwStone only throws from an aiming state, so step into one first.
    this.state = 'charging';
    this.throwStone();
  }

  /** Whose turn is next, or whether the end is over. */
  advanceTurn() {
    if (this.stonesLeft.red > 0 || this.stonesLeft.yellow > 0) {
      // Alternate throws; the hammer team throws the last stone of the end.
      this.currentTeam = this.currentTeam === 'red' ? 'yellow' : 'red';
      if (this.currentTeam === 'yellow') {
        this.state = 'aiThink';
        this.aiTimer = 1.1;
        this.aiShot = null;
        this.message = 'Yellows are lining up…';
      } else {
        this.state = 'aim';
        this.power = 0.45;
        this.updateAimPath();
        this.message = `Your stone, Reds. ${this.stonesLeft.red} left this end.`;
      }
    } else {
      this.scoreEnd();
    }
  }

  /** Count the end: stones closer than the opponent's closest all score. */
  scoreEnd() {
    const inHouse = this.stones.filter((s) => !s.removed && distToTee(s) < STONE_OUT_R);
    const reds = inHouse.filter((s) => s.team === 'red').sort((a, b) => distToTee(a) - distToTee(b));
    const yellows = inHouse.filter((s) => s.team === 'yellow').sort((a, b) => distToTee(a) - distToTee(b));
    let winner = null;
    let scored = 0;
    if (reds.length > 0 && (yellows.length === 0 || distToTee(reds[0]) < distToTee(yellows[0]))) {
      winner = 'red';
      const bestYellow = yellows.length > 0 ? distToTee(yellows[0]) : Infinity;
      scored = reds.filter((s) => distToTee(s) < bestYellow).length;
    } else if (yellows.length > 0 && (reds.length === 0 || distToTee(yellows[0]) < distToTee(reds[0]))) {
      winner = 'yellow';
      const bestRed = reds.length > 0 ? distToTee(reds[0]) : Infinity;
      scored = yellows.filter((s) => distToTee(s) < bestRed).length;
    }
    if (winner) this.score[winner] += scored;
    const detail =
      winner === null
        ? 'No stone in the house counts — nobody scores.'
        : winner === 'red'
          ? `Reds count ${scored} stone${scored > 1 ? 's' : ''} closer than the Yellows' best.`
          : `Yellows count ${scored} stone${scored > 1 ? 's' : ''} closer than the Reds' best.`;
    // The team that did not score takes the hammer next end; a blank end keeps it.
    const prevHammer = this.hammer;
    if (winner) this.hammer = winner === 'red' ? 'yellow' : 'red';
    const nextHammerNote =
      winner === null
        ? `Blank end — the hammer stays with ${prevHammer === 'red' ? 'the Reds' : 'the Yellows'}.`
        : `Hammer passes to ${this.hammer === 'red' ? 'the Reds' : 'the Yellows'} next end.`;
    this.lastEndResult = {
      end: this.end,
      winner,
      scored,
      detail,
      nextHammerNote,
    };
    this.sounds.stopSlide();
    this.sounds.chime();
    if (this.end >= ENDS_TOTAL && this.score.red !== this.score.yellow) {
      // Decided after 6 ends: show the end panel, then the final result.
      this.matchDecided = true;
    } else if (this.end >= ENDS_TOTAL + 1) {
      // Still level after the extra end: call it a draw.
      this.matchDecided = true;
    } else {
      this.matchDecided = false;
      this.end += 1;
    }
    this.state = 'endScore';
    this.message =
      this.matchDecided && this.score.red === this.score.yellow
        ? 'Level after the extra end — a draw!'
        : this.end > ENDS_TOTAL
          ? 'Level after 6 ends — an extra end will decide it!'
          : `End ${this.lastEndResult.end} scored.`;
  }

  /** Move to the next end, or show the final result. */
  nextEnd() {
    if (this.matchDecided) {
      this.state = 'matchEnd';
      this.message = 'Full time at the rink.';
      return;
    }
    this.startEnd();
  }

  /** Leave a fading brush mark on the ice behind the sliding stone. */
  recordTrailMark(stone, dt) {
    const now = performance.now();
    const sp = Math.hypot(stone.vx, stone.vy) || 1;
    const ax = stone.vx / sp;
    const ay = stone.vy / sp;
    const hx = stone.x + ax * 30;
    const hy = stone.y + ay * 30;
    this.trail.push({ x1: hx - ay * 12, y1: hy + ax * 12, x2: hx + ay * 12, y2: hy - ax * 12, t: now });
    void dt;
  }

  pruneTrail(now) {
    const cutoff = now - TRAIL_LIFE * 1000;
    while (this.trail.length > 0 && this.trail[0].t < cutoff) this.trail.shift();
  }

  update(dt) {
    const now = performance.now();
    this.pruneTrail(now);
    if (this.state === 'charging' && this.charging) {
      this.power += this.chargeDir * (dt / AIM.chargeSeconds);
      if (this.power >= 1) {
        this.power = 1;
        this.chargeDir = -1;
      } else if (this.power <= 0.05) {
        this.power = 0.05;
        this.chargeDir = 1;
      }
      this.updateAimPath();
    }
    if (this.state === 'aiThink') this.aiTakeTurn(dt);
    if (this.state === 'sliding') {
      const stone = this.slidingStone;
      // Every moving stone slides and slows: the delivered one curls and can be
      // swept, a stone struck by it runs straight.
      for (const s of this.stones) {
        if (s.removed || !s.moving) continue;
        const isSliding = s === stone;
        stepStone(s, dt, isSliding ? this.slideCurl : 0, isSliding && this.sweeping, isSliding ? this.sweepNudge : 0);
      }
      if (stone && stone.moving && this.sweeping) {
        this.recordTrailMark(stone, dt);
        this.sweepTickTimer -= dt;
        if (this.sweepTickTimer <= 0) {
          this.sounds.sweepTick();
          this.sweepTickTimer = 0.18;
        }
      }
      // Stones it hits start moving too.
      const hit = resolveCollisions(this.stones);
      if (hit) this.sounds.knock(0.4 + Math.random() * 0.4);
      // Anything that ran out of play leaves at once.
      for (const s of this.stones) {
        if (s.removed || !s.moving) continue;
        const reason = outOfPlay(s);
        if (reason) {
          s.removed = true;
          s.removeReason = reason;
          s.moving = false;
          s.vx = 0;
          s.vy = 0;
          if (s === stone) this.message = `Stone ${reason} — out of play.`;
        }
      }
      if (!anyMoving(this.stones)) {
        this.sounds.stopSlide();
        this.finishSlide();
      }
    }
  }

  /** The slide is over: hog rule, then the next throw or the score. */
  finishSlide() {
    const stone = this.slidingStone;
    this.slidingStone = null;
    this.sweeping = false;
    if (stone && !stone.removed && hogged(stone)) {
      stone.removed = true;
      stone.removeReason = 'hogged';
      this.message = 'Hogged! The stone stopped short of the far hog line.';
    }
    if (this.state === 'sliding') this.advanceTurn();
  }

  /** A click on a canvas button; returns true when a button was hit. */
  clickButton(mx, my) {
    for (const b of this.buttons) {
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        if (b.id === 'start' || b.id === 'restart') this.startMatch();
        else if (b.id === 'nextEnd') this.nextEnd();
        return true;
      }
    }
    return false;
  }
}
