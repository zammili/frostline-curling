// Frostline — boot, the fixed-step game loop, and the wiring between input, match, sound and HUD.
import { PHYS } from './config.js';
import { Match } from './match.js';
import { RinkRenderer } from './render.js';
import { InputController } from './input.js';
import { RinkSound } from './sound.js';
import { stageShot } from './shots.js';
import {
  drawScoreboard, drawControlPanel, drawHelpPlate, drawToast,
  drawTitle, drawEndSummary, drawGameOver,
} from './hud.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const renderer = new RinkRenderer(canvas);
const sound = new RinkSound();
const match = new Match(20261228);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const frozenShot = Boolean(shotName);

const app = {
  screen: 'title',
  frozen: frozenShot,
  sweepSound: false,
  time: 0,
  last: 0,
  frames: 0,
};

// ---- what the match reports: sounds and the status line for screen readers
match.onEvent = (type, data) => {
  if (type === 'release') sound.release(data.power);
  else if (type === 'clack') {
    sound.clack(data.power);
    match.impact = { x: data.x, y: data.y, at: app.time };
  } else if (type === 'board') sound.board();
  else if (type === 'out') sound.out();
  else if (type === 'end') { sound.end(Boolean(data.score && data.score.points > 0)); announceEnd(); }
  else if (type === 'final') sound.final();
};

function announceEnd() {
  if (!statusLine) return;
  const s = match.lastScore;
  const totals = match.totals();
  if (s && s.points > 0) statusLine.textContent = `${['Aurora', 'Borealis'][s.team]} scores ${s.points}. Aurora ${totals[0]}, Borealis ${totals[1]}.`;
  else statusLine.textContent = `Blank end. Aurora ${totals[0]}, Borealis ${totals[1]}.`;
}

// ---- input intents
const input = new InputController(canvas, renderer, {
  aim(x, y) {
    if (app.screen === 'play' && match.phase === 'aim') match.aimAt(x, y);
  },
  curl(dir) {
    if (app.screen === 'play' && match.phase === 'aim' && !app.frozen) match.setSpin(dir);
  },
  holdStart() {
    sound.unlock();
    if (app.frozen) return;
    if (app.screen === 'title') { startMatch(); return; }
    if (match.phase === 'endSummary') { match.continueMatch(); return; }
    if (match.phase === 'gameOver') { startMatch(); return; }
    if (match.phase === 'aim' && match.currentTeam === 0) match.setCharging(true);
  },
  holdEnd() {
    if (app.frozen) return;
    if (app.screen === 'play' && match.phase === 'aim' && match.currentTeam === 0 && match.charging) match.setCharging(false);
  },
  confirm() {
    sound.unlock();
    if (app.frozen) return;
    if (app.screen === 'title') startMatch();
    else if (match.phase === 'endSummary') match.continueMatch();
    else if (match.phase === 'gameOver') startMatch();
  },
  restart() {
    if (app.frozen) return;
    startMatch();
  },
});

function startMatch() {
  app.screen = 'play';
  match.reset();
  match.startGame();
}

// ---- boot
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

if (frozenShot) {
  app.screen = 'play';
  stageShot(shotName, match, 1);
}

function draw() {
  renderer.drawRink(match, app.time);
  const ctx = renderer.ctx;
  if (app.screen === 'title') {
    drawScoreboard(ctx, match);
    drawTitle(ctx, app.time);
    return;
  }
  drawScoreboard(ctx, match);
  if (match.phase === 'endSummary') {
    drawEndSummary(ctx, match);
  } else if (match.phase === 'gameOver') {
    drawGameOver(ctx, match);
  } else {
    drawControlPanel(ctx, match, app.time);
    drawHelpPlate(ctx);
    drawToast(ctx, match);
  }
}

function frame(now) {
  if (!app.last) app.last = now;
  const dt = Math.min(0.05, (now - app.last) / 1000);
  app.last = now;
  app.time += dt;
  if (!app.frozen) {
    if (app.screen === 'play') {
      match.update(dt, { sweeping: input.held });
      if (match.sweeping && !app.sweepSound) { sound.startSweep(); app.sweepSound = true; }
      if (!match.sweeping && app.sweepSound) { sound.stopSweep(); app.sweepSound = false; }
    }
  }
  draw();
  app.frames += 1;
  if (frozenShot && app.frames >= 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// handy for debugging in the console: window.__frostline.match holds the live match
window.__frostline = { match, app };
