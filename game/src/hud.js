// Everything drawn on top of the ice: the scoreboard bar, the delivery panel (weight meter,
// curl choice, sweep stamina, stones left), messages, and the title, end and final cards.
import { FONT, FONT_SERIF, GEO, PALETTE, PHYS, RULES, TEAMS, VIEW } from './config.js';
import { roundRect } from './render.js';

const BAR = { x: 16, y: 8, w: VIEW.width - 32, h: 78 };

export function drawScoreboard(ctx, match) {
  ctx.save();
  // the bar itself
  const grad = ctx.createLinearGradient(0, BAR.y, 0, BAR.y + BAR.h);
  grad.addColorStop(0, 'rgba(12, 32, 56, 0.96)');
  grad.addColorStop(1, 'rgba(6, 18, 34, 0.96)');
  ctx.fillStyle = grad;
  roundRect(ctx, BAR.x, BAR.y, BAR.w, BAR.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const totals = match.totals();
  drawTeamPlate(ctx, TEAMS[0], totals[0], 26, match.hammer === 0, match.stonesLeft(0), match.currentTeam === 0 && match.phase !== 'endSummary' && match.phase !== 'gameOver');
  drawTeamPlate(ctx, TEAMS[1], totals[1], VIEW.width - 26 - 290, match.hammer === 1, match.stonesLeft(1), match.currentTeam === 1 && match.phase !== 'endSummary' && match.phase !== 'gameOver');

  // centre: end, hammer, per-end score table
  const cx = VIEW.width / 2;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(match.endLabel().toUpperCase(), cx - 280, 40);

  // hammer chip
  const hammerTeam = TEAMS[match.hammer];
  ctx.font = `700 13px ${FONT}`;
  const chipText = `HAMMER · ${hammerTeam.name.toUpperCase()}`;
  const chipW = ctx.measureText(chipText).width + 44;
  ctx.fillStyle = hammerTeam.color;
  roundRect(ctx, cx - 280, 50, chipW, 24, 12);
  ctx.fill();
  ctx.fillStyle = hammerTeam.ink;
  ctx.fillText(chipText, cx - 280 + 12, 67);
  drawHammer(ctx, cx - 280 + chipW - 18, 62, 9, hammerTeam.ink);

  // the end-by-end table
  drawEndTable(ctx, match, cx + 78, 12);
  ctx.restore();
}

function drawTeamPlate(ctx, team, score, x, hasHammer, stonesLeft, active) {
  const w = 290;
  const h = 62;
  const y = 16;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, team.color);
  grad.addColorStop(1, team.dark);
  ctx.save();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = active ? 3 : 1.5;
  ctx.stroke();

  // club name
  ctx.fillStyle = team.ink;
  ctx.textAlign = 'left';
  ctx.font = `800 25px ${FONT}`;
  ctx.fillText(team.name.toUpperCase(), x + 16, y + 29);
  ctx.font = `600 11px ${FONT}`;
  ctx.globalAlpha = 0.85;
  ctx.fillText('CURLING CLUB', x + 16, y + 47);
  ctx.globalAlpha = 1;

  // the big score
  ctx.textAlign = 'right';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText(String(score), x + w - 14, y + 49);

  // stones left this end: five little stones
  for (let i = 0; i < RULES.stonesPerEnd; i += 1) {
    const px = x + 184 + i * 15;
    const py = y + 24;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < stonesLeft ? team.handle : 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.font = `600 9px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = team.ink;
  ctx.globalAlpha = 0.85;
  ctx.fillText('STONES LEFT', x + 184, y + 42);
  ctx.globalAlpha = 1;

  // hammer mark beside the plate
  if (hasHammer) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + w - 4, y + 2, 10, 0, Math.PI * 2);
    ctx.fill();
    drawHammer(ctx, x + w - 4, y + 2, 7, '#2a1a04');
  }
  ctx.restore();
}

function drawHammer(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.fillRect(-s * 0.9, -s * 0.45, s * 1.8, s * 0.55);
  ctx.fillRect(-s * 0.12, -s * 0.1, s * 0.24, s * 1.1);
  ctx.restore();
}

function drawEndTable(ctx, match, x, y) {
  const ends = Math.max(RULES.ends, match.endIndex + 1);
  const colW = 30;
  const rowH = 21;
  ctx.save();
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('END', x - 16, y + 14);
  for (let e = 0; e < ends; e += 1) ctx.fillText(String(e + 1), x + 12 + e * colW, y + 14);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('T', x + 12 + ends * colW + 8, y + 14);

  for (let t = 0; t < 2; t += 1) {
    const ry = y + 24 + t * rowH;
    ctx.fillStyle = TEAMS[t].color;
    roundRect(ctx, x - 40, ry, 30, rowH - 4, 4);
    ctx.fill();
    ctx.fillStyle = TEAMS[t].ink;
    ctx.font = `800 10px ${FONT}`;
    ctx.fillText(TEAMS[t].short, x - 25, ry + 12);
    ctx.font = `700 15px ${FONT}`;
    for (let e = 0; e < ends; e += 1) {
      const v = match.scores[t][e];
      ctx.fillStyle = v === undefined ? 'rgba(160,190,220,0.35)' : PALETTE.text;
      ctx.fillText(v === undefined ? '·' : String(v), x + 12 + e * colW, ry + 13);
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText(String(match.totals()[t]), x + 12 + ends * colW + 8, ry + 14);
  }
  ctx.restore();
}

/** Bottom-left: the weight meter, the curl choice, the sweep stamina, stones in hand. */
export function drawControlPanel(ctx, match, time) {
  const x = 22;
  const y = 544;
  const w = 400;
  const h = 162;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, 'rgba(8, 24, 44, 0.93)');
  grad.addColorStop(1, 'rgba(4, 14, 28, 0.93)');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const team = TEAMS[match.currentTeam];
  ctx.textAlign = 'left';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillStyle = team.color;
  ctx.fillText(match.currentTeam === 0 ? 'YOUR DELIVERY' : 'BOREALIS DELIVERY', x + 16, y + 24);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'right';
  ctx.fillText(`Aurora ${match.stonesLeft(0)} left · Borealis ${match.stonesLeft(1)} left`, x + w - 16, y + 23);

  // ---- weight meter
  const mx = x + 16;
  const my = y + 56;
  const mw = w - 32;
  const mh = 18;
  ctx.textAlign = 'left';
  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WEIGHT', mx, my - 6);
  ctx.textAlign = 'right';
  ctx.font = `800 14px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(match.power * 100)}%`, mx + mw, my - 5);  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, mx, my, mw, mh, 9);
  ctx.fill();
  // filled part first, so the weight bands and their labels stay readable over it
  const p = match.power;
  const fill = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  fill.addColorStop(0, '#7be08a');
  fill.addColorStop(0.5, '#ffd166');
  fill.addColorStop(1, '#ff7a59');
  ctx.fillStyle = fill;
  ctx.globalAlpha = 0.8;
  roundRect(ctx, mx, my, Math.max(4, mw * p), mh, 9);
  ctx.fill();
  ctx.globalAlpha = 1;
  // weight bands: the draw window and the takeout window
  const bands = [
    { from: 0.375, to: 0.45, stroke: 'rgba(123, 224, 138, 0.95)', label: 'DRAW' },
    { from: 0.54, to: 1.0, stroke: 'rgba(255, 180, 84, 0.8)', label: 'TAKEOUT' },
  ];
  for (const b of bands) {
    ctx.strokeStyle = b.stroke;
    ctx.lineWidth = 1.5;
    roundRect(ctx, mx + mw * b.from + 1, my + 1.5, mw * (b.to - b.from) - 2, mh - 3, 6);
    ctx.stroke();
  }
  ctx.font = `800 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8ef0a0';
  ctx.fillText('DRAW', mx + mw * 0.4125, my - 6);
  ctx.fillStyle = '#ffc978';
  ctx.fillText('TAKEOUT', mx + mw * 0.77, my - 6);
  ctx.textAlign = 'left';
  // pointer
  const px = mx + mw * p;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(px, my + mh + 2);
  ctx.lineTo(px - 6, my + mh + 11);
  ctx.lineTo(px + 6, my + mh + 11);
  ctx.closePath();
  ctx.fill();

  // ---- curl choice
  const cy2 = y + 104;
  ctx.textAlign = 'left';
  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('CURL', x + 16, cy2 + 4);
  drawCurlChip(ctx, x + 56, cy2 - 12, 150, 24, '◀ LEFT  (A)', match.spin < 0);
  drawCurlChip(ctx, x + 214, cy2 - 12, 150, 24, 'RIGHT (D) ▶', match.spin > 0);

  // ---- sweep stamina bar
  const sx = x + 16;
  const sy = y + 124;
  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SWEEP', sx, sy + 11);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, sx + 52, sy + 1, w - 68, 12, 6);
  ctx.fill();
  const sw = ctx.createLinearGradient(sx + 52, 0, sx + w - 16, 0);
  sw.addColorStop(0, '#7bd3ff');
  sw.addColorStop(1, '#b8ecff');
  ctx.fillStyle = sw;
  roundRect(ctx, sx + 52, sy + 1, Math.max(2, (w - 68) * match.stamina), 12, 6);
  ctx.fill();

  // action hint
  ctx.textAlign = 'center';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = match.phase === 'slide' ? '#b8ecff' : '#ffe2bd';
  const hint = match.phase === 'slide'
    ? 'Hold SPACE or CLICK to sweep the stone'
    : match.currentTeam === 0
      ? 'Hold SPACE to fill weight · release to throw'
      : 'Borealis is lining up the shot…';
  ctx.fillText(hint, x + w / 2, y + h - 8);
  ctx.restore();
}

