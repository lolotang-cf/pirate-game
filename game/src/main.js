// Saltwind Seas — entry point. Boots the game, runs the loop, owns game state.
import { CONFIG, WIN_TEXT } from './config.js';
import { createWorld, updateWind, nearestTreasure, nearestPort } from './world.js';
import { createPlayerShip, createEnemyShip, createPirateKing, updatePlayerShip, updateEnemyShip } from './ship.js';
import { createCannonballs, fireCannon, updateCannonballs, enemyShouldFire } from './combat.js';
import { drawSea, drawIslandsAndPorts, drawTreasures, drawShips, drawCannonArc, drawBalls, drawWindCompass } from './render.js';
import { createInput, consumePress } from './input.js';
import { createAudio } from './audio.js';
import { buildHud, updateHud, showToast, showTrade, hideTrade, showScreen, hideScreen } from './ui.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput(canvas);
buildHud();

const world = createWorld(seed);
const player = createPlayerShip();
const enemies = [];
for (let i = 0; i < CONFIG.enemy.count; i++) enemies.push(createEnemyShip(world.rng, i, world));
const king = createPirateKing(world.rng);
enemies.push(king);
const balls = createCannonballs();
const splashes = [];

const state = {
  mode: 'title', // title | play | paused | trade | over | win
  player, enemies, score: 0, time: 0, windNow: 1,
  aimAngle: player.angle, cam: { x: 0, y: 0, w: 1280, h: 800 },
  message: '',
};
Object.defineProperty(state, 'score', { get() { return player.score; }, set(v) { player.score = v; } });

// ---- deterministic screenshot scenes ---------------------------------------
function setupShot(kind) {
  if (kind === 'start') { state.mode = 'title'; return; }
  if (kind === 'end') {
    state.mode = 'win';
    player.treasures = 5; player.gold = 10240; player.score = 12480; player.kills = 6;
    // Staged victory: the scene never ran the clock, so give it a plausible
    // elapsed time, and sink the King so the top banner agrees with the panel.
    state.time = 24 * 60 + 36; // 24:36
    king.hull = 0;
    showVictory();
    return;
  }
  state.mode = 'play';
  if (kind === 'play') {
    // Mid-combat: player under sail, enemy on the horizon, cannon arc on the water.
    player.x = 2000; player.y = 1600; player.angle = -0.4; player.speed = 120; player.gold = 640; player.score = 1250;
    const e = enemies[0];
    e.x = 2320; e.y = 1420; e.angle = 2.6; e.hull = 38; e.state = 'chase';
    king.x = 2900; king.y = 2100;
    state.aimAngle = Math.atan2(e.y - player.y, e.x - player.x);
    balls.push({ x: player.x + 120, y: player.y - 40, vx: 300, vy: -180, life: 0.5, fromPlayer: true, damage: 9 });
    balls.push({ x: player.x + 200, y: player.y - 70, vx: 300, vy: -180, life: 0.45, fromPlayer: true, damage: 9 });
    hideScreen();
  }
  if (kind === 'treasure') {
    const t = world.treasures[0];
    player.x = t.x - 260; player.y = t.y + 180; player.angle = Math.atan2(t.y - player.y, t.x - player.x);
    player.speed = 60; player.gold = 890; player.score = 2100; player.treasures = 2;
    const e = enemies[1];
    e.x = player.x + 420; e.y = player.y - 260; e.state = 'patrol';
    state.aimAngle = player.angle;
    showToast('X marks the spot — sail onto it to dig up the treasure!');
    hideScreen();
  }
}

