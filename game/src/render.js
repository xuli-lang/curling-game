// render.js — everything the player sees, drawn on one canvas.
// One clear job: drawing. It reads game state and paints it; it never changes it.

import {
  CANVAS_W,
  CANVAS_H,
  SHEET,
  HACK,
  TEE,
  BACK_LINE_X,
  NEAR_HOG_X,
  FAR_HOG_X,
  HOUSE_RINGS,
  STONE_R,
  TEAMS,
  ENDS_TOTAL,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawIce(ctx) {
  // Boards around the sheet.
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#6e4c2e';
  for (let x = 0; x < CANVAS_W; x += 90) {
    ctx.fillRect(x, 0, 2, CANVAS_H);
    ctx.fillRect(x, 0, 90, 2);
  }
  // The ice itself, pale blue with a soft sheen and pebbled speckle.
  const ice = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  ice.addColorStop(0, '#cfe8ef');
  ice.addColorStop(0.5, '#e8f4f7');
  ice.addColorStop(1, '#c8e2ea');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 260; i++) {
    const x = SHEET.left + ((i * 137.5) % (SHEET.right - SHEET.left));
    const y = SHEET.top + ((i * 89.3) % (SHEET.bottom - SHEET.top));
    ctx.fillRect(x, y, 2, 2);
  }
  // Centre line down the sheet.
  ctx.strokeStyle = 'rgba(46,111,142,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.left, SHEET.centerY);
  ctx.lineTo(SHEET.right, SHEET.centerY);
  ctx.stroke();
  // Hog lines and the back line.
  ctx.strokeStyle = '#c8442c';
  ctx.lineWidth = 5;
  for (const x of [NEAR_HOG_X, FAR_HOG_X]) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.top);
    ctx.lineTo(x, SHEET.bottom);
    ctx.stroke();
  }
  ctx.strokeStyle = '#2e6f8e';
  ctx.beginPath();
  ctx.moveTo(BACK_LINE_X, SHEET.top);
  ctx.lineTo(BACK_LINE_X, SHEET.bottom);
  ctx.stroke();
  // Side lines.
  ctx.strokeStyle = '#2e6f8e';
  ctx.lineWidth = 4;
  ctx.strokeRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
}

