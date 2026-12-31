// End scoring: which team holds the shot, how many stones count, and how the hammer moves.
import { GEO } from './config.js';
import { distanceToTee } from './physics.js';

/** Stones in the house (touching the 12-foot ring), sorted closest to the button first. */
export function stonesInHouse(stones) {
  return stones
    .filter((s) => s.state !== 'out' && distanceToTee(s.x, s.y) <= GEO.houseMax)
    .map((s) => ({ stone: s, dist: distanceToTee(s.x, s.y) }))
    .sort((a, b) => a.dist - b.dist);
}

/**
 * Score the house: the team with the stone closest to the button scores one point for every
 * stone of its own that lies nearer than the opponent's nearest. Empty house scores nothing.
 */
export function countScore(stones) {
  const ranked = stonesInHouse(stones);
  if (ranked.length === 0) return { team: null, points: 0, ranked };
  const team = ranked[0].stone.team;
  let points = 0;
  for (const item of ranked) {
    if (item.stone.team !== team) break;
    points += 1;
  }
  return { team, points, ranked };
}

/** Hammer passes to the other team after a scored end; a blank end keeps it where it was. */
export function nextHammer(hammer, score) {
  if (score.points === 0) return hammer;
  return 1 - hammer;
}

/** The throwing order of an end: the team without the hammer throws first, the hammer last. */
export function throwOrder(hammer, stonesPerEnd) {
  const other = 1 - hammer;
  const order = [];
  for (let i = 0; i < stonesPerEnd * 2; i += 1) order.push(i % 2 === 0 ? other : hammer);
  return order;
}
