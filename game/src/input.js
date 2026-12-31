// input.js — mouse and keyboard for one player.
// One clear job: input. It translates pointer and key events into game calls,
// and owns nothing else. The canvas is 1280x720 inside, scaled by the browser.

import { CANVAS_W, CANVAS_H } from './config.js';

function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

export function bindInput(canvas, game) {
  const mouse = { down: false };

  canvas.addEventListener('pointermove', (e) => {
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    if (game.state === 'aim' || game.state === 'charging') game.setAimFromPoint(p.x, p.y);
  });

  canvas.addEventListener('pointerdown', (e) => {
    game.sounds.ensure();
    mouse.down = true;
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    if (game.state === 'title' || game.state === 'endScore' || game.state === 'matchEnd') {
      if (game.clickButton(p.x, p.y)) return;
    }
    if (game.state === 'aim') game.beginCharge();
    else if (game.state === 'sliding') game.sweeping = true;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointerup', () => {
    mouse.down = false;
    if (game.state === 'charging') game.throwStone();
    game.sweeping = false;
  });

  canvas.addEventListener('pointercancel', () => {
    mouse.down = false;
    game.sweeping = false;
  });

  const held = new Set();

  window.addEventListener('keydown', (e) => {
    if (e.repeat) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        game.aimAngle = Math.max(-0.5, Math.min(0.5, game.aimAngle + (e.code === 'ArrowLeft' ? -0.01 : 0.01)));
        game.updateAimPath();
      }
      return;
    }
    held.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      game.sounds.ensure();
      if (game.state === 'aim') game.beginCharge();
      else if (game.state === 'sliding') game.sweeping = true;
      else if (game.state === 'title') game.startMatch();
    } else if (e.code === 'KeyS') {
      if (game.state === 'sliding') game.sweeping = true;
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      game.aimAngle = Math.max(-0.5, Math.min(0.5, game.aimAngle + (e.code === 'ArrowLeft' ? -0.02 : 0.02)));
      game.updateAimPath();
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      game.power = Math.max(0.05, Math.min(1, game.power + (e.code === 'ArrowUp' ? 0.05 : -0.05)));
      game.updateAimPath();
    } else if (e.code === 'KeyT') {
      game.curlSign = -game.curlSign;
      game.updateAimPath();
      game.message = game.curlSign > 0 ? 'In-turn: the stone curls up the sheet.' : 'Out-turn: the stone curls down the sheet.';
    } else if (e.code === 'KeyM') {
      const muted = game.sounds.toggleMute();
      game.message = muted ? 'Sound off. Press M to turn it back on.' : 'Sound on.';
    } else if (e.code === 'KeyR') {
      if (game.state === 'matchEnd' || game.state === 'endScore') game.startMatch();
    } else if (e.code === 'Enter') {
      if (game.state === 'title') game.startMatch();
      else if (game.state === 'endScore') game.nextEnd();
      else if (game.state === 'matchEnd') game.startMatch();
    }
  });

  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
    if (e.code === 'Space') {
      if (game.state === 'charging') game.throwStone();
      game.sweeping = false;
    } else if (e.code === 'KeyS') {
      game.sweeping = false;
    }
  });

  // Steering while sweeping: hold an arrow key and the broom bends the line.
  window.addEventListener('keydown', (e) => {
    if (game.state === 'sliding' && game.sweeping) {
      if (e.code === 'ArrowLeft') game.sweepNudge = -1;
      else if (e.code === 'ArrowRight') game.sweepNudge = 1;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') game.sweepNudge = 0;
  });

  return { mouse, held };
}
