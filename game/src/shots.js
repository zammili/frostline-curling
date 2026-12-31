// The four screenshot scenes behind ?shot=cover|aim|house|end. Each one plays the real rules
// forward from a fresh match with scripted deliveries, so the same seed always gives the same frame.
import { PHYS } from './config.js';
import { Match } from './match.js';

/** Deliver one stone with a fixed plan and run it to rest (or to `freezeAfter` seconds of slide). */
export function scriptedThrow(match, plan) {
  match.angle = plan.angle;
  match.power = plan.power;
  match.spin = plan.spin;
  match.deliver();
  const steps = Math.round((plan.freezeAfter ?? 14) / PHYS.dt);
  const sweepFrom = plan.sweepFrom !== undefined ? Math.round(plan.sweepFrom / PHYS.dt) : steps;
  for (let n = 0; n < steps; n += 1) {
    if (match.phase !== 'slide') break;
    match.stepSlide(PHYS.dt, { sweeping: n >= sweepFrom });
  }
}

/** End three, with two ends already on the board: Aurora 2, Borealis 3, Borealis holds the hammer. */
function setupEndThree(match) {
  match.reset();
  match.started = true;
  match.endIndex = 2;
  match.scores = [[1, 1], [2, 1]];
  match.hammer = 1;
  match.order = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
  match.throwIndex = 0;
  match.stones = [];
  match.beginThrow();
}

// Ten scripted stones for end three: Aurora and Borealis trade draws, ticks and a guard.
const THROWS = [
  { angle: -0.0125, power: 0.418, spin: 1 }, // 0 Aurora: draw to the button
  { angle: 0.024, power: 0.412, spin: -1 }, // 1 Borealis: draws the side
  { angle: -0.034, power: 0.423, spin: 1 }, // 2 Aurora: to the top four
  { angle: 0.036, power: 0.462, spin: -1 }, // 3 Borealis: weight, stays in the rings
  { angle: -0.05, power: 0.402, spin: 1 }, // 4 Aurora: front guard
  { angle: 0.012, power: 0.428, spin: -1 }, // 5 Borealis: draws behind the guard
  { angle: -0.022, power: 0.43, spin: 1 }, // 6 Aurora: to the four-foot
  { angle: 0.03, power: 0.411, spin: -1 }, // 7 Borealis: the swept cover shot
  { angle: -0.017, power: 0.421, spin: 1 }, // 8 Aurora: closer
  { angle: 0.008, power: 0.419, spin: -1 }, // 9 Borealis hammer: final stone
];

/** Put the match into the named screenshot scene and return the screen name to draw. */
export function stageShot(name, match, seed = 1) {
  setupEndThree(match);
  if (name === 'cover') {
    for (const plan of THROWS.slice(0, 7)) scriptedThrow(match, plan);
    scriptedThrow(match, { ...THROWS[7], freezeAfter: 2.05, sweepFrom: 0.55 });
    return 'slide';
  }
  if (name === 'aim') {
    for (const plan of THROWS.slice(0, 8)) scriptedThrow(match, plan);
    match.beginThrow(); // Aurora to throw
    match.angle = THROWS[8].angle;
    match.power = THROWS[8].power;
    match.spin = THROWS[8].spin;
    match.charging = true;
    match.updatePrediction();
    return 'aim';
  }
  if (name === 'house') {
    for (const plan of THROWS.slice(0, 9)) scriptedThrow(match, plan);
    match.beginThrow(); // Borealis hammer stone in hand
    match.aiThinking = false;
    match.angle = THROWS[9].angle;
    match.power = THROWS[9].power;
    match.spin = THROWS[9].spin;
    match.updatePrediction();
    return 'aim';
  }
  // end (default): all ten stones home, score the end
  for (const plan of THROWS) scriptedThrow(match, plan);
  return 'endSummary';
}
