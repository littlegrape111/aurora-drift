// Aurora Drift — canvas rendering. One look for world and HUD: cold blues and
// white snow, aurora green at night, warm orange kept for firelight only.
import { CFG } from './config.js';
import { daylight, clockText, score } from './world.js';
import { mulberry32, range } from './random.js';

const C = CFG.COLORS;
const TAU = Math.PI * 2;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  const a = [parseInt(c1.slice(1, 3), 16), parseInt(c1.slice(3, 5), 16), parseInt(c1.slice(5, 7), 16)];
  const b = [parseInt(c2.slice(1, 3), 16), parseInt(c2.slice(3, 5), 16), parseInt(c2.slice(5, 7), 16)];
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Snow drifts and stars are fixed per seed so the world never shimmers.
const driftRand = mulberry32(20261201);
const DRIFTS = [];
for (let i = 0; i < 90; i += 1) {
  DRIFTS.push({ x: driftRand() * CFG.WORLD_W, y: driftRand() * CFG.WORLD_H, rx: range(driftRand, 40, 130), ry: range(driftRand, 12, 30) });
}
const starRand = mulberry32(77);
const STARS = [];
for (let i = 0; i < 130; i += 1) {
  STARS.push({ x: starRand() * CFG.VIEW_W, y: starRand() * CFG.VIEW_H * 0.55, r: range(starRand, 0.6, 1.8), tw: range(starRand, 0, TAU) });
}

function cameraFor(world) {
  const p = world.player;
  return {
    x: clamp(p.x - CFG.VIEW_W / 2, 0, CFG.WORLD_W - CFG.VIEW_W),
    y: clamp(p.y - CFG.VIEW_H / 2, 0, CFG.WORLD_H - CFG.VIEW_H),
  };
}

function drawAurora(ctx, t, light) {
  if (light < 0.25) return;
  const strength = (light - 0.25) / 0.75;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 3; band += 1) {
    const baseY = 40 + band * 46;
    const amp = 26 + band * 10;
    const hue = band === 1 ? '45, 212, 191' : '74, 222, 128';
    ctx.beginPath();
    for (let x = -20; x <= CFG.VIEW_W + 20; x += 16) {
      const y = baseY + Math.sin(x * 0.006 + t * 0.35 + band * 2.1) * amp + Math.sin(x * 0.013 - t * 0.22) * 10;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(CFG.VIEW_W + 20, baseY + 150);
    ctx.lineTo(-20, baseY + 150);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 150);
    grad.addColorStop(0, `rgba(${hue},${0.34 * strength})`);
    grad.addColorStop(1, `rgba(${hue},0)`);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.restore();
}

function drawPine(ctx, x, y, size, light, sway) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(sway) * 0.02);
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(-3, -6, 6, 14);
  ctx.fillStyle = lerpColor(C.pine, '#0e2a20', light);
  for (let i = 0; i < 3; i += 1) {
    const w = size * (1 - i * 0.26);
    const top = -8 - i * size * 0.42;
    ctx.beginPath();
    ctx.moveTo(0, top - size * 0.5);
    ctx.lineTo(-w / 2, top + size * 0.28);
    ctx.lineTo(w / 2, top + size * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = lerpColor(C.pineSnow, '#5a7396', light);
  ctx.beginPath();
  ctx.moveTo(0, -8 - size * 0.92);
  ctx.lineTo(-size * 0.22, -8 - size * 0.5);
  ctx.lineTo(size * 0.22, -8 - size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, x, y, size, light) {
  ctx.fillStyle = lerpColor(C.rock, '#3d4a5c', light);
  ctx.beginPath();
  ctx.moveTo(x - size, y + size * 0.5);
  ctx.lineTo(x - size * 0.5, y - size * 0.7);
  ctx.lineTo(x + size * 0.6, y - size * 0.5);
  ctx.lineTo(x + size, y + size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lerpColor(C.rockSnow, '#5a7396', light);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.5, y - size * 0.7);
  ctx.lineTo(x + size * 0.6, y - size * 0.5);
  ctx.lineTo(x + size * 0.2, y - size * 0.1);
  ctx.lineTo(x - size * 0.3, y - size * 0.15);
  ctx.closePath();
  ctx.fill();
}

function drawBerryBush(ctx, x, y, size, light, ready, t) {
  ctx.fillStyle = lerpColor(C.berryBush, '#0f241c', light);
  ctx.beginPath();
  ctx.arc(x - size * 0.4, y, size * 0.55, 0, TAU);
  ctx.arc(x + size * 0.4, y + 2, size * 0.5, 0, TAU);
  ctx.arc(x, y - size * 0.35, size * 0.55, 0, TAU);
  ctx.fill();
  if (ready) {
    ctx.fillStyle = C.berry;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + t * 0.1;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * size * 0.45, y + Math.sin(a) * size * 0.35, 3.2, 0, TAU);
      ctx.fill();
    }
  }
}

