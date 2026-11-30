// Cannon combat: broadsides, ball flight, splash, damage and the aiming arc.
import { CONFIG } from './config.js';
import { clamp, dist } from './random.js';

export function createCannonballs() { return []; }

// Fire toward aimAngle (world angle). More cannons + more crew = more balls per volley.
export function fireCannon(balls, ship, aimAngle, isPlayer) {
  if (ship.cannonCooldown > 0) return false;
  ship.cannonCooldown = CONFIG.cannon.cooldown;
  const count = isPlayer ? 2 + ship.upgrades.cannons : 3;
  const crewBonus = isPlayer ? Math.min(2, Math.floor(ship.crew / 8)) : 0;
  for (let i = 0; i < count + crewBonus; i++) {
    const spread = (i - (count + crewBonus - 1) / 2) * CONFIG.cannon.spread;
    const a = aimAngle + spread;
    // Balls leave from the ship's side, slightly forward.
    balls.push({
      x: ship.x + Math.cos(ship.angle) * 10 + Math.cos(a) * 30,
      y: ship.y + Math.sin(ship.angle) * 10 + Math.sin(a) * 30,
      vx: Math.cos(a) * CONFIG.cannon.ballSpeed + Math.cos(ship.angle) * ship.speed * 0.4,
      vy: Math.sin(a) * CONFIG.cannon.ballSpeed + Math.sin(ship.angle) * ship.speed * 0.4,
      life: CONFIG.cannon.range / CONFIG.cannon.ballSpeed + 0.25,
      fromPlayer: isPlayer,
      damage: isPlayer ? CONFIG.cannon.damage + ship.upgrades.cannons * 2 : CONFIG.enemy.damage,
    });
  }
  return true;
}

// Advance balls; returns {hits:[{target, damage}], splashes:[{x,y}]}.
export function updateCannonballs(balls, ships, dt) {
  const hits = [], splashes = [];
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let dead = b.life <= 0;
    if (dead) splashes.push({ x: b.x, y: b.y });
    for (const s of ships) {
      if (s.hull <= 0) continue;
      if (b.fromPlayer === (s.kind === 'player')) continue;
      if (dist(b.x, b.y, s.x, s.y) < 34) {
        s.hull -= b.damage;
        hits.push({ target: s, damage: b.damage, x: b.x, y: b.y });
        dead = true; break;
      }
    }
    if (dead) balls.splice(i, 1);
  }
  return { hits, splashes };
}

// The aiming arc: a wedge on the water from the ship toward aimAngle, range = cannon range.
export function cannonArcPoints(ship, aimAngle) {
  const r = CONFIG.cannon.range;
  const pts = [{ x: ship.x, y: ship.y }];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const a = aimAngle - 0.22 + (0.44 * i) / steps;
    pts.push({ x: ship.x + Math.cos(a) * r, y: ship.y + Math.sin(a) * r });
  }
  return pts;
}

// Enemy broadside decision: fire when the player is roughly abeam and in range.
export function enemyShouldFire(e, player) {
  if (e.cannonCooldown > 0) return null;
  const d = dist(e.x, e.y, player.x, player.y);
  if (d > CONFIG.cannon.range + 40) return null;
  const toPlayer = Math.atan2(player.y - e.y, player.x - e.x);
  const abeam = Math.abs(Math.sin(toPlayer - e.angle));
  if (abeam < 0.55 && d > 120) return null;
  return toPlayer;
}
export { clamp };