function drawCurlChip(ctx, x, y, w, h, label, active) {
  ctx.save();
  ctx.fillStyle = active ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.1)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = active ? '#0b1a2d' : 'rgba(220,235,250,0.75)';
  ctx.font = `800 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 16);
  ctx.restore();
}

/** Small "how to play" plaque at the bottom right. */
export function drawHelpPlate(ctx) {
  const x = 884;
  const y = 644;
  const w = 376;
  const h = 62;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 18, 34, 0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CONTROLS', x + 16, y + 18);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('Mouse — aim  ·  A / D — curl left or right  ·  ENTER — next end', x + 16, y + 35);
  ctx.fillText('Hold SPACE or click — fill weight, release to throw; hold to sweep', x + 16, y + 51);
  ctx.restore();
}

export function drawToast(ctx, match) {
  if (!match.toast) return;
  ctx.save();
  ctx.font = `700 18px ${FONT}`;
  const w = ctx.measureText(match.toast).width + 44;
  const x = VIEW.width / 2 - w / 2;
  const y = 520;
  ctx.fillStyle = 'rgba(10, 26, 46, 0.92)';
  roundRect(ctx, x, y, w, 38, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 190, 120, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffe2bd';
  ctx.textAlign = 'center';
  ctx.fillText(match.toast, VIEW.width / 2, y + 25);
  ctx.restore();
}

/** A card over a dimmed rink, used by the title, the end summary and the final score. */
function drawCard(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 24, 0.62)';
  ctx.fillRect(0, 86, VIEW.width, VIEW.height - 86);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, 'rgba(14, 40, 70, 0.98)');
  grad.addColorStop(1, 'rgba(6, 20, 38, 0.98)');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 215, 250, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, time) {
  const w = 760;
  const h = 520;
  const x = (VIEW.width - w) / 2;
  const y = 116;
  drawCard(ctx, x, y, w, h);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('THE FROSTLINE CUP  ·  SHEET B', VIEW.width / 2, y + 40);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = `800 78px ${FONT_SERIF}`;
  ctx.fillText('FROSTLINE', VIEW.width / 2, y + 118);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('A CURLING MATCH FROM ABOVE', VIEW.width / 2, y + 152);
  // the two clubs
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = TEAMS[0].color;
  ctx.fillText('AURORA', VIEW.width / 2 - 130, y + 196);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('vs', VIEW.width / 2, y + 196);
  ctx.fillStyle = TEAMS[1].color;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('BOREALIS', VIEW.width / 2 + 130, y + 196);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(`${RULES.ends} ends · ${RULES.stonesPerEnd} stones each · hammer throws last · closest to the button scores`, VIEW.width / 2, y + 226);

  // controls list
  const rows = [
    ['MOUSE', 'move across the sheet to aim your stone'],
    ['A  /  D', 'curl it left (out-turn) or right (in-turn)'],
    ['SPACE', 'hold to fill the weight meter, release to deliver'],
    ['SPACE', 'while the stone runs, hold to sweep — it carries further and straighter'],
    ['ENTER', 'continue after an end, or start a new match'],
  ];
  ctx.textAlign = 'left';
  let ry = y + 268;
  for (const [key, text] of rows) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, x + 70, ry - 17, 92, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe2a3';
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(key, x + 116, ry + 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#dcebfa';
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(text, x + 178, ry + 1);
    ry += 40;
  }
  // prompt
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(255, 226, 163, ${pulse})`;
  ctx.font = `800 22px ${FONT}`;
  ctx.fillText('PRESS  ENTER  TO THROW THE FIRST STONE', VIEW.width / 2, y + h - 32);
  ctx.restore();
}

