// HUD and panels: crew/cargo panel (always visible), gold, hull, minimap, trade dock.
import { CONFIG } from './config.js';

export function buildHud() {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.innerHTML = `
    <div id="panel" class="panel">
      <h2>⚓ THE SALTWIND ROVER</h2>
      <div class="row"><span>Gold</span><b id="hud-gold">0</b></div>
      <div class="row"><span>Score</span><b id="hud-score">0</b></div>
      <div class="row"><span>Hull</span><div class="bar"><div id="hud-hull" class="fill hull"></div></div><b id="hud-hull-n">100</b></div>
      <div class="row"><span>Crew</span><b id="hud-crew">12</b><span class="dim">/ 30</span></div>
      <div class="row"><span>Speed</span><b id="hud-speed">0 kn</b></div>
      <div class="row"><span>Wind</span><b id="hud-wind">—</b></div>
      <h3>CARGO — buy low, sell high</h3>
      <div class="row"><span>🍷 Rum</span><b id="hud-rum">0</b><span class="dim" id="hud-rum-p"></span></div>
      <div class="row"><span>🌶️ Spice</span><b id="hud-spice">0</b><span class="dim" id="hud-spice-p"></span></div>
      <div class="row"><span>🧵 Silk</span><b id="hud-silk">0</b><span class="dim" id="hud-silk-p"></span></div>
      <div class="row"><span>💰 Treasure</span><b id="hud-treasure">0 / 5</b></div>
      <div class="row"><span>☠️ Ships sunk</span><b id="hud-kills">0</b></div>
      <p class="dim" id="hud-hint">Sail to an X on the chart. Space fires cannons at the mouse.</p>
    </div>
    <canvas id="minimap" width="220" height="170"></canvas>
    <div id="toast"></div>
    <div id="trade" class="panel hidden"></div>
    <div id="screen" class="hidden"></div>`;
  document.body.appendChild(hud);
  return hud;
}

const compass = (a) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];

export function updateHud(state, world, windNow) {
  const p = state.player;
  const $ = (id) => document.getElementById(id);
  $('hud-gold').textContent = p.gold.toLocaleString();
  $('hud-score').textContent = state.score.toLocaleString();
  $('hud-hull').style.width = Math.max(0, p.hull / p.maxHull * 100) + '%';
  $('hud-hull-n').textContent = Math.ceil(p.hull);
  $('hud-crew').textContent = p.crew;
  $('hud-speed').textContent = Math.round(p.speed / 10) + ' kn';
  $('hud-wind').textContent = compass(world.windAngle) + ' · ' + windNow.toFixed(1);
  $('hud-rum').textContent = p.cargo.rum;
  $('hud-spice').textContent = p.cargo.spice;
  $('hud-silk').textContent = p.cargo.silk;
  $('hud-rum-p').textContent = '· ' + CONFIG.prices.rum + 'g';
  $('hud-spice-p').textContent = '· ' + CONFIG.prices.spice + 'g';
  $('hud-silk-p').textContent = '· ' + CONFIG.prices.silk + 'g';
  $('hud-treasure').textContent = p.treasures + ' / 5';
  $('hud-kills').textContent = p.kills;
  drawMinimap(state, world);
}

