// Canvas rendering: charted-sea look — parchment chart, swell, ships by silhouette.
import { CONFIG } from './config.js';
import { cannonArcPoints } from './combat.js';

export function drawSea(ctx, cam, world, time) {
  const { x: cx, y: cy, w, h } = cam;
  // Deep teal sea with a subtle swell grid.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0e4a5e'); g.addColorStop(0.5, '#0a3d52'); g.addColorStop(1, '#0d5568');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
  const step = 90;
  for (let gx = Math.floor(cx / step) * step; gx < cx + w + step; gx += step) {
    ctx.beginPath();
    for (let y = 0; y <= h; y += 24) {
      const wy = cy + y;
      const off = Math.sin((gx * 0.01) + wy * 0.02 + time * 0.8) * 6;
      y === 0 ? ctx.moveTo(gx - cx + off, y) : ctx.lineTo(gx - cx + off, y);
    }
    ctx.stroke();
  }
  // Chart edge: the world is a chart, draw its border and compass rose marks.
  ctx.strokeStyle = 'rgba(232,179,75,0.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(-cx, -cy, CONFIG.worldWidth, CONFIG.worldHeight);
  ctx.strokeStyle = 'rgba(232,179,75,0.25)'; ctx.lineWidth = 1;
  ctx.strokeRect(-cx + 8, -cy + 8, CONFIG.worldWidth - 16, CONFIG.worldHeight - 16);
}

export function drawIslandsAndPorts(ctx, cam, world, time) {
  for (const s of world.islands) {
    const sx = s.x - cam.x, sy = s.y - cam.y;
    if (sx < -260 || sx > cam.w + 260 || sy < -260 || sy > cam.h + 260) continue;
    // Sandy shore, green heart, palms.
    ctx.fillStyle = '#d9c08a'; ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f7d4e'; ctx.beginPath(); ctx.arc(sx, sy, s.r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c5a38';
    ctx.beginPath(); ctx.arc(sx - s.r * 0.25, sy - s.r * 0.15, s.r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + s.r * 0.3, sy + s.r * 0.2, s.r * 0.26, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + s.x * 0.01;
      const px = sx + Math.cos(a) * s.r * 0.55, py = sy + Math.sin(a) * s.r * 0.55;
      ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 4, py - 14); ctx.stroke();
      ctx.fillStyle = '#2f7d3a';
      ctx.beginPath(); ctx.ellipse(px + 4, py - 16, 10, 4, a + Math.sin(time + i) * 0.15, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,30,40,0.85)'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(s.name, sx, sy - s.r - 8);
  }
  for (const p of world.ports) {
    const sx = p.x - cam.x, sy = p.y - cam.y;
    ctx.fillStyle = '#8a6b3f';
    ctx.fillRect(sx - 34, sy - 10, 68, 20);
    ctx.fillStyle = p.color;
    ctx.fillRect(sx - 30, sy - 34, 60, 26);
    ctx.fillStyle = '#1d2b33'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('⚓ ' + p.name, sx, sy - 42);
    ctx.fillStyle = '#e8b34b'; ctx.font = '11px Georgia, serif';
    ctx.fillText('PORT — press E to dock', sx, sy + 30);
  }
}

export function drawTreasures(ctx, cam, world, time) {
  for (const t of world.treasures) {
    if (t.found) continue;
    const sx = t.x - cam.x, sy = t.y - cam.y;
    if (sx < -60 || sx > cam.w + 60 || sy < -60 || sy > cam.h + 60) continue;
    const pulse = 1 + Math.sin(time * 3 + t.id) * 0.12;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, -13); ctx.lineTo(13, 13); ctx.moveTo(13, -13); ctx.lineTo(-13, 13); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffe98a'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('X — buried treasure', sx, sy + 30);
  }
}