// ---- screens ----------------------------------------------------------------
function showTitle() {
  showScreen(`
    <div class="card">
      <h1>🏴‍☠️ SALTWIND SEAS</h1>
      <p class="tag">A pirate game of wind, cannon &amp; buried gold</p>
      <p>${WIN_TEXT}</p>
      <p><b>Win:</b> dig up all 5 treasures and sink ${'Captain Morvain, the Pirate King'} — or hoard 10,000 gold.<br>
      <b>Lose:</b> your hull reaches 0.</p>
      <p class="controls">W / ↑ sail &nbsp;·&nbsp; A D / ← → steer &nbsp;·&nbsp; S / ↓ slow sail<br>
      Mouse aims · <b>Space / Click</b> fire cannons · <b>E</b> dock &amp; trade at a port<br>
      <b>P</b> pause · <b>M</b> mute</p>
      <p class="dim">Tacking matters: sailing straight into the wind crawls. Fall off, catch the wind, and use the currents. Cargo slows you — crew mans the guns.</p>
      <button id="start-btn">⚓ SET SAIL</button>
      <p class="dim">Click or press Enter to begin. No network, no files — just the sea.</p>
    </div>`);
  document.getElementById('start-btn').onclick = () => { audio.ensure(); startGame(); };
}
function showVictory() {
  audio.win();
  showScreen(`
    <div class="card">
      <h1>🏆 THE SEA IS YOURS!</h1>
      <p>You recovered ${player.treasures} treasures, sank ${player.kills} ships, and hold <b>${player.gold.toLocaleString()} gold</b>.</p>
      <p>Score: <b>${player.score.toLocaleString()}</b> · Time: ${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}</p>
      <p class="dim">Captain Morvain's flag is yours. The Saltwind Seas sing your name.</p>
      <button id="again-btn">⚓ SAIL AGAIN</button>
    </div>`);
  document.getElementById('again-btn').onclick = () => location.reload();
}
function showGameOver() {
  audio.lose();
  showScreen(`
    <div class="card">
      <h1>💀 DAVY JONES' LOCKER</h1>
      <p>Your hull is splinters. The Saltwind Rover goes down with ${player.treasures} treasures found and ${player.gold.toLocaleString()} gold aboard.</p>
      <p>Score: <b>${player.score.toLocaleString()}</b></p>
      <button id="again-btn">⚓ TRY AGAIN</button>
    </div>`);
  document.getElementById('again-btn').onclick = () => location.reload();
}
function startGame() {
  hideScreen(); hideTrade();
  state.mode = 'play';
  audio.ensure();
  showToast('Catch the wind! Follow the X marks on the chart.');
}

// ---- main loop ---------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.mode === 'play') update(dt);
  else if (state.mode === 'paused' && (consumePress(input, 'KeyP') || consumePress(input, 'Escape'))) {
    // Resume lives here, not in update(): update() never runs while paused.
    hideScreen(); state.mode = 'play';
  }
  render();
  requestAnimationFrame(frame);
}