export function drawMinimap(state, world) {
  const c = document.getElementById('minimap');
  if (!c) return;
  const ctx = c.getContext('2d');
  const sx = c.width / CONFIG.worldWidth, sy = c.height / CONFIG.worldHeight;
  ctx.fillStyle = 'rgba(10,40,55,0.85)'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#e8b34b'; ctx.strokeRect(0.5, 0.5, c.width - 1, c.height - 1);
  for (const s of world.islands) {
    ctx.fillStyle = '#3f7d4e'; ctx.beginPath(); ctx.arc(s.x * sx, s.y * sy, Math.max(3, s.r * sx), 0, Math.PI * 2); ctx.fill();
  }
  for (const t of world.treasures) {
    if (t.found) continue;
    ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('X', t.x * sx, t.y * sy + 4);
  }
  for (const p of world.ports) {
    ctx.fillStyle = '#e8b34b'; ctx.beginPath(); ctx.arc(p.x * sx, p.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const e of state.enemies) {
    if (e.hull <= 0) continue;
    ctx.fillStyle = e.kind === 'king' ? '#ff5a4d' : '#ff8a5a';
    ctx.beginPath(); ctx.arc(e.x * sx, e.y * sy, e.kind === 'king' ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.player;
  ctx.fillStyle = '#fff';
  ctx.save(); ctx.translate(p.x * sx, p.y * sy); ctx.rotate(p.angle);
  ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -4); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8b34b'; ctx.font = '10px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('CHART — X marks treasure', 6, 12);
}

let toastTimer = 0;
export function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

export function showTrade(state, port, onClose) {
  const el = document.getElementById('trade');
  const p = state.player;
  const can = (cost) => p.gold >= cost;
  el.innerHTML = `
    <h2>⚓ ${port.name} — TRADING POST</h2>
    <p>Gold: <b>${p.gold}</b> · Hull: <b>${Math.ceil(p.hull)} / ${p.maxHull}</b> · Crew: <b>${p.crew}</b></p>
    <p class="dim">Cargo slows your ship — a full hold trades speed for profit. Crew mans the guns.</p>
    <div class="trade-grid">
      <button data-act="buy-rum">Buy Rum ${CONFIG.prices.rum}g</button>
      <button data-act="sell-rum">Sell Rum ${CONFIG.prices.rum}g</button>
      <button data-act="buy-spice">Buy Spice ${CONFIG.prices.spice}g</button>
      <button data-act="sell-spice">Sell Spice ${CONFIG.prices.spice}g</button>
      <button data-act="buy-silk">Buy Silk ${CONFIG.prices.silk}g</button>
      <button data-act="sell-silk">Sell Silk ${CONFIG.prices.silk}g</button>
      <button data-act="repair">Repair Hull ${CONFIG.prices.repair}g / pt</button>
      <button data-act="crew">Hire Crew ${CONFIG.prices.crew}g</button>
      <button data-act="cannon">+ Cannon ${CONFIG.prices.cannon}g</button>
      <button data-act="sail">+ Sails ${CONFIG.prices.sail}g</button>
      <button data-act="hull">+ Hull ${CONFIG.prices.hull}g</button>
      <button data-act="close">⚓ Set Sail (E)</button>
    </div>
    <p id="trade-msg" class="dim"></p>`;
  el.classList.remove('hidden');
  el.onclick = (e) => {
    const act = e.target.dataset && e.target.dataset.act;
    if (!act) return;
    const msg = document.getElementById('trade-msg');
    const say = (s) => { if (msg) msg.textContent = s; };
    if (act === 'close') { onClose(); return; }
    if (act === 'buy-rum' || act === 'buy-spice' || act === 'buy-silk') {
      const k = act.slice(4), price = CONFIG.prices[k];
      if (!can(price)) return say('Not enough gold.');
      p.gold -= price; p.cargo[k]++; say(`Bought 1 ${k} for ${price} gold.`);
    } else if (act.startsWith('sell-')) {
      const k = act.slice(5), price = CONFIG.prices[k];
      if (p.cargo[k] <= 0) return say(`No ${k} in the hold.`);
      p.cargo[k]--; p.gold += price; state.score += price; say(`Sold 1 ${k} for ${price} gold.`);
    } else if (act === 'repair') {
      const need = Math.ceil(p.maxHull - p.hull);
      if (need <= 0) return say('Hull already sound.');
      const pts = Math.min(need, Math.floor(p.gold / CONFIG.prices.repair));
      if (pts <= 0) return say('Not enough gold to repair.');
      p.gold -= pts * CONFIG.prices.repair; p.hull += pts; say(`Repaired ${pts} hull.`);
    } else if (act === 'crew') {
      if (p.crew >= p.maxCrew) return say('Crew is full.');
      if (!can(CONFIG.prices.crew)) return say('Not enough gold.');
      p.gold -= CONFIG.prices.crew; p.crew++; say('A sailor joins the crew!');
    } else if (act === 'cannon') {
      if (p.upgrades.cannons >= 3) return say('Cannons maxed.');
      if (!can(CONFIG.prices.cannon)) return say('Not enough gold.');
      p.gold -= CONFIG.prices.cannon; p.upgrades.cannons++; say('New cannon fitted — broader volleys!');
    } else if (act === 'sail') {
      if (p.upgrades.sails >= 3) return say('Sails maxed.');
      if (!can(CONFIG.prices.sail)) return say('Not enough gold.');
      p.gold -= CONFIG.prices.sail; p.upgrades.sails++; say('New sails — faster in any wind!');
    } else if (act === 'hull') {
      if (p.upgrades.hullPlating >= 2) return say('Hull maxed.');
      if (!can(CONFIG.prices.hull)) return say('Not enough gold.');
      p.gold -= CONFIG.prices.hull; p.upgrades.hullPlating++; p.maxHull += 40; p.hull += 40; say('Hull plated — +40 max hull!');
    }
    showTrade(state, port, onClose);
  };
}
export function hideTrade() {
  const el = document.getElementById('trade');
  if (el) el.classList.add('hidden');
}

export function showScreen(html) {
  const el = document.getElementById('screen');
  el.innerHTML = html; el.classList.remove('hidden');
}
export function hideScreen() {
  const el = document.getElementById('screen');
  if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
}