function drawFiber(ctx, x, y, size, light, t) {
  ctx.strokeStyle = lerpColor(C.fiber, '#8fa3b8', light);
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    const sway = Math.sin(t * 1.4 + x * 0.05 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(x + i * 7, y + 6);
    ctx.quadraticCurveTo(x + i * 7 + sway, y - 4, x + i * 7 + sway * 1.6, y - size * 0.7);
    ctx.stroke();
    ctx.fillStyle = lerpColor('#ffffff', '#aebfd2', light);
    ctx.beginPath();
    ctx.arc(x + i * 7 + sway * 1.6, y - size * 0.7, 4, 0, TAU);
    ctx.fill();
  }
}

function drawFire(ctx, x, y, fuel, t, light) {
  const flick = Math.sin(t * 9 + x) * 0.5 + Math.sin(t * 17 + y) * 0.5;
  const glowR = 150 + flick * 8;
  const grad = ctx.createRadialGradient(x, y, 8, x, y, glowR);
  grad.addColorStop(0, 'rgba(255, 170, 70, 0.5)');
  grad.addColorStop(0.5, 'rgba(255, 120, 40, 0.18)');
  grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, TAU);
  ctx.fill();
  // Stone ring.
  ctx.fillStyle = '#6d7684';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 13, 5, 0, TAU);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 6);
  ctx.lineTo(x + 12, y - 4);
  ctx.moveTo(x + 12, y + 6);
  ctx.lineTo(x - 12, y - 4);
  ctx.stroke();
  // Flame: three layered teardrops.
  const flame = (scale, color) => {
    const h = (26 + flick * 4) * scale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.quadraticCurveTo(x + 11 * scale, y - h * 0.3, x + 4 * scale, y + 2);
    ctx.quadraticCurveTo(x, y + 6, x - 4 * scale, y + 2);
    ctx.quadraticCurveTo(x - 11 * scale, y - h * 0.3, x, y - h);
    ctx.fill();
  };
  flame(1, C.fireEdge);
  flame(0.68, C.fireMid);
  flame(0.4, C.fireCore);
  // Smoke.
  ctx.fillStyle = 'rgba(200, 210, 225, 0.25)';
  for (let i = 0; i < 3; i += 1) {
    const ph = (t * 0.35 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(x + Math.sin(ph * 9 + i) * 10 - ph * 14, y - 30 - ph * 46, 4 + ph * 7, 0, TAU);
    ctx.fill();
  }
  if (fuel < 30) {
    ctx.fillStyle = 'rgba(234, 242, 250, 0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('low fuel — press F', x, y - 52);
  }
}

