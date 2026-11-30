// World generation: sea, islands, ports, wind, currents and buried treasure.
import { CONFIG } from './config.js';
import { makeRng, rangeRng, clamp } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const treasures = [];
  // One buried treasure near each of 5 islands, placed with the seeded RNG.
  const spots = [...CONFIG.islands].sort(() => rng() - 0.5).slice(0, 5);
  for (let i = 0; i < spots.length; i++) {
    const isle = spots[i];
    const a = rng() * Math.PI * 2;
    treasures.push({
      id: i, island: isle.name, x: isle.x + Math.cos(a) * (isle.r + 55), y: isle.y + Math.sin(a) * (isle.r + 55),
      found: false, value: 400 + Math.floor(rng() * 300),
    });
  }
  return {
    seed, rng,
    windAngle: rng() * Math.PI * 2, windStrength: 0.8 + rng() * 0.4,
    windTimer: 0, time: 0,
    treasures,
    ports: CONFIG.ports.map((p) => ({ ...p })),
    islands: CONFIG.islands.map((s) => ({ ...s })),
    // Gentle currents: a few slow drift zones.
    currents: [
      { x: 1500, y: 1400, r: 500, angle: 0.4, speed: 14 },
      { x: 2800, y: 2200, r: 550, angle: -2.2, speed: 16 },
      { x: 2200, y: 900, r: 450, angle: 1.6, speed: 12 },
    ],
  };
}

// Wind slowly veers; gusts rise and fall. Called once per frame with dt.
export function updateWind(world, dt) {
  world.time += dt;
  world.windTimer += dt;
  if (world.windTimer > CONFIG.wind.changeEvery) {
    world.windTimer = 0;
    world.windAngle += (world.rng() - 0.5) * 1.1;
    world.windStrength = clamp(world.windStrength + (world.rng() - 0.5) * 0.5, 0.5, 1.45);
  }
  // Smooth gust breathing.
  return world.windStrength * (1 + CONFIG.wind.gust * 0.4 * Math.sin(world.time * 0.35));
}

// How much wind helps a heading: 1 running with the wind, ~0.15 dead into it (tacking matters).
export function windFactor(world, heading) {
  const d = Math.abs(Math.cos(heading - world.windAngle));
  const intoWind = Math.cos(heading - world.windAngle) < -0.86;
  if (intoWind) return 0.15;
  return 0.45 + 0.55 * d;
}

export function nearestTreasure(world, x, y) {
  let best = null, bd = Infinity;
  for (const t of world.treasures) {
    if (t.found) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bd) { bd = d; best = t; }
  }
  return { treasure: best, distance: bd };
}
export function nearestPort(world, x, y) {
  let best = null, bd = Infinity;
  for (const p of world.ports) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return { port: best, distance: bd };
}
export function islandCollision(world, x, y, r) {
  for (const s of world.islands) {
    if (Math.hypot(s.x - x, s.y - y) < s.r + r) return s;
  }
  return null;
}
export function inBounds(x, y) {
  return x > 40 && x < CONFIG.worldWidth - 40 && y > 40 && y < CONFIG.worldHeight - 40;
}
export { rangeRng };
