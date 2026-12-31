// The match: ends, the hammer, whose stone is in hand, the delivery meter and the sweep.
// It owns the game state; rendering and input only read it here.
import { GEO, PHYS, RULES, TEAMS } from './config.js';
import { makeStone, stepStones, simulateDelivery, cloneStones } from './physics.js';
import { countScore, nextHammer, throwOrder } from './scoring.js';
import { chooseAiShot, shouldAiSweep } from './ai.js';
import { makeRng } from './random.js';

export const SWEEP_DRAIN = 0.42;
export const SWEEP_RECOVER = 0.3;

export class Match {
  constructor(seed = 20261228) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.phase = 'aim'; // aim | slide | endSummary | gameOver
    this.started = false;
    this.endIndex = 0;
    this.hammer = 0;
    this.scores = [[], []]; // per end, points per team
    this.stones = [];
    this.nextStoneId = 1;
    this.order = [];
    this.throwIndex = 0;
    this.currentTeam = 0;
    this.power = 0;
    this.angle = 0;
    this.spin = 1;
    this.charging = false;
    this.aiPlan = null;
    this.aiThink = 0;
    this.aiSweepTimer = 0;
    this.aiSweeping = false;
    this.delivered = null;
    this.sweeping = false;
    this.stamina = 1;
    this.trail = [];
    this.arc = [];
    this.predicted = [];
    this.forecast = [];
    this.forecastTimer = 0;
    this.lastScore = null;
    this.toast = null;
    this.toastTime = 0;
    this.rng = makeRng(this.seed);
    this.accumulator = 0;
  }

  totals() {
    const t = [0, 0];
    for (const e of this.scores[0]) t[0] += e;
    for (const e of this.scores[1]) t[1] += e;
    return t;
  }

  endLabel() {
    const base = RULES.ends;
    if (this.endIndex < base) return `End ${this.endIndex + 1} of ${base}`;
    return `Extra end ${this.endIndex - base + 1}`;
  }

  stonesLeft(team) {
    let thrown = 0;
    for (let i = 0; i < this.throwIndex; i += 1) if (this.order[i] === team) thrown += 1;
    return RULES.stonesPerEnd - thrown;
  }

  startGame() {
    this.started = true;
    this.endIndex = 0;
    this.hammer = 0;
    this.scores = [[], []];
    this.stones = [];
    this.beginEnd();
  }

  beginEnd() {
    this.order = throwOrder(this.hammer, RULES.stonesPerEnd);
    this.throwIndex = 0;
    this.stones = [];
    this.trail = [];
    this.arc = [];
    this.beginThrow();
  }

  beginThrow() {
    this.currentTeam = this.order[this.throwIndex];
    this.phase = 'aim';
    this.power = 0;
    this.charging = false;
    this.spin = 1;
    this.angle = 0;
    this.predicted = [];
    this.trail = [];
    this.arc = [];
    this.forecast = [];
    this.aiPlan = null;
    this.aiThinking = false;
    this.delivered = null;
    if (this.currentTeam === 1) {
      this.aiPlan = chooseAiShot(this.stones, 1, this.seed + this.endIndex * 97 + this.throwIndex);
      this.angle = this.aiPlan.angle;
      this.power = this.aiPlan.power;
      this.spin = this.aiPlan.spin;
      this.aiThinking = true;
      this.aiThink = 0.85;
      this.updatePrediction();
    }
  }

  /** Aim from a pointer position on the sheet (logical pixels). */
  aimAt(px, py) {
    if (this.phase !== 'aim' || this.currentTeam !== 0) return;
    const dx = Math.max(px - GEO.delivery.x, 140);
    const raw = Math.atan2(py - GEO.centerY, dx);
    this.angle = Math.max(-GEO.aimLimit, Math.min(GEO.aimLimit, raw));
    this.updatePrediction();
  }

  setSpin(spin) {
    if (this.phase !== 'aim' || this.currentTeam !== 0) return;
    if (this.spin === spin) return;
    this.spin = spin;
    this.updatePrediction();
  }

  setCharging(on) {
    if (this.phase !== 'aim' || this.currentTeam !== 0) return;
    this.charging = on;
    if (!on && this.power > 0.02) this.deliver();
  }

  /** The path the stone would take from here with no sweeping. */
  updatePrediction() {
    if (this.phase !== 'aim') { this.predicted = []; return; }
    const shot = { team: this.currentTeam, angle: this.angle, power: Math.max(this.power, 0.05), spin: this.spin, sweep: false };
    this.predicted = tracePath(this.stones, shot);
  }

  deliver() {
    const speed = PHYS.minSpeed + this.power * (PHYS.maxSpeed - PHYS.minSpeed);
    const stone = makeStone(this.currentTeam, GEO.releaseX, GEO.centerY);
    stone.id = this.nextStoneId;
    this.nextStoneId += 1;
    stone.spin = this.spin;
    stone.state = 'moving';
    stone.vx = Math.cos(this.angle) * speed;
    stone.vy = Math.sin(this.angle) * speed;
    this.stones.push(stone);
    this.delivered = stone;
    this.phase = 'slide';
    this.charging = false;
    this.stamina = 1;
    this.sweeping = false;
    this.trail = [];
    this.arc = [];
    this.forecast = [];
    this.forecastTimer = 0;
    this.predicted = [];
    this.event('release', { power: this.power });
  }

  /** Advance the match by dt seconds. `input` is the live control state. */
  update(dt, input) {
    if (this.toast) {
      this.toastTime -= dt;
      if (this.toastTime <= 0) this.toast = null;
    }
    if (this.phase === 'aim') {
      if (this.currentTeam === 0) {
        if (this.charging) {
          this.power = Math.min(1, this.power + dt / PHYS.chargeSeconds);
          this.updatePrediction();
        }
      } else if (this.aiThinking) {
        this.aiThink -= dt;
        if (this.aiThink <= 0) {
          this.aiThinking = false;
          this.deliver();
        }
      }
      return;
    }
    if (this.phase !== 'slide') return;
    this.accumulator += Math.min(dt, 0.05);
    while (this.accumulator >= PHYS.dt) {
      this.accumulator -= PHYS.dt;
      this.stepSlide(PHYS.dt, input);
      if (this.phase !== 'slide') break;
    }
  }

  stepSlide(dt, input) {
    if (this.phase !== 'slide') return;
    const stone = this.delivered;
    const deliveredMoving = Boolean(stone) && stone.state === 'moving';
    // sweeping: the delivering side's front end, only while its own stone is running
    let want = false;
    if (deliveredMoving) {
      if (this.currentTeam === 0) {
        want = Boolean(input && input.sweeping);
      } else {
        this.aiSweepTimer -= dt;
        if (this.aiSweepTimer <= 0) {
          this.aiSweepTimer = 0.12;
          this.aiSweeping = shouldAiSweep(this.stones, stone, 1);
        }
        want = this.aiSweeping;
      }
    }
    this.sweeping = want && this.stamina > 0.01;
    if (this.sweeping) this.stamina = Math.max(0, this.stamina - SWEEP_DRAIN * dt);
    else this.stamina = Math.min(1, this.stamina + SWEEP_RECOVER * dt);

    const events = stepStones(this.stones, dt, stone, this.sweeping);
    for (const ev of events) {
      if (ev.type === 'clack') this.event('clack', ev);
      else if (ev.type === 'board') this.event('board', ev);
      else if (ev.type === 'out') this.event('out', ev);
    }
    if (deliveredMoving) {
      this.arc.push({ x: stone.x, y: stone.y });
      if (this.arc.length > 220) this.arc.shift();
      if (this.sweeping) this.trail.push({ x: stone.x, y: stone.y, team: stone.team });
      // refresh the no-more-sweeping forecast ten times a second
      this.forecastTimer -= dt;
      if (this.forecastTimer <= 0) {
        this.forecastTimer = 0.12;
        this.forecast = traceRemaining(this.stones, stone);
      }
    }
    const anyMoving = this.stones.some((s) => s.state === 'moving');
    if (!anyMoving) this.finishShot();
  }

  finishShot() {
    const stone = this.delivered;
    if (stone && stone.state !== 'out' && stone.x < GEO.hogLine) {
      stone.state = 'out';
      stone.outReason = 'hog';
      this.event('out', { stone, reason: 'hog' });
      this.toast = 'Hogged — the stone did not cross the hog line';
      this.toastTime = 2.4;
    } else if (stone && stone.state === 'out') {
      this.toast = stone.outReason === 'back' ? 'Too heavy — through the back of the house' : 'Out of play';
      this.toastTime = 2.2;
    }
    this.sweeping = false;
    this.throwIndex += 1;
    this.trail = [];
    this.arc = [];
    this.forecast = [];
    if (this.throwIndex >= this.order.length) this.finishEnd();
    else this.beginThrow();
  }

  finishEnd() {
    const score = countScore(this.stones);
    this.lastScore = score;
    const pts = [0, 0];
    if (score.team !== null) pts[score.team] = score.points;
    this.scores[0][this.endIndex] = pts[0];
    this.scores[1][this.endIndex] = pts[1];
    this.hammer = nextHammer(this.hammer, score);
    this.phase = 'endSummary';
    this.event('end', { score });
  }

  /** Called from the end-summary screen to move on. */
  continueMatch() {
    if (this.phase !== 'endSummary') return;
    const totals = this.totals();
    const base = RULES.ends;
    if (this.endIndex + 1 >= base && totals[0] !== totals[1]) {
      this.phase = 'gameOver';
      this.event('final', { totals });
      return;
    }
    this.endIndex += 1;
    this.beginEnd();
  }

  event(type, data) {
    if (typeof this.onEvent === 'function') this.onEvent(type, data);
  }
}