function drawShelter(ctx, x, y, light) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lerpColor('#7a5a38', '#6b563e', light);
  ctx.beginPath();
  ctx.moveTo(-42, 14);
  ctx.lineTo(0, -30);
  ctx.lineTo(42, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lerpColor('#8a6a44', '#7d6748', light);
  ctx.beginPath();
  ctx.moveTo(-42, 14);
  ctx.lineTo(0, -30);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lerpColor('#eef4fa', '#5a7396', light);
  ctx.beginPath();
  ctx.moveTo(-30, 2);
  ctx.lineTo(0, -30);
  ctx.lineTo(18, -8);
  ctx.lineTo(-8, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWall(ctx, x, y, angle, hp, light) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (hp < 12) ctx.globalAlpha = 0.7;
  ctx.fillStyle = lerpColor('#8a6a44', '#7a6248', light);
  ctx.fillRect(-34, -4, 68, 7);
  ctx.fillRect(-34, 6, 68, 7);
  ctx.fillStyle = lerpColor('#6d5233', '#5d4a33', light);
  for (const px of [-30, 0, 30]) ctx.fillRect(px - 3, -12, 6, 26);
  ctx.restore();
}

function drawWolf(ctx, x, y, face, phase, light) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(face);
  const trot = Math.sin(phase) * 4;
  ctx.strokeStyle = lerpColor(C.wolfDark, '#6d7686', light);
  ctx.lineWidth = 3;
  for (const leg of [-8, -2, 4, 9]) {
    ctx.beginPath();
    ctx.moveTo(leg, 2);
    ctx.lineTo(leg + (leg % 2 === 0 ? trot : -trot), 12);
    ctx.stroke();
  }
  // Pale grey body with a light outline: wolves must read at night, when
  // they matter most.
  ctx.fillStyle = lerpColor(C.wolf, '#aab4c4', light);
  ctx.strokeStyle = lerpColor('#d7dee8', '#c3cedd', light);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 12, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(24, -3, 11, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(19, -12);
  ctx.lineTo(22, -20);
  ctx.lineTo(27, -11);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-34, -4 - trot * 0.5, -37, -11);
  ctx.quadraticCurveTo(-30, -2, -22, 4);
  ctx.fill();
  ctx.shadowColor = C.wolfEye;
  ctx.shadowBlur = 10;
  ctx.fillStyle = C.wolfEye;
  ctx.beginPath();
  ctx.arc(28, -5, 3.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, x, y, world, t) {
  const p = world.player;
  ctx.save();
  ctx.translate(x, y);
  if (p.hurtFlash > 0) {
    ctx.shadowColor = '#e5484d';
    ctx.shadowBlur = 18;
  }
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(t * 2) * 0.8;
  ctx.translate(0, bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, TAU);
  ctx.fill();
  // Parka body.
  ctx.fillStyle = C.parka;
  ctx.beginPath();
  ctx.arc(0, 2, 18, 0, TAU);
  ctx.fill();
  // Fur-trimmed hood.
  ctx.fillStyle = C.fur;
  ctx.beginPath();
  ctx.arc(0, -4, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(Math.cos(p.face) * 3, -4 + Math.sin(p.face) * 3, 7.5, 0, TAU);
  ctx.fill();
  // Backpack.
  ctx.fillStyle = '#5b4636';
  ctx.beginPath();
  ctx.arc(-Math.cos(p.face) * 14, -Math.sin(p.face) * 14 + 2, 7, 0, TAU);
  ctx.fill();
  // Chop swing.
  if (p.chopAnim > 0) {
    ctx.strokeStyle = '#d8c9a8';
    ctx.lineWidth = 3;
    const swing = Math.sin((0.28 - p.chopAnim) / 0.28 * Math.PI) * 14;
    ctx.beginPath();
    ctx.moveTo(Math.cos(p.face) * 14, Math.sin(p.face) * 14);
    ctx.lineTo(Math.cos(p.face) * (26 + swing), Math.sin(p.face) * (26 + swing) - 8);
    ctx.stroke();
  }
  ctx.restore();
  // A soft ring and a YOU tag, so the character is findable at a glance.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 2, 23, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = C.hudPanel;
  roundRect(ctx, x - 18, y - 46, 36, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU', x, y - 34);
}

export function drawWorld(ctx, world, t) {
  const light = daylight(world);
  const cam = cameraFor(world);
  const sx = (x) => x - cam.x;
  const sy = (y) => y - cam.y;

  // Ground.
  ctx.fillStyle = lerpColor(C.snowDay, C.snowNight, light);
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.fillStyle = lerpColor(C.snowDriftDay, C.snowDriftNight, light);
  for (const d of DRIFTS) {
    const x = sx(d.x);
    const y = sy(d.y);
    if (x < -160 || x > CFG.VIEW_W + 160 || y < -60 || y > CFG.VIEW_H + 60) continue;
    ctx.beginPath();
    ctx.ellipse(x, y, d.rx, d.ry, 0, 0, TAU);
    ctx.fill();
  }

  // Frozen pond.
  const pond = world.pond;
  ctx.fillStyle = lerpColor(C.pondDay, C.pondNight, light);
  ctx.beginPath();
  ctx.ellipse(sx(pond.x), sy(pond.y), pond.rx, pond.ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = lerpColor(C.pondShine, '#2c4a6b', light);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx(pond.x - 120), sy(pond.y - 20));
  ctx.lineTo(sx(pond.x + 40), sy(pond.y - 34));
  ctx.moveTo(sx(pond.x - 60), sy(pond.y + 24));
  ctx.lineTo(sx(pond.x + 130), sy(pond.y + 10));
  ctx.stroke();

  // Stars and aurora belong to the sky, drawn in screen space before entities.
  if (light > 0.25) {
    for (const s of STARS) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.35 + 0.4 * Math.sin(t * 1.5 + s.tw)) * light})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    drawAurora(ctx, t, light);
  }

  // Resources, sorted by y so nearer things overlap farther ones.
  const drawables = [];
  for (const r of world.resources) drawables.push({ y: r.y, kind: 'resource', r });
  for (const f of world.fires) drawables.push({ y: f.y, kind: 'fire', f });
  for (const s of world.shelters) drawables.push({ y: s.y, kind: 'shelter', s });
  for (const wl of world.walls) drawables.push({ y: wl.y, kind: 'wall', wl });
  for (const w of world.wolves) drawables.push({ y: w.y, kind: 'wolf', w });
  drawables.push({ y: world.player.y, kind: 'player' });
  drawables.sort((a, b) => a.y - b.y);

  for (const d of drawables) {
    if (d.kind === 'resource') {
      const r = d.r;
      const x = sx(r.x);
      const y = sy(r.y);
      if (x < -80 || x > CFG.VIEW_W + 80 || y < -100 || y > CFG.VIEW_H + 80) continue;
      if (r.kind === 'pine' && r.ready) drawPine(ctx, x, y, r.size, light, r.sway + t * 0.4);
      else if (r.kind === 'pine') {
        ctx.fillStyle = '#4a3226';
        ctx.fillRect(x - 3, y - 10, 6, 12);
      } else if (r.kind === 'rock') drawRock(ctx, x, y, r.size, light);
      else if (r.kind === 'berry') drawBerryBush(ctx, x, y, r.size, light, r.ready, t);
      else if (r.kind === 'fiber') drawFiber(ctx, x, y, r.size, light, t);
    } else if (d.kind === 'fire') {
      const f = d.f;
      if (f.lit) drawFire(ctx, sx(f.x), sy(f.y), f.fuel, t, light);
      else {
        ctx.fillStyle = '#6d7684';
        for (let i = 0; i < 7; i += 1) {
          const a = (i / 7) * TAU;
          ctx.beginPath();
          ctx.arc(sx(f.x) + Math.cos(a) * 20, sy(f.y) + Math.sin(a) * 13, 5, 0, TAU);
          ctx.fill();
        }
      }
    } else if (d.kind === 'shelter') {
      drawShelter(ctx, sx(d.s.x), sy(d.s.y), light);
    } else if (d.kind === 'wall') {
      drawWall(ctx, sx(d.wl.x), sy(d.wl.y), d.wl.angle, d.wl.hp, light);
    } else if (d.kind === 'wolf') {
      const w = d.w;
      const face = Math.atan2(world.player.y - w.y, world.player.x - w.x);
      drawWolf(ctx, sx(w.x), sy(w.y), face, w.phase, light);
    } else {
      drawPlayer(ctx, sx(world.player.x), sy(world.player.y), world, t);
    }
  }

  // Night falls over the world; firelight and the player stay readable.
  if (light > 0.05) {
    ctx.fillStyle = `rgba(6, 12, 26, ${0.45 * light})`;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of world.fires) {
      if (!f.lit) continue;
      const x = sx(f.x);
      const y = sy(f.y);
      const grad = ctx.createRadialGradient(x, y, 10, x, y, 250);
      grad.addColorStop(0, 'rgba(255, 170, 70, 0.34)');
      grad.addColorStop(1, 'rgba(255, 170, 70, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 250, 0, TAU);
      ctx.fill();
    }
    const px = sx(world.player.x);
    const py = sy(world.player.y);
    const pgrad = ctx.createRadialGradient(px, py, 8, px, py, 110);
    pgrad.addColorStop(0, 'rgba(180, 210, 255, 0.16)');
    pgrad.addColorStop(1, 'rgba(180, 210, 255, 0)');
    ctx.fillStyle = pgrad;
    ctx.beginPath();
    ctx.arc(px, py, 110, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Snowfall, in screen space so it covers the view evenly.
  ctx.fillStyle = `rgba(255, 255, 255, ${light > 0.5 ? 0.85 : 0.55})`;
  for (const f of world.flakes) {
    const x = sx(f.x);
    const y = sy(f.y);
    if (x < 0 || x > CFG.VIEW_W || y < 0 || y > CFG.VIEW_H) continue;
    ctx.beginPath();
    ctx.arc(x, y, f.size, 0, TAU);
    ctx.fill();
  }

  // Cold vignette at night.
  if (light > 0.3) {
    const vg = ctx.createRadialGradient(640, 360, 260, 640, 360, 720);
    vg.addColorStop(0, 'rgba(4, 8, 18, 0)');
    vg.addColorStop(1, `rgba(4, 8, 18, ${0.35 * light})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  }
  return cam;
}

function bar(ctx, x, y, w, h, value, color, label) {
  ctx.fillStyle = C.hudPanel;
  roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(0, w * clamp(value / 100, 0, 1)), h, 4);
  ctx.fill();
  // Label and number live inside the bar, so they never collide with the
  // next bar down.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + w - 6, y + h / 2 + 0.5);
  ctx.textBaseline = 'alphabetic';
}

export function drawHUD(ctx, world) {
  const p = world.player;
  const light = daylight(world);

  // Needs, top left.
  bar(ctx, 24, 24, 210, 15, p.health, C.barHealth, 'HEALTH');
  bar(ctx, 24, 62, 210, 15, p.hunger, C.barHunger, 'HUNGER');
  bar(ctx, 24, 100, 210, 15, p.warmth, C.barWarmth, 'WARMTH');

  // Day and clock, top right.
  ctx.fillStyle = C.hudPanel;
  roundRect(ctx, CFG.VIEW_W - 216, 16, 192, 64, 10);
  ctx.fill();
  ctx.fillStyle = C.hudText;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`DAY ${world.day}`, CFG.VIEW_W - 40, 44);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = C.hudMuted;
  ctx.fillText(`${clockText(world)}  ${light > 0.6 ? '☾ night' : light > 0.25 ? 'dusk' : '☀ day'}`, CFG.VIEW_W - 40, 66);

  // Inventory: six slots, bottom left. Four carry resources; the last two
  // are spare slots, drawn empty.
  const inv = world.inv;
  const slots = [
    { icon: '🪵', n: inv.wood, color: '#d8a06a' },
    { icon: '⬢', n: inv.stone, color: '#9aa5b1' },
    { icon: '●', n: inv.berry, color: '#e5484d' },
    { icon: '✿', n: inv.fiber, color: '#f4f7fa' },
    { icon: '', n: null, color: '' },
    { icon: '', n: null, color: '' },
  ];
  ctx.fillStyle = C.hudPanel;
  roundRect(ctx, 16, CFG.VIEW_H - 72, 348, 56, 10);
  ctx.fill();
  ctx.fillStyle = C.hudMuted;
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BACKPACK', 26, CFG.VIEW_H - 58);
  slots.forEach((s, i) => {
    const bx = 26 + i * 56;
    const by = CFG.VIEW_H - 52;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    roundRect(ctx, bx, by, 48, 36, 6);
    ctx.fill();
    if (s.n === null) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.setLineDash([3, 3]);
      roundRect(ctx, bx, by, 48, 36, 6);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = s.color;
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.icon, bx + 24, by + 16);
      ctx.fillStyle = C.hudText;
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(String(s.n), bx + 24, by + 32);
    }
  });

  // Score, bottom right.
  ctx.fillStyle = C.hudPanel;
  roundRect(ctx, CFG.VIEW_W - 236, CFG.VIEW_H - 64, 220, 48, 10);
  ctx.fill();
  ctx.fillStyle = C.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${score(world)}`, CFG.VIEW_W - 32, CFG.VIEW_H - 34);

  // Context hint, bottom centre.
  let hint = 'WASD move · E gather · Q eat berry · C campfire · V shelter · B wall · F feed fire';
  if (world.night && world.wolves.length > 0) hint = 'Wolves hunt at night — stay inside the firelight!';
  else if (world.night) hint = 'Night — keep warm by the fire or the lean-to';
  ctx.font = '13px sans-serif';
  const tw = ctx.measureText(hint).width;
  ctx.fillStyle = C.hudPanel;
  roundRect(ctx, CFG.VIEW_W / 2 - tw / 2 - 12, CFG.VIEW_H - 40, tw + 24, 26, 8);
  ctx.fill();
  ctx.fillStyle = C.hudMuted;
  ctx.textAlign = 'center';
  ctx.fillText(hint, CFG.VIEW_W / 2, CFG.VIEW_H - 22);

  // Danger warning: a red arrow at the screen edge for every wolf that is
  // off screen, so the threat reads before it arrives.
  const cam = cameraFor(world);
  for (const w of world.wolves) {
    const sx = w.x - cam.x;
    const sy = w.y - cam.y;
    if (sx >= -10 && sx <= CFG.VIEW_W + 10 && sy >= -10 && sy <= CFG.VIEW_H + 10) continue;
    const cx = clamp(sx, 30, CFG.VIEW_W - 30);
    const cy = clamp(sy, 30, CFG.VIEW_H - 30);
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e5484d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy - 14);
  }

  // Toast, fading.
  if (world.toastT > 0 && world.toast) {
    ctx.globalAlpha = clamp(world.toastT, 0, 1);
    ctx.font = 'bold 17px sans-serif';
    const tww = ctx.measureText(world.toast).width;
    ctx.fillStyle = C.hudPanel;
    roundRect(ctx, CFG.VIEW_W / 2 - tww / 2 - 12, 96, tww + 24, 32, 8);
    ctx.fill();
    ctx.fillStyle = C.hudText;
    ctx.textAlign = 'center';
    ctx.fillText(world.toast, CFG.VIEW_W / 2, 118);
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(5, 10, 22, 0.62)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  drawAurora(ctx, t, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2f7fc';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('AURORA DRIFT', CFG.VIEW_W / 2, 218);
  ctx.fillStyle = '#9fd8c9';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('— POLAR NIGHT SURVIVAL —', CFG.VIEW_W / 2, 258);
  ctx.fillStyle = C.hudText;
  ctx.font = '17px sans-serif';
  ctx.fillText('Gather by day. Light a fire before dark. The wolves come out at night.', CFG.VIEW_W / 2, 316);
  ctx.fillStyle = C.hudMuted;
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / arrows — move      Shift — sprint      E — gather / chop      Q — eat a berry', CFG.VIEW_W / 2, 356);
  ctx.fillText('C — campfire (4 wood, 2 stone)      V — lean-to (6 wood, 4 fiber)      B — wall (3 wood)', CFG.VIEW_W / 2, 382);
  ctx.fillText('F — feed the fire      P — pause      M — mute', CFG.VIEW_W / 2, 408);
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press ENTER or click to start', CFG.VIEW_W / 2, 480);
  ctx.globalAlpha = 1;
}

export function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2f7fc';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(world.overReason || 'THE NIGHT TOOK YOU', CFG.VIEW_W / 2, 250);
  ctx.fillStyle = C.hudMuted;
  ctx.font = '18px sans-serif';
  ctx.fillText(`You survived ${world.day - 1} ${world.day - 1 === 1 ? 'day' : 'days'} in the polar night`, CFG.VIEW_W / 2, 300);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`SCORE ${score(world)}`, CFG.VIEW_W / 2, 352);
  ctx.fillStyle = C.hudText;
  ctx.font = '16px sans-serif';
  ctx.fillText(`${world.gathered} gathered  ·  ${world.built} built  ·  ${world.bites} wolf bites`, CFG.VIEW_W / 2, 392);
  ctx.fillStyle = '#9db4cc';
  ctx.font = '15px sans-serif';
  ctx.fillText('Press R or ENTER to try again', CFG.VIEW_W / 2, 448);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 10, 22, 0.55)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2f7fc';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('PAUSED', CFG.VIEW_W / 2, 360);
  ctx.fillStyle = C.hudMuted;
  ctx.font = '16px sans-serif';
  ctx.fillText('Press P to keep going', CFG.VIEW_W / 2, 396);
}