function drawShipShape(ctx, sx, sy, angle, scale, hullColor, sailColor, isKing) {
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(angle); ctx.scale(scale, scale);
  // Hull: long dark shape with a gold trim line — silhouette differs by size/colour.
  ctx.fillStyle = hullColor;
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(12, -10); ctx.lineTo(-20, -11); ctx.lineTo(-26, 0); ctx.lineTo(-20, 11); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(20, -8); ctx.lineTo(-18, -9); ctx.moveTo(20, 8); ctx.lineTo(-18, 9); ctx.stroke();
  // Masts and billowing sails.
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -26); ctx.moveTo(-10, 0); ctx.lineTo(-10, -20); ctx.stroke();
  ctx.fillStyle = sailColor;
  ctx.beginPath(); ctx.moveTo(6, -26); ctx.quadraticCurveTo(20, -14, 6, -4); ctx.lineTo(6, -26); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, -20); ctx.quadraticCurveTo(2, -10, -10, -2); ctx.lineTo(-10, -20); ctx.fill();
  // Flag: black for the King, red for raiders, cream for the player.
  ctx.fillStyle = isKing ? '#111' : '#b03a2e';
  ctx.beginPath(); ctx.moveTo(6, -26); ctx.lineTo(18, -22); ctx.lineTo(6, -18); ctx.closePath(); ctx.fill();
  if (isKing) { ctx.fillStyle = '#fff'; ctx.font = 'bold 7px sans-serif'; ctx.fillText('☠', 7, -19); }
  ctx.restore();
}

export function drawShips(ctx, cam, ships, player) {
  for (const s of ships) {
    if (s.hull <= 0) continue;
    const sx = s.x - cam.x, sy = s.y - cam.y;
    if (sx < -80 || sx > cam.w + 80 || sy < -80 || sy > cam.h + 80) continue;
    if (s.kind === 'king') drawShipShape(ctx, sx, sy, s.angle, 1.35, '#1c1c22', '#3a3a44', true);
    else drawShipShape(ctx, sx, sy, s.angle, 1.05, '#4a2c1c', '#d8cdb4', false);
    drawHullBar(ctx, sx, sy - 42, s.hull, s.maxHull, s.kind === 'king' ? '#ff5a4d' : '#ff8a5a');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(s.name, sx, sy - 48);
  }
  // Player ship, larger and gold-trimmed.
  const px = player.x - cam.x, py = player.y - cam.y;
  // Wake.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath();
  const bx = px - Math.cos(player.angle) * 26, by = py - Math.sin(player.angle) * 26;
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - Math.cos(player.angle) * Math.min(70, player.speed * 0.5) + 8, by - Math.sin(player.angle) * Math.min(70, player.speed * 0.5));
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - Math.cos(player.angle) * Math.min(70, player.speed * 0.5) - 8, by - Math.sin(player.angle) * Math.min(70, player.speed * 0.5));
  ctx.stroke();
  drawShipShape(ctx, px, py, player.angle, 1.25, '#6b3f1d', '#f2e6c8', false);
  drawHullBar(ctx, px, py - 46, player.hull, player.maxHull, '#7ee081');
}

function drawHullBar(ctx, x, y, hull, max, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 24, y, 48, 6);
  ctx.fillStyle = color; ctx.fillRect(x - 24, y, 48 * Math.max(0, hull / max), 6);
}

export function drawCannonArc(ctx, cam, ship, aimAngle) {
  const pts = cannonArcPoints(ship, aimAngle);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x - cam.x, pts[0].y - cam.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x - cam.x, pts[i].y - cam.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,120,60,0.20)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,80,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  // Range ring ticks.
  ctx.strokeStyle = 'rgba(255,200,120,0.5)'; ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.arc(ship.x - cam.x, ship.y - cam.y, 340, aimAngle - 0.22, aimAngle + 0.22); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawBalls(ctx, cam, balls, splashes) {
  for (const b of balls) {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(b.x - cam.x, b.y - cam.y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,90,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x - cam.x, b.y - cam.y); ctx.lineTo(b.x - cam.x - b.vx * 0.03, b.y - cam.y - b.vy * 0.03); ctx.stroke();
  }
  for (const s of splashes) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, 10 + s.age * 30, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawWindCompass(ctx, world, w, h) {
  // Tucked into the top-right corner so ship name labels sailing near the
  // top edge (e.g. "Sea Widow" in the treasure scene) clear the compass ring.
  const cx = w - 110, cy = 62;
  ctx.save();
  ctx.fillStyle = 'rgba(10,25,35,0.72)';
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e8b34b'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('WIND', cx, cy - 42);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(world.windAngle);
  ctx.fillStyle = '#7fd4c1';
  ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -8); ctx.lineTo(-6, 0); ctx.lineTo(-12, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = '11px Georgia, serif';
  ctx.fillText('N', cx, cy - 24); ctx.fillText('strength ' + world.windStrength.toFixed(1), cx, cy + 48);
  ctx.restore();
}