export function drawEndSummary(ctx, match) {
  const w = 660;
  const h = 420;
  const x = (VIEW.width - w) / 2;
  const y = 150;
  drawCard(ctx, x, y, w, h);
  const score = match.lastScore;
  const totals = match.totals();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText(`${match.endLabel().toUpperCase()} — COMPLETE`, VIEW.width / 2, y + 42);
  ctx.font = `800 44px ${FONT_SERIF}`;
  if (score && score.team !== null && score.points > 0) {
    ctx.fillStyle = TEAMS[score.team].color;
    ctx.fillText(`${TEAMS[score.team].name.toUpperCase()} SCORES ${score.points}`, VIEW.width / 2, y + 104);
  } else {
    ctx.fillStyle = '#dcebfa';
    ctx.fillText('BLANK END', VIEW.width / 2, y + 104);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(`${TEAMS[score.team].club}  ·  ${TEAMS[1 - score.team].club}`, VIEW.width / 2, y + 136);

  // big totals
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = TEAMS[0].color;
  ctx.fillText(TEAMS[0].name.toUpperCase(), VIEW.width / 2 - 130, y + 196);
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillText(TEAMS[1].name.toUpperCase(), VIEW.width / 2 + 130, y + 196);
  ctx.font = `800 62px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(totals[0]), VIEW.width / 2 - 130, y + 262);
  ctx.fillText(String(totals[1]), VIEW.width / 2 + 130, y + 262);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('—', VIEW.width / 2, y + 248);

  // who has the hammer next
  const ht = TEAMS[match.hammer];
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('HAMMER NEXT', VIEW.width / 2, y + 316);
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = ht.color;
  ctx.fillText(ht.name.toUpperCase(), VIEW.width / 2, y + 346);

  const pulse = 0.7 + Math.sin(Date.now() / 220) * 0.3;
  ctx.fillStyle = `rgba(255, 226, 163, ${pulse})`;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('PRESS  ENTER  TO CONTINUE', VIEW.width / 2, y + h - 30);
  ctx.restore();
}

export function drawGameOver(ctx, match) {
  const w = 700;
  const h = 440;
  const x = (VIEW.width - w) / 2;
  const y = 140;
  drawCard(ctx, x, y, w, h);
  const totals = match.totals();
  const winner = totals[0] === totals[1] ? null : totals[0] > totals[1] ? 0 : 1;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('THE FROSTLINE CUP — FINAL', VIEW.width / 2, y + 44);
  ctx.font = `800 54px ${FONT_SERIF}`;
  if (winner === null) {
    ctx.fillStyle = '#dcebfa';
    ctx.fillText('ALL SQUARE', VIEW.width / 2, y + 116);
  } else {
    ctx.fillStyle = TEAMS[winner].color;
    ctx.fillText(`${TEAMS[winner].name.toUpperCase()} WINS`, VIEW.width / 2, y + 116);
  }
  ctx.font = `800 64px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${totals[0]}  –  ${totals[1]}`, VIEW.width / 2, y + 206);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = TEAMS[0].color;
  ctx.fillText(TEAMS[0].name.toUpperCase(), VIEW.width / 2 - 150, y + 238);
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillText(TEAMS[1].name.toUpperCase(), VIEW.width / 2 + 150, y + 238);

  // end by end
  const ends = match.scores[0].length;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  let line = 'By end:  ';
  for (let e = 0; e < ends; e += 1) line += `E${e + 1} ${match.scores[0][e]}–${match.scores[1][e]}   `;
  ctx.fillText(line, VIEW.width / 2, y + 290);

  ctx.fillStyle = 'rgba(255, 226, 163, 0.95)';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('PRESS  ENTER  TO PLAY AGAIN', VIEW.width / 2, y + h - 34);
  ctx.restore();
}

export { PHYS, GEO };
