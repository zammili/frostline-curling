// The opponent's skip: it tries a grid of draws, guards and take-outs on a copy of the sheet with
// the real physics, scores every outcome by what it leaves in the house, and plays the best one.
// While its stone runs it sweeps whenever sweeping improves the same score.
import { GEO, PHYS } from './config.js';
import { cloneStones, simulateDelivery, stepStones, makeStone } from './physics.js';
import { countScore } from './scoring.js';
import { makeRng } from './random.js';

const DRAW_POWERS = [0.36, 0.395, 0.41, 0.42, 0.43];
const HIT_POWERS = [0.52, 0.62, 0.74, 0.88];

/** How good a finished sheet is for `team`: house points, the shot stone, and guards in front. */
export function evaluatePosition(stones, team) {
  const score = countScore(stones);
  let value = 0;
  if (score.team === team && score.points > 0) {
    value += 12 * score.points;
    value += ((GEO.houseMax - score.ranked[0].dist) / GEO.houseMax) * 5;
  } else if (score.team !== null && score.team !== team) {
    value -= 12 * score.points;
    const enemy = score.ranked[0].dist;
    value -= ((GEO.houseMax - enemy) / GEO.houseMax) * 5;
  }
  for (const s of stones) {
    if (s.state === 'out') continue;
    const ahead = GEO.teeX - s.x;
    const centred = Math.abs(s.y - GEO.centerY) < 64;
    if (ahead > 70 && ahead < 210 && centred) value += s.team === team ? 1.6 : -0.9;
    if (ahead > 210 && ahead < 420 && centred && s.team === team && score.team !== team) value += 0.5;
  }
  return value;
}

/** Candidate deliveries: angles across the sheet, by weight class, curling both ways. */
function candidateShots() {
  const shots = [];
  const offsets = [-84, -62, -40, -18, 6, 30, 54, 78];
  for (const off of offsets) {
    const angle = Math.atan2(off, GEO.teeX - GEO.releaseX);
    for (const power of DRAW_POWERS) shots.push({ angle, power });
    for (const power of HIT_POWERS) shots.push({ angle, power });
  }
  return shots;
}

/**
 * Pick the opponent's shot. `rng` breaks exact ties and adds a little human noise to the aim,
 * smaller for better-placed stones.
 */
export function chooseAiShot(stones, team, seed = 7) {
  const rng = makeRng(seed);
  let best = null;
  for (const cand of candidateShots()) {
    for (const spin of [1, -1]) {
      const shot = { team, angle: cand.angle, power: cand.power, spin, sweep: false };
      const { stones: after, delivered } = simulateDelivery(stones, shot);
      let value = evaluatePosition(after, team);
      if (delivered.state === 'out') value -= 3;
      value += (rng() - 0.5) * 0.35;
      if (best === null || value > best.value) best = { value, shot, spin };
    }
  }
  // a touch of human inconsistency: up to ~4 px of aim and 0.4% of weight
  const jitterAngle = (rng() - 0.5) * 0.0035;
  const jitterPower = (rng() - 0.5) * 0.006;
  return {
    angle: best.shot.angle + jitterAngle,
    power: Math.max(0.05, Math.min(0.99, best.shot.power + jitterPower)),
    spin: best.spin,
    value: best.value,
  };
}

/** Should the opponent sweep right now? Compare the finish with and without sweeping. */
export function shouldAiSweep(stones, delivered, team) {
  if (!delivered || delivered.state !== 'moving') return false;
  const calm = finishFrom(stones, delivered, false);
  const swept = finishFrom(stones, delivered, true);
  return evaluatePosition(swept, team) > evaluatePosition(calm, team) + 0.15;
}

function finishFrom(stones, delivered, sweep) {
  const copy = cloneStones(stones);
  const mine = copy.find((s) => s.id === delivered.id) ?? delivered;
  for (let n = 0; n < 1400; n += 1) {
    stepStones(copy, PHYS.dt, sweep ? mine : null, sweep);
    if (mine.state !== 'moving') break;
  }
  return copy;
}

export { candidateShots, makeStone };