function update(dt) {
  state.time += dt;
  state.windNow = updateWind(world, dt);
  audio.updateMusic(dt);
  // Aim follows the mouse once it has moved; before that the aim stays where
  // the scene set it (so ?shot=play keeps its arc on the enemy).
  if (input.moved) {
    state.aimAngle = Math.atan2(
      input.mouseY + state.cam.y - player.y,
      input.mouseX + state.cam.x - player.x);
  }
  const windNow = updatePlayerShip(player, input, world, dt);
  state.windNow = windNow;
  for (const e of enemies) {
    if (e.hull <= 0) continue;
    updateEnemyShip(e, player, world, dt);
    const aim = enemyShouldFire(e, player);
    if (aim !== null && fireCannon(balls, e, aim, false)) audio.cannon();
  }
  if ((consumePress(input, 'Space') || input.mouseDown) && fireCannon(balls, player, state.aimAngle, true)) {
    audio.cannon();
    input.mouseDown = false;
  }
  const { hits, splashes: sp } = updateCannonballs(balls, [player, ...enemies], dt);
  for (const h of hits) {
    audio.hit();
    if (h.target.kind === 'player') {
      if (player.hull <= 0) { state.mode = 'over'; showGameOver(); return; }
    } else {
      player.score += h.damage * 2;
      if (h.target.hull <= 0) {
        player.kills++;
        player.gold += h.target.reward;
        player.score += h.target.reward;
        showToast(`💥 Sunk ${h.target.name}! +${h.target.reward} gold salvaged.`);
        audio.coin();
        if (h.target.kind === 'king') checkWin();
      }
    }
  }
  for (const s of sp) { splashes.push({ ...s, age: 0 }); audio.splash(); }
  for (let i = splashes.length - 1; i >= 0; i--) {
    splashes[i].age += dt;
    if (splashes[i].age > 0.6) splashes.splice(i, 1);
  }
  // Treasure: sail onto an X.
  const { treasure, distance } = nearestTreasure(world, player.x, player.y);
  if (treasure && distance < 70) {
    treasure.found = true;
    player.treasures++;
    player.gold += treasure.value;
    player.score += treasure.value;
    showToast(`💰 Treasure dug up near ${treasure.island}! +${treasure.value} gold (${player.treasures}/5).`);
    audio.treasure();
    checkWin();
  }
  // Docking.
  const { port, distance: pd } = nearestPort(world, player.x, player.y);
  if (port && pd < 130 && consumePress(input, 'KeyE')) {
    state.mode = 'trade';
    showTrade(state, port, () => { hideTrade(); state.mode = 'play'; });
    showToast(`Docked at ${port.name}.`);
  }
  if (player.gold >= CONFIG.winGold) checkWin();
  if (consumePress(input, 'KeyP') || consumePress(input, 'Escape')) {
    state.mode = 'paused';
    showScreen(`<div class="card"><h1>⚓ BECALMED — PAUSED</h1><p>Press P to resume.</p><button id="resume-btn">RESUME</button></div>`);
    document.getElementById('resume-btn').onclick = () => { hideScreen(); state.mode = 'play'; };
  }
  if (consumePress(input, 'KeyM')) audio.toggleMute();
  // Camera follows the player.
  state.cam.x = Math.max(0, Math.min(CONFIG.worldWidth - 1280, player.x - 640));
  state.cam.y = Math.max(0, Math.min(CONFIG.worldHeight - 800, player.y - 400));
  updateHud(state, world, state.windNow);
}

function checkWin() {
  const kingDead = king.hull <= 0;
  if ((player.treasures >= CONFIG.treasuresToWin && kingDead) || player.gold >= CONFIG.winGold) {
    state.mode = 'win';
    showVictory();
  }
}

function render() {
  const cam = state.cam;
  drawSea(ctx, cam, world, state.time);
  drawIslandsAndPorts(ctx, cam, world, state.time);
  drawTreasures(ctx, cam, world, state.time);
  if (state.mode === 'play' || state.mode === 'trade' || state.mode === 'paused') {
    drawCannonArc(ctx, cam, player, state.aimAngle);
  }
  drawShips(ctx, cam, enemies, player);
  drawBalls(ctx, cam, balls, splashes);
  drawWindCompass(ctx, world, 1280, 800);
  // Objective banner.
  ctx.fillStyle = 'rgba(10,25,35,0.8)';
  ctx.fillRect(250, 10, 780, 30);
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  const kingDead = king.hull <= 0;
  ctx.fillText(`Treasure ${player.treasures}/5  ·  Pirate King ${kingDead ? 'SUNK ☠' : 'at large'}  ·  Gold ${player.gold.toLocaleString()} / 10,000`, 640, 30);
  if (state.mode === 'title') {
    // Title backdrop: the sea with ships at anchor behind the card.
    drawCannonArc(ctx, cam, player, player.angle + 0.5);
  }
}

// ---- boot --------------------------------------------------------------------
// Debug/testing handle (harmless in play): lets automated tests inspect state.
window.__game = state;
state.world = world;
if (shot) {
  setupShot(shot);
  if (shot === 'start') showTitle();
  // Keep shot scenes frozen-ish: still render, but don't run the loop's update for start/end.
  if (shot === 'start' || shot === 'end') state.mode = shot === 'start' ? 'title' : 'win';
} else {
  state.mode = 'title';
  showTitle();
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && state.mode === 'title') { audio.ensure(); startGame(); }
  if (e.code === 'Enter' && (state.mode === 'over' || state.mode === 'win')) location.reload();
});
canvas.addEventListener('click', () => audio.ensure());
updateHud(state, world, 1);
requestAnimationFrame(frame);
