// Stone physics on a top-down sheet: ice drag, a curl that grows as the stone slows,
// sweeping (less drag, straighter line), equal-mass collisions and the sheet's boundaries.
import { GEO, PHYS } from './config.js';

export const laneTop = GEO.centerY - GEO.laneHalf + GEO.stoneR;
export const laneBottom = GEO.centerY + GEO.laneHalf - GEO.stoneR;

/** A stone at rest at (x, y). */
export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 1, state: 'rest', id: 0 };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

/** The lateral acceleration of a curling stone: toward its right for spin +1, left for -1. */
export function curlAcceleration(speed, spin, sweeping) {
  const a = (PHYS.curl * spin * (PHYS.curlSlow / (PHYS.curlSlow + speed)));
  return sweeping ? a * PHYS.sweepCurl : a;
}

/** Integrate every moving stone by dt and resolve contacts. Returns sound/event records. */
export function stepStones(stones, dt, delivered, sweeping) {
  const events = [];
  for (const s of stones) {
    if (s.state === 'out') continue;
    let sp = Math.hypot(s.vx, s.vy);
    if (sp <= 0) continue;
    const sweep = Boolean(sweeping) && s === delivered;
    const ux = s.vx / sp;
    const uy = s.vy / sp;
    // drag along the direction of travel, curl across it (right-hand normal is (-uy, ux))
    const ax = -ux * PHYS.drag * (sweep ? PHYS.sweepDrag : 1) - uy * curlAcceleration(sp, s.spin, sweep);
    const ay = -uy * PHYS.drag * (sweep ? PHYS.sweepDrag : 1) + ux * curlAcceleration(sp, s.spin, sweep);
    let vx = s.vx + ax * dt;
    let vy = s.vy + ay * dt;
    sp = Math.hypot(vx, vy);
    if (sp < PHYS.stopSpeed) {
      vx = 0;
      vy = 0;
    }
    s.vx = vx;
    s.vy = vy;
    s.x += vx * dt;
    s.y += vy * dt;
    if (sp > 0) s.state = 'moving';
    // side boards: the stone stays on the sheet and loses most of its sideways speed
    if (s.y < laneTop) { s.y = laneTop; s.vy = Math.abs(s.vy) * PHYS.boardBounce; events.push({ type: 'board', x: s.x, y: s.y }); }
    if (s.y > laneBottom) { s.y = laneBottom; s.vy = -Math.abs(s.vy) * PHYS.boardBounce; events.push({ type: 'board', x: s.x, y: s.y }); }
    // back line: past it the stone leaves play
    if (s.x > GEO.backLine + GEO.stoneR * 0.2) {
      s.state = 'out';
      s.outReason = 'back';
      s.vx = 0; s.vy = 0;
      events.push({ type: 'out', stone: s, reason: 'back' });
    }
  }
  resolveContacts(stones, events);
  for (const s of stones) {
    if (s.state !== 'moving') continue;
    if (Math.hypot(s.vx, s.vy) === 0) {
      s.state = 'rest';
      events.push({ type: 'stopped', stone: s });
    }
  }
  return events;
}

function resolveContacts(stones, events) {
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (a.state === 'out') continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (b.state === 'out') continue;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let dist = Math.hypot(dx, dy);
      const minDist = GEO.stoneR * 2;
      if (dist >= minDist) continue;
      if (dist < 0.0001) { dx = 1; dy = 0; dist = 1; }
      const nx = dx / dist;
      const ny = dy / dist;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel > 0) {
        const jimp = (-(1 + PHYS.restit) * rel) / 2;
        a.vx += jimp * nx; a.vy += jimp * ny;
        b.vx -= jimp * nx; b.vy -= jimp * ny;
        // a touch of tangential drag so glancing hits feel like granite, not billiards
        const tx = -ny; const ty = nx;
        const tan = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty;
        const tj = -tan * PHYS.tapDamp;
        a.vx += tj * tx; a.vy += tj * ty;
        b.vx -= tj * tx; b.vy -= tj * ty;
        if (Math.hypot(b.vx, b.vy) > PHYS.stopSpeed) b.state = 'moving';
        if (Math.hypot(a.vx, a.vy) > PHYS.stopSpeed) a.state = 'moving';
        events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.abs(rel) });
      }
      const overlap = minDist - dist;
      a.x -= nx * overlap * 0.5; a.y -= ny * overlap * 0.5;
      b.x += nx * overlap * 0.5; b.y += ny * overlap * 0.5;
    }
  }
}

/** True when a resting stone sits in the house (within the 12-foot ring, touching it). */
export function distanceToTee(x, y) {
  return Math.hypot(x - GEO.teeX, y - GEO.centerY);
}

/** Simulate a whole delivery from the release point, with no sweeping unless `sweepPlan` says so. */
export function simulateDelivery(existing, shot) {
  const stones = cloneStones(existing);
  const delivered = makeStone(shot.team, GEO.releaseX, GEO.centerY);
  delivered.spin = shot.spin;
  delivered.state = 'moving';
  const speed = PHYS.minSpeed + shot.power * (PHYS.maxSpeed - PHYS.minSpeed);
  delivered.vx = Math.cos(shot.angle) * speed;
  delivered.vy = Math.sin(shot.angle) * speed;
  stones.push(delivered);
  const dt = PHYS.dt;
  for (let n = 0; n < 1400; n += 1) {
    const sweeping = typeof shot.sweep === 'function' ? shot.sweep(delivered, n * dt) : Boolean(shot.sweep);
    stepStones(stones, dt, delivered, sweeping);
    if (delivered.state !== 'moving') break;
  }
  if (delivered.state !== 'out' && delivered.x < GEO.hogLine) {
    delivered.state = 'out';
    delivered.outReason = 'hog';
  }
  return { stones, delivered };
}
