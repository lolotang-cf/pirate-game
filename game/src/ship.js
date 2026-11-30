// Ships: player sailing physics (wind + tacking) and enemy AI captains.
import { CONFIG, SHIP_NAMES, KING_NAME } from './config.js';
import { clamp, angleDiff, dist } from './random.js';
import { windFactor, islandCollision, inBounds } from './world.js';

export function createPlayerShip() {
  return {
    kind: 'player', name: 'The Saltwind Rover', x: CONFIG.playerStart.x, y: CONFIG.playerStart.y,
    angle: CONFIG.playerStart.angle, speed: 0, hull: CONFIG.ship.hull, maxHull: CONFIG.ship.hull,
    gold: 120, crew: 12, maxCrew: 30, score: 0, treasures: 0, kills: 0,
    cargo: { rum: 4, spice: 2, silk: 0 },
    upgrades: { cannons: 1, sails: 1, hullPlating: 0 },
    cannonCooldown: 0, sailRaised: true, docked: null, wake: 0,
  };
}

export function createEnemyShip(rng, i, world) {
  const far = world.ports[0];
  let x, y, tries = 0;
  do {
    x = 400 + rng() * (CONFIG.worldWidth - 800);
    y = 400 + rng() * (CONFIG.worldHeight - 800);
    tries++;
  } while (dist(x, y, far.x, far.y) < 700 && tries < 20);
  return {
    kind: 'enemy', name: SHIP_NAMES[i % SHIP_NAMES.length], x, y,
    angle: rng() * Math.PI * 2, speed: 0, hull: CONFIG.enemy.hull, maxHull: CONFIG.enemy.hull,
    cannonCooldown: 1 + rng() * 2, state: 'patrol', targetAngle: rng() * Math.PI * 2,
    retarget: 0, reward: CONFIG.enemy.reward,
  };
}

export function createPirateKing(rng) {
  return {
    kind: 'king', name: KING_NAME, x: CONFIG.worldWidth - 700, y: CONFIG.worldHeight / 2,
    angle: Math.PI, speed: 0, hull: CONFIG.king.hull, maxHull: CONFIG.king.hull,
    cannonCooldown: 2, state: 'guard', targetAngle: Math.PI, retarget: 0,
    reward: CONFIG.king.reward,
  };
}

// Player helm: left/right turn, up/W raises sail (accelerate), down/S lowers sail.
export function updatePlayerShip(ship, input, world, dt) {
  if (input.left) ship.angle -= CONFIG.ship.turnRate * dt * (0.5 + Math.min(1, ship.speed / 80));
  if (input.right) ship.angle += CONFIG.ship.turnRate * dt * (0.5 + Math.min(1, ship.speed / 80));
  const wantSail = input.up ? 1 : input.down ? 0.25 : 0.7;
  ship.sailRaised = wantSail > 0.5;
  const wf = windFactor(world, ship.angle);
  const top = CONFIG.ship.maxSpeed * (0.35 + 0.65 * wf) * (0.9 + 0.12 * ship.upgrades.sails) * wantSail;
  // Cargo slows the ship, crew speeds the turn of sail: the trade-off at the heart of the game.
  const cargoLoad = ship.cargo.rum + ship.cargo.spice + ship.cargo.silk;
  const loadPenalty = clamp(1 - cargoLoad * 0.006, 0.72, 1);
  const target = top * loadPenalty;
  ship.speed += clamp(target - ship.speed, -CONFIG.ship.accel * dt * 1.4, CONFIG.ship.accel * dt);
  ship.x += Math.cos(ship.angle) * ship.speed * dt;
  ship.y += Math.sin(ship.angle) * ship.speed * dt;
  // Currents push every ship a little.
  for (const c of world.currents) {
    if (dist(ship.x, ship.y, c.x, c.y) < c.r) {
      ship.x += Math.cos(c.angle) * c.speed * dt;
      ship.y += Math.sin(c.angle) * c.speed * dt;
    }
  }
  const hit = islandCollision(world, ship.x, ship.y, 26);
  if (hit) {
    const d = dist(ship.x, ship.y, hit.x, hit.y);
    const push = (hit.r + 26 - d) || 1;
    ship.x += ((ship.x - hit.x) / (d || 1)) * push;
    ship.y += ((ship.y - hit.y) / (d || 1)) * push;
    ship.speed *= 0.4;
    if (Math.abs(ship.speed) > 60) ship.hull = Math.max(1, ship.hull - 2);
  }
  if (!inBounds(ship.x, ship.y)) {
    ship.x = clamp(ship.x, 40, CONFIG.worldWidth - 40);
    ship.y = clamp(ship.y, 40, CONFIG.worldHeight - 40);
    ship.speed *= 0.5;
  }
  ship.cannonCooldown = Math.max(0, ship.cannonCooldown - dt);
  ship.wake += dt * Math.max(0, ship.speed);
  return wf;
}

// Enemy AI: patrol, chase the player in sight, broadside when close, flee when crippled.
export function updateEnemyShip(e, player, world, dt) {
  const d = dist(e.x, e.y, player.x, player.y);
  e.cannonCooldown = Math.max(0, e.cannonCooldown - dt);
  e.retarget -= dt;
  if (e.hull < e.maxHull * 0.25) e.state = 'flee';
  else if (d < CONFIG.enemy.sight) e.state = 'chase';
  else if (e.state !== 'guard') e.state = 'patrol';
  let desired;
  if (e.state === 'chase') {
    // Sail to a broadside position: perpendicular to the line to the player.
    const toPlayer = Math.atan2(player.y - e.y, player.x - e.x);
    desired = toPlayer + Math.PI / 2 * (Math.sin(world.time * 0.3 + e.x) > 0 ? 1 : -1);
    if (d > 420) desired = toPlayer;
  } else if (e.state === 'flee') {
    desired = Math.atan2(e.y - player.y, e.x - player.x);
  } else if (e.state === 'guard') {
    desired = Math.atan2(player.y - e.y, player.x - e.x) + Math.PI / 2;
    if (d < 700) desired = Math.atan2(player.y - e.y, player.x - e.x);
  } else {
    if (e.retarget <= 0) { e.targetAngle = world.rng() * Math.PI * 2; e.retarget = 6 + world.rng() * 6; }
    desired = e.targetAngle;
  }
  e.angle += clamp(angleDiff(e.angle, desired), -1.1 * dt, 1.1 * dt);
  const top = (e.kind === 'king' ? CONFIG.king.speed : CONFIG.enemy.speed) * (0.5 + 0.5 * windFactor(world, e.angle));
  e.speed += clamp(top - e.speed, -40 * dt, 40 * dt);
  e.x += Math.cos(e.angle) * e.speed * dt;
  e.y += Math.sin(e.angle) * e.speed * dt;
  const hit = islandCollision(world, e.x, e.y, 26);
  if (hit) { e.angle += 1.2; e.speed *= 0.5; }
  e.x = clamp(e.x, 40, CONFIG.worldWidth - 40);
  e.y = clamp(e.y, 40, CONFIG.worldHeight - 40);
}
