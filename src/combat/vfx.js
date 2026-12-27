export const WORLD_W = 450;
export const WORLD_H = 800;
export const ARENA_BOUNDS = { left: 26, right: 424, top: 112, bottom: 685 };

const MAX_PARTICLES = 160;
const MAX_FLOATS = 32;

function buildBackdropCanvas() {
  const c = document.createElement('canvas');
  c.width = WORLD_W; c.height = WORLD_H;
  const g = c.getContext('2d');

  const sky = g.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#0B0D14'); sky.addColorStop(0.38, '#141926');
  sky.addColorStop(0.72, '#0F131C'); sky.addColorStop(1, '#090B10');
  g.fillStyle = sky; g.fillRect(0, 0, WORLD_W, WORLD_H);

  const moon = g.createRadialGradient(225, 190, 12, 225, 190, 170);
  moon.addColorStop(0, 'rgba(237,230,214,0.18)'); moon.addColorStop(0.35, 'rgba(76,224,198,0.06)');
  moon.addColorStop(1, 'rgba(11,13,18,0)');
  g.fillStyle = moon; g.fillRect(0, 0, WORLD_W, WORLD_H);

  const layers = [
    { y: 260, amp: 55, color: 'rgba(10,12,18,0.55)', seed: 1.2 },
    { y: 345, amp: 42, color: 'rgba(7,9,14,0.72)', seed: 2.7 },
    { y: 590, amp: 32, color: 'rgba(6,8,12,0.65)', seed: 4.1 }
  ];
  for (const l of layers) {
    g.beginPath(); g.moveTo(0, WORLD_H);
    for (let x = 0; x <= WORLD_W; x += 18) {
      const h = Math.sin(x * 0.015 + l.seed) * l.amp + Math.cos(x * 0.031 - l.seed) * (l.amp * 0.42);
      g.lineTo(x, l.y - Math.abs(h));
    }
    g.lineTo(WORLD_W, WORLD_H); g.closePath();
    g.fillStyle = l.color; g.fill();
  }

  g.save(); g.translate(WORLD_W / 2, 410);
  const fg = g.createRadialGradient(0, 0, 20, 0, 0, 220);
  fg.addColorStop(0, 'rgba(232,194,106,0.06)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fg; g.beginPath(); g.arc(0, 0, 220, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(232,194,106,0.09)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(0, 0, 152, 0, Math.PI * 2); g.stroke();
  g.setLineDash([8, 10]); g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.stroke();
  g.restore();

  g.fillStyle = 'rgba(237,230,214,0.018)';
  for (let i = 0; i < 65; i += 1) g.fillRect((i * 71) % WORLD_W, (i * 113) % WORLD_H, 1.2, 26 + (i % 34));

  const { left, top, right, bottom } = ARENA_BOUNDS;
  g.strokeStyle = 'rgba(232,194,106,0.13)'; g.lineWidth = 1;
  g.strokeRect(left, top, right - left, bottom - top);
  return c;
}

export function createVfxRenderer() {
  const backdrop = buildBackdropCanvas();
  const particles = [], floats = [];
  const motes = Array.from({ length: 24 }, (_, i) => ({
    x: (i * 37) % WORLD_W, y: (i * 89) % WORLD_H,
    vy: 14 + (i % 5) * 6, vx: -4 + (i % 3) * 4, r: 1 + (i % 3) * 0.65, a: 0.12 + (i % 4) * 0.05
  }));
  let banner = null;
  let shake = { power: 0, time: 0, duration: 0.01 };
  let flash = { color: '#fff', alpha: 0, time: 0, duration: 0.01 };

  function resize(canvas, width, height) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
  }
  function reset() { particles.length = 0; floats.length = 0; banner = null; shake.time = 0; flash.time = 0; }

  function addParticles(x, y, count, color, speed = 130, size = 3.2, life = 0.45) {
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = Math.random() * Math.PI * 2, spd = speed * (0.35 + Math.random() * 0.85);
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: size * (0.6 + Math.random() * 0.7), color, life, maxLife: life });
    }
  }
  function addFloatText(x, y, text, color = '#EDE6D6', scale = 1) {
    if (floats.length >= MAX_FLOATS) floats.shift();
    floats.push({ x, y, text, color, scale, life: 0.65, maxLife: 0.65, vy: -46 });
  }
  function addCalligraphy(text, color = '#E8C26A', duration = 1.05) { banner = { text, color, time: duration, duration }; }
  function addShake(power = 6, duration = 0.18) {
    if (power >= shake.power || shake.time <= 0) shake = { power, time: duration, duration };
  }
  function addScreenFlash(color = '#E8C26A', alpha = 0.25, duration = 0.18) { flash = { color, alpha, time: duration, duration }; }

  function update(dt) {
    for (const m of motes) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.y > WORLD_H + 8) { m.y = -8; m.x = Math.random() * WORLD_W; }
      if (m.x < -8) m.x = WORLD_W + 8; else if (m.x > WORLD_W + 8) m.x = -8;
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i]; p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i]; f.life -= dt;
      if (f.life <= 0) { floats.splice(i, 1); continue; }
      f.y += f.vy * dt; f.vy *= 0.92;
    }
    if (banner && (banner.time -= dt) <= 0) banner = null;
    if (shake.time > 0) shake.time = Math.max(0, shake.time - dt);
    if (flash.time > 0) flash.time = Math.max(0, flash.time - dt);
  }

  function drawPlayer(ctx, p, t) {
    const aura = p.daoStyle === 'qinglian' ? '#4CE0C6' : p.daoStyle === 'chisha' ? '#FF4D4F' : '#E8C26A';
    for (let i = 0; i < p.swordCount; i += 1) {
      const a = t * 3.1 + (i * Math.PI * 2) / p.swordCount;
      ctx.save(); ctx.translate(p.x + Math.cos(a) * 28, p.y + Math.sin(a) * 28); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = aura; ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(3, 4); ctx.lineTo(0, 8); ctx.lineTo(-3, 4);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.strokeStyle = p.hitFlash > 0 ? '#FFFFFF' : aura;
    ctx.globalAlpha = p.invuln > 0 ? 0.55 + Math.sin(t * 36) * 0.25 : 0.45;
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = p.hitFlash > 0 ? '#FFFFFF' : '#EDE6D6';
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(11, 12); ctx.lineTo(0, 8); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0F141F'; ctx.beginPath(); ctx.arc(0, -6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawEnemy(ctx, e, t) {
    ctx.save(); ctx.translate(e.x, e.y);
    const fl = e.hitFlash > 0;
    if (e.isBoss) {
      ctx.fillStyle = 'rgba(255,77,79,0.16)';
      ctx.beginPath(); ctx.arc(0, 0, e.radius + 10 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fl ? '#FFFFFF' : '#181C26'; ctx.strokeStyle = fl ? '#FFFFFF' : '#E8C26A'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(24, -34); ctx.lineTo(30, 30); ctx.lineTo(-30, 30); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = fl ? '#EDE6D6' : '#FF4D4F'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 18); ctx.moveTo(-12, -8); ctx.lineTo(12, -8); ctx.moveTo(-9, 6); ctx.lineTo(9, 6); ctx.stroke();
    } else if (e.type === 'ink_archer') {
      ctx.fillStyle = fl ? '#FFFFFF' : '#1A172B'; ctx.strokeStyle = '#9B6BFF'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -e.radius); ctx.lineTo(e.radius, 0); ctx.lineTo(0, e.radius); ctx.lineTo(-e.radius, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9B6BFF'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = fl ? '#FFFFFF' : '#1C2230'; ctx.strokeStyle = '#FF4D4F'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF4D4F'; ctx.beginPath(); ctx.arc(-4.5, -2, 2.2, 0, Math.PI * 2); ctx.arc(4.5, -2, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function render(ctx, view) {
    ctx.save();
    ctx.setTransform(ctx.canvas.width / WORLD_W, 0, 0, ctx.canvas.height / WORLD_H, 0, 0);
    if (shake.time > 0) {
      const mag = shake.power * (shake.time / shake.duration);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }
    ctx.drawImage(backdrop, 0, 0);

    for (const m of motes) {
      ctx.fillStyle = `rgba(200,210,228,${m.a})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    }
    if (view.timeScale < 0.6) {
      ctx.fillStyle = 'rgba(20,26,56,0.34)'; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.strokeStyle = 'rgba(76,224,198,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);
    }

    for (const tg of view.telegraphs) {
      const p = 1 - Math.max(0, tg.time / tg.duration);
      ctx.save();
      if (tg.kind === 'line') {
        ctx.strokeStyle = `rgba(255,77,79,${0.3 + p * 0.55})`; ctx.lineWidth = tg.width;
        ctx.beginPath(); ctx.moveTo(tg.x1, tg.y1); ctx.lineTo(tg.x2, tg.y2); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(255,77,79,${0.08 + p * 0.22})`; ctx.strokeStyle = `rgba(255,77,79,${0.4 + p * 0.5})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.radius * p, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    for (const ai of view.afterimages) {
      ctx.save(); ctx.globalAlpha = (ai.life / ai.maxLife) * 0.45; ctx.fillStyle = ai.color;
      ctx.beginPath(); ctx.arc(ai.x, ai.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (const e of view.enemies) drawEnemy(ctx, e, view.time);
    for (const o of view.enemyOrbs) {
      ctx.fillStyle = o.color || '#FF4D4F'; ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFE4E4'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (const b of view.swords) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.strokeStyle = b.color; ctx.globalAlpha = 0.45; ctx.lineWidth = b.big ? 4 : 2.5;
      ctx.beginPath(); ctx.moveTo(b.big ? -28 : -18, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = b.big ? '#FFF3C4' : '#EDE6D6';
      ctx.beginPath(); ctx.moveTo(b.big ? 13 : 9, 0); ctx.lineTo(-5, -3.5); ctx.lineTo(-3, 0); ctx.lineTo(-5, 3.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (view.player) drawPlayer(ctx, view.player, view.time);

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'center';
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `700 ${Math.round(14 * f.scale)}px sans-serif`;
      ctx.fillStyle = '#07080C'; ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    if (banner) {
      const k = banner.time / banner.duration;
      const alpha = k > 0.8 ? (1 - k) / 0.2 : Math.min(1, k * 1.6);
      const chars = [...banner.text], step = chars.length > 2 ? 54 : 68;
      const startY = 365 - ((chars.length - 1) * step) / 2;
      ctx.save(); ctx.globalAlpha = alpha * 0.92; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${chars.length > 2 ? 48 : 74}px "STKaiti","KaiTi","Songti SC",serif`;
      chars.forEach((ch, idx) => {
        const y = startY + idx * step;
        ctx.fillStyle = 'rgba(0,0,0,0.58)'; ctx.fillText(ch, WORLD_W / 2 + 3, y + 3);
        ctx.fillStyle = banner.color; ctx.fillText(ch, WORLD_W / 2, y);
      });
      ctx.restore();
    }
    if (flash.time > 0) {
      ctx.fillStyle = flash.color; ctx.globalAlpha = flash.alpha * (flash.time / flash.duration);
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
    ctx.restore();
  }

  return { resize, reset, update, addParticles, addFloatText, addCalligraphy, addShake, addScreenFlash, render };
}