function drawHouse(ctx) {
  for (const ring of HOUSE_RINGS) {
    ctx.beginPath();
    ctx.arc(TEE.x, TEE.y, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.color;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(TEE.x, TEE.y, HOUSE_RINGS[0].r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(30,60,80,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawHack(ctx) {
  ctx.fillStyle = '#3d2c1c';
  ctx.beginPath();
  ctx.moveTo(HACK.x - 26, HACK.y - 14);
  ctx.lineTo(HACK.x - 8, HACK.y);
  ctx.lineTo(HACK.x - 26, HACK.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(HACK.x - 26, HACK.y - 14);
  ctx.lineTo(HACK.x - 26, HACK.y + 14);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2b1d11';
  ctx.stroke();
}

export function drawStone(ctx, s, ghost = false) {
  const team = TEAMS[s.team];
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.45;
  // Soft shadow on the ice.
  ctx.beginPath();
  ctx.arc(s.x + 3, s.y + 4, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,40,60,0.25)';
  ctx.fill();
  // Granite body.
  const g = ctx.createRadialGradient(s.x - 5, s.y - 6, 2, s.x, s.y, STONE_R);
  g.addColorStop(0, '#f2f2f2');
  g.addColorStop(0.55, '#c9ccd2');
  g.addColorStop(1, '#8d929c');
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5f646d';
  ctx.stroke();
  // Team-coloured band and handle.
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R - 4, 0, Math.PI * 2);
  ctx.fillStyle = team.stone;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R - 8, 0, Math.PI * 2);
  ctx.fillStyle = team.stoneDark;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#e8e8e8';
  ctx.fill();
  ctx.restore();
}

/** The broom head sweeping just ahead of a sliding stone. */
export function drawBroom(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // A soft swept shine on the ice under the broom.
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 0, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-48, -3, 44, 6); // handle
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(22, -9);
  ctx.lineTo(22, 9);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a13b';
  ctx.fillRect(16, -9, 6, 18);
  ctx.restore();
}

/** Fading white streaks where the broom has been. */
export function drawTrail(ctx, trail, now) {
  for (const mark of trail) {
    const age = (now - mark.t) / 1000;
    const alpha = Math.max(0, 0.5 * (1 - age / 6));
    if (alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mark.x1, mark.y1);
    ctx.lineTo(mark.x2, mark.y2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Dotted ghost path of the shot the player is lining up. */
export function drawAimGuide(ctx, points, power) {
  ctx.save();
  ctx.setLineDash([2, 10]);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = power > 0.8 ? '#c8442c' : '#2e6f8e';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const end = points[points.length - 1];
  ctx.beginPath();
  ctx.arc(end.x, end.y, STONE_R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(46,111,142,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function stonePips(ctx, x, y, teamId, count, total) {
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    if (i < count) {
      ctx.fillStyle = TEAMS[teamId].stone;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fill();
    }
  }
}

export function drawHud(ctx, game) {
  // Top bar.
  ctx.fillStyle = 'rgba(24,42,56,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 72);
  ctx.fillStyle = '#f4f1e6';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SWEEP SHOT CURLING', 20, 36);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#bcd6de';
  ctx.fillText('a quick club match · 6 ends · 4 stones a side', 20, 58);

  // End and score, centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f1e6';
  ctx.font = 'bold 24px Georgia, serif';
  const endLabel = game.state === 'matchEnd' ? 'FINAL' : `END ${Math.min(game.end, ENDS_TOTAL)} / ${ENDS_TOTAL}`;
  ctx.fillText(endLabel, 640, 28);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = TEAMS.red.stone;
  ctx.fillText(`${game.score.red}`, 585, 56);
  ctx.fillStyle = '#f4f1e6';
  ctx.fillText('—', 640, 56);
  ctx.fillStyle = TEAMS.yellow.stone;
  ctx.fillText(`${game.score.yellow}`, 695, 56);

  // Hammer: who throws last this end.
  const hammerTeam = TEAMS[game.hammer];
  ctx.textAlign = 'right';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = hammerTeam.stone;
  ctx.fillText(`HAMMER ${hammerTeam.short}`, 1260, 28);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#bcd6de';
  const thrower = TEAMS[game.currentTeam];
  ctx.fillText(`to throw: ${thrower.name}`, 1260, 52);

  // Stones left, bottom-left.
  ctx.textAlign = 'left';
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#f4f1e6';
  ctx.fillText('RED', 20, 690);
  stonePips(ctx, 70, 690, 'red', game.stonesLeft.red, 4);
  ctx.fillText('YEL', 200, 690);
  stonePips(ctx, 250, 690, 'yellow', game.stonesLeft.yellow, 4);

  // Message line, bottom-centre.
  ctx.textAlign = 'center';
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(game.message, 640, 690);

  // Power bar, bottom-right, while aiming or charging.
  if (game.state === 'aim' || game.state === 'charging') {
    const bx = 1000;
    const by = 678;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, bx, by, 220, 16, 8);
    ctx.fill();
    const w = 220 * game.power;
    const grad = ctx.createLinearGradient(bx, 0, bx + 220, 0);
    grad.addColorStop(0, '#7fc4a8');
    grad.addColorStop(0.55, '#f2b705');
    grad.addColorStop(1, '#c8442c');
    ctx.fillStyle = grad;
    if (w > 0) {
      roundRect(ctx, bx, by, w, 16, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#f4f1e6';
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(game.state === 'charging' ? 'POWER — release to throw!' : 'POWER — hold mouse to charge', bx - 10, by + 8);
    // Turn indicator.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#f4f1e6';
    ctx.fillText(`TURN: ${game.curlSign > 0 ? 'IN ↺ (curls up)' : 'OUT ↻ (curls down)'}  [T to switch]`, 470, 690);
  }
}

function overlayPanel(ctx, title, lines, buttons) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,22,32,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const pw = 640;
  const ph = 150 + lines.length * 34 + (buttons.length > 0 ? 64 : 0);
  const px = (CANVAS_W - pw) / 2;
  const py = (CANVAS_H - ph) / 2;
  ctx.fillStyle = '#f4f1e6';
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.strokeStyle = '#2e6f8e';
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1c2f3d';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title, CANVAS_W / 2, py + 52);
  ctx.font = '19px Georgia, serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, CANVAS_W / 2, py + 102 + i * 34);
  });
  const drawn = [];
  buttons.forEach((b, i) => {
    const bw = 240;
    const bh = 46;
    const bx = CANVAS_W / 2 - bw / 2;
    const by = py + ph - 62 - (buttons.length - 1 - i) * 56;
    ctx.fillStyle = '#2e6f8e';
    roundRect(ctx, bx, by, bw, bh, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(b.label, CANVAS_W / 2, by + bh / 2 + 1);
    drawn.push({ ...b, x: bx, y: by, w: bw, h: bh });
  });
  ctx.restore();
  return drawn;
}

export function drawTitle(ctx, game) {
  const buttons = overlayPanel(
    ctx,
    'SWEEP SHOT CURLING',
    [
      'A quick club match on the ice: 6 ends, 4 stones a side.',
      'Move the mouse to aim, hold it to charge power, release to throw.',
      'While a stone slides, hold the mouse (or Space) to sweep —',
      'sweeping carries it further and straightens its curl. T switches turn.',
      'Out-throw the Glacier Yellows. Closest stone to the button scores.',
    ],
    [{ id: 'start', label: 'Take the ice  ▶' }],
  );
  game.buttons = buttons;
}

export function drawEndScore(ctx, game) {
  const r = game.lastEndResult;
  const title = r.scored === 0 ? `END ${r.end} — BLANK END` : `END ${r.end} — ${TEAMS[r.winner].name.toUpperCase()} SCORE ${r.scored}`;
  const lines = [
    `${TEAMS.red.name} ${game.score.red}  —  ${game.score.yellow} ${TEAMS.yellow.name}`,
    r.detail,
    r.nextHammerNote,
  ];
  const buttons = [
    {
      id: 'nextEnd',
      label: game.matchDecided ? 'See the final result  ▶' : game.end > ENDS_TOTAL ? 'Play the extra end  ▶' : 'Next end  ▶',
    },
  ];
  game.buttons = overlayPanel(ctx, title, lines, buttons);
}

export function drawMatchEnd(ctx, game) {
  const winner = game.score.red > game.score.yellow ? 'red' : game.score.yellow > game.score.red ? 'yellow' : null;
  const title = winner ? `${TEAMS[winner].name.toUpperCase()} WIN THE MATCH!` : 'A DEAD-LEVEL DRAW!';
  const lines = [
    `Final score: ${TEAMS.red.name} ${game.score.red} — ${game.score.yellow} ${TEAMS.yellow.name}`,
    winner === 'red'
      ? 'The Ember Reds take the club trophy home. Lovely sweeping!'
      : winner === 'yellow'
        ? 'The Glacier Yellows edge it. Demand a rematch!'
        : 'Nobody could split them. Play the extra end — go on, one more!',
    'Thanks for playing Sweep Shot Curling.',
  ];
  game.buttons = overlayPanel(ctx, title, lines, [{ id: 'restart', label: 'Play again  ↻' }]);
}

/** Paint one frame: ice, house, trail, stones, guide, HUD, and any overlay. */
export function render(ctx, game, now) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawIce(ctx);
  drawHouse(ctx);
  drawHack(ctx);
  drawTrail(ctx, game.trail, now);
  if ((game.state === 'aim' || game.state === 'charging') && game.currentTeam === 'red') {
    drawAimGuide(ctx, game.aimPath, game.power);
  }
  for (const s of game.stones) {
    if (!s.removed) drawStone(ctx, s);
  }
  // Speed streaks trailing a fast sliding stone.
  if (game.state === 'sliding' && game.slidingStone && game.slidingStone.moving) {
    const st = game.slidingStone;
    const sp = Math.hypot(st.vx, st.vy);
    if (sp > 120) {
      const ax = st.vx / sp;
      const ay = st.vy / sp;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 12;
        const px = -ay * off;
        const py = ax * off;
        ctx.globalAlpha = 0.55 - i * 0.14;
        ctx.beginPath();
        ctx.moveTo(st.x - ax * (26 + i * 12) + px, st.y - ay * (26 + i * 12) + py);
        ctx.lineTo(st.x - ax * (44 + i * 12) + px, st.y - ay * (44 + i * 12) + py);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // The stone on the hack, waiting to be thrown.
  if ((game.state === 'aim' || game.state === 'charging') && game.stonesLeft[game.currentTeam] > 0) {
    drawStone(ctx, { team: game.currentTeam, x: HACK.x, y: HACK.y });
  }
  // Broom ahead of the sliding stone while sweeping.
  if (game.state === 'sliding' && game.sweeping && game.slidingStone) {
    const st = game.slidingStone;
    const sp = Math.hypot(st.vx, st.vy) || 1;
    const ax = st.vx / sp;
    const ay = st.vy / sp;
    drawBroom(ctx, st.x + ax * 34, st.y + ay * 34, Math.atan2(ay, ax));
  }
  drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'endScore') drawEndScore(ctx, game);
  else if (game.state === 'matchEnd') drawMatchEnd(ctx, game);
}