/** Sample the no-sweep path of a shot on a copy of the sheet. */
export function tracePath(stones, shot) {
  const copy = cloneStones(stones);
  const stone = makeStone(shot.team, GEO.releaseX, GEO.centerY);
  stone.spin = shot.spin;
  stone.state = 'moving';
  const speed = PHYS.minSpeed + shot.power * (PHYS.maxSpeed - PHYS.minSpeed);
  stone.vx = Math.cos(shot.angle) * speed;
  stone.vy = Math.sin(shot.angle) * speed;
  copy.push(stone);
  const pts = [];
  for (let n = 0; n < 1400; n += 1) {
    stepStones(copy, PHYS.dt, stone, false);
    if (stone.state === 'out') break;
    if (n % 5 === 0) pts.push({ x: stone.x, y: stone.y });
    if (stone.state !== 'moving') break;
  }
  pts.push({ x: stone.x, y: stone.y });
  return pts;
}

/** Sample the rest of a sliding stone's path, with no further sweeping. */
function traceRemaining(stones, delivered) {
  const copy = cloneStones(stones);
  let mine = copy.find((s) => s.id === delivered.id);
  if (!mine) return [];
  const pts = [];
  for (let n = 0; n < 1400; n += 1) {
    stepStones(copy, PHYS.dt, null, false);
    mine = copy.find((s) => s.id === delivered.id);
    if (!mine || mine.state === 'out') break;
    if (n % 5 === 0) pts.push({ x: mine.x, y: mine.y });
    if (mine.state !== 'moving') break;
  }
  if (mine) pts.push({ x: mine.x, y: mine.y });
  return pts;
}

export { simulateDelivery, TEAMS };
