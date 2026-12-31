// main.js — boot the game: canvas, state, input, and the frame loop.
// One clear job: startup. ?shot=start|play|end opens a demo state for screenshots;
// otherwise the game opens on its title screen, ready to play.

import { CANVAS_W, CANVAS_H } from './config.js';
import { Game } from './game.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const game = new Game();
bindInput(canvas, game);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// A small handle for play-testing and screenshots; the game itself never uses it.
window.__curling = game;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  render(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Screen-reader status line, kept in step with the message bar.
const status = document.getElementById('status');
let lastMessage = '';
window.setInterval(() => {
  if (game.message !== lastMessage) {
    lastMessage = game.message;
    status.textContent = lastMessage;
  }
}, 300);
