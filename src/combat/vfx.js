import {
  drawBaguaArrays, drawBossHazards, drawBossShield, drawCastSigils,
  drawInkBombs, drawLightningBolts, drawShockwaves
} from './vfxSkills.js';
import { buildBackdropCanvas, drawEnemy, drawPlayer } from './vfxActors.js';

export const WORLD_W = 450;
export const WORLD_H = 800;
export const ARENA_BOUNDS = { left: 26, right: 424, top: 112, bottom: 685 };

const MAX_PARTICLES = 200;
const MAX_FLOATS = 36;

export function createVfxRenderer() {
  const backdrops = {};
  const getBackdrop = (idx) => {
    const k = Math.max(0, Math.min(3, idx || 0));
    if (!backdrops[k]) backdrops[k] = buildBackdropCanvas(k, WORLD_W, WORLD_H, ARENA_BOUNDS);
    return backdrops[k];
  };
  const particles = [];
  const floats = [];
  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 37) % WORLD_W,
    y: (i * 89) % WORLD_H,
    vy: 14 + (i % 5) * 6,
    vx: -4 + (i % 3) * 4,
    r: 1 + (i % 3) * 0.65,
    a: 0.14 + (i % 4) * 0.05
  }));
  let banner = null;
  let shake = { power: 0, time: 0, duration: 0.01 };
  let flash = { color: '#fff', alpha: 0, time: 0, duration: 0.01 };

  function resize(canvas, width, height) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
  }

  function reset() {
    particles.length = 0;
    floats.length = 0;
    banner = null;
    shake.time = 0;
    flash.time = 0;
  }

  function addParticles(x, y, count, color, speed = 130, size = 3.2, life = 0.45) {
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: size * (0.6 + Math.random() * 0.7), color, life, maxLife: life
      });
    }
  }

  function addFloatText(x, y, text, color = '#EDE6D6', scale = 1) {
    if (floats.length >= MAX_FLOATS) floats.shift();
    floats.push({ x, y, text, color, scale, life: 0.68, maxLife: 0.68, vy: -48 });
  }

  function addCalligraphy(text, color = '#E8C26A', duration = 1.05) {
    banner = { text, color, time: duration, duration };
  }

  function addShake(power = 6, duration = 0.18) {
    if (power >= shake.power || shake.time <= 0) shake = { power, time: duration, duration };
  }

  function addScreenFlash(color = '#E8C26A', alpha = 0.25, duration = 0.18) {
    flash = { color, alpha, time: duration, duration };
  }

  function update(dt) {
    for (const m of motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y > WORLD_H + 8) { m.y = -8; m.x = Math.random() * WORLD_W; }
      if (m.x < -8) m.x = WORLD_W + 8;
      else if (m.x > WORLD_W + 8) m.x = -8;
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.life -= dt;
      if (f.life <= 0) { floats.splice(i, 1); continue; }
      f.y += f.vy * dt; f.vy *= 0.92;
    }
    if (banner && (banner.time -= dt) <= 0) banner = null;
    if (shake.time > 0) shake.time = Math.max(0, shake.time - dt);
    if (flash.time > 0) flash.time = Math.max(0, flash.time - dt);
  }

  function render(ctx, view) {
    ctx.save();
    ctx.setTransform(ctx.canvas.width / WORLD_W, 0, 0, ctx.canvas.height / WORLD_H, 0, 0);
    if (shake.time > 0) {
      const mag = shake.power * (shake.time / shake.duration);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }
    ctx.drawImage(getBackdrop(view.actIndex), 0, 0);

    const moteColor = view.actIndex === 1 ? 'rgba(76,224,198,'
      : view.actIndex === 3 ? 'rgba(232,194,106,' : 'rgba(200,210,228,';
    for (const m of motes) {
      ctx.fillStyle = `${moteColor}${m.a})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    }

    if (view.timeScale < 0.6) {
      const vig = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, 110, WORLD_W / 2, WORLD_H / 2, 460);
      vig.addColorStop(0, 'rgba(18,22,48,0.18)');
      vig.addColorStop(1, 'rgba(8,10,24,0.62)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.strokeStyle = 'rgba(76,224,198,0.22)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i += 1) {
        const a = (Math.PI * 2 * i) / 12 + view.time * 0.4;
        ctx.beginPath();
        ctx.moveTo(WORLD_W / 2 + Math.cos(a) * 190, WORLD_H / 2 + Math.sin(a) * 190);
        ctx.lineTo(WORLD_W / 2 + Math.cos(a) * 420, WORLD_H / 2 + Math.sin(a) * 420);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(76,224,198,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);
    }

    drawBaguaArrays(ctx, view.baguaArrays || [], view.time);
    drawInkBombs(ctx, view.inkBombs || []);
    drawBossHazards(ctx, view);

    for (const tg of view.telegraphs) {
      const p = 1 - Math.max(0, tg.time / tg.duration);
      ctx.save();
      if (tg.kind === 'line') {
        ctx.strokeStyle = `rgba(255,77,79,${0.3 + p * 0.55})`;
        ctx.lineWidth = tg.width;
        ctx.beginPath(); ctx.moveTo(tg.x1, tg.y1); ctx.lineTo(tg.x2, tg.y2); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(255,77,79,${0.08 + p * 0.22})`;
        ctx.strokeStyle = `rgba(255,77,79,${0.4 + p * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.radius * p, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    for (const ai of view.afterimages) {
      ctx.save();
      ctx.globalAlpha = (ai.life / ai.maxLife) * 0.45;
      ctx.fillStyle = ai.color;
      ctx.beginPath(); ctx.arc(ai.x, ai.y, ai.r || 14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    drawCastSigils(ctx, view.castSigils || []);
    for (const e of view.enemies) {
      drawEnemy(ctx, e, view.time);
      if (e.isBoss) drawBossShield(ctx, e, view.time);
    }
    for (const o of view.enemyOrbs) {
      ctx.fillStyle = o.color || '#FF4D4F';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFE4E4'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (const b of view.swords) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = b.big ? 4 : 2.5;
      ctx.beginPath(); ctx.moveTo(b.big ? -28 : -18, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = b.big ? '#FFF3C4' : '#EDE6D6';
      ctx.beginPath();
      ctx.moveTo(b.big ? 13 : 9, 0); ctx.lineTo(-5, -3.5); ctx.lineTo(-3, 0); ctx.lineTo(-5, 3.5);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (view.player) drawPlayer(ctx, view.player, view.time);

    drawShockwaves(ctx, view.shockwaves || []);
    drawLightningBolts(ctx, view.lightningBolts || []);

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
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
      const chars = [...banner.text];
      const step = chars.length > 2 ? 54 : 68;
      const startY = 365 - ((chars.length - 1) * step) / 2;
      ctx.save();
      ctx.globalAlpha = alpha * 0.94;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${chars.length > 2 ? 46 : 74}px "STKaiti","KaiTi","Songti SC",serif`;
      chars.forEach((ch, idx) => {
        const y = startY + idx * step;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(ch, WORLD_W / 2 + 3, y + 3);
        ctx.fillStyle = banner.color; ctx.fillText(ch, WORLD_W / 2, y);
      });
      const sx = WORLD_W / 2 + (chars.length > 2 ? 40 : 48);
      const sy = startY + (chars.length - 1) * step + 10;
      ctx.fillStyle = '#C93636'; ctx.fillRect(sx - 11, sy - 11, 22, 22);
      ctx.strokeStyle = '#FFD7D7'; ctx.lineWidth = 1.2; ctx.strokeRect(sx - 9, sy - 9, 18, 18);
      ctx.fillStyle = '#FFEFE0'; ctx.font = '700 12px serif'; ctx.fillText('印', sx, sy + 1);
      ctx.restore();
    }
    if (flash.time > 0) {
      ctx.fillStyle = flash.color;
      ctx.globalAlpha = flash.alpha * (flash.time / flash.duration);
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
    ctx.restore();
  }

  return { resize, reset, update, addParticles, addFloatText, addCalligraphy, addShake, addScreenFlash, render };
}
