export function buildBackdropCanvas(actIndex, WORLD_W, WORLD_H, ARENA_BOUNDS) {
  const c = document.createElement('canvas');
  c.width = WORLD_W; c.height = WORLD_H;
  const g = c.getContext('2d');

  const palettes = [
    ['#0B0D14', '#141926', '#0F131C', '#090B10', 'rgba(232,194,106,0.12)'],
    ['#081414', '#102424', '#0B1A19', '#060E0D', 'rgba(76,224,198,0.14)'],
    ['#090C1C', '#161B38', '#10152B', '#070A16', 'rgba(179,136,255,0.15)'],
    ['#120C1F', '#22173B', '#18102C', '#0B0714', 'rgba(232,194,106,0.18)']
  ];
  const pal = palettes[actIndex] || palettes[0];
  const sky = g.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, pal[0]); sky.addColorStop(0.38, pal[1]);
  sky.addColorStop(0.72, pal[2]); sky.addColorStop(1, pal[3]);
  g.fillStyle = sky; g.fillRect(0, 0, WORLD_W, WORLD_H);

  const moonColor = actIndex === 1 ? 'rgba(76,224,198,0.15)'
    : actIndex === 2 ? 'rgba(179,136,255,0.18)'
    : actIndex === 3 ? 'rgba(232,194,106,0.2)' : 'rgba(237,230,214,0.18)';
  const moon = g.createRadialGradient(225, 190, 12, 225, 190, 180);
  moon.addColorStop(0, moonColor); moon.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = moon; g.fillRect(0, 0, WORLD_W, WORLD_H);

  const layers = [
    { y: 265, amp: 52, color: 'rgba(10,12,18,0.5)', seed: 1.2 + actIndex },
    { y: 350, amp: 40, color: 'rgba(7,9,14,0.68)', seed: 2.7 + actIndex },
    { y: 600, amp: 30, color: 'rgba(6,8,12,0.6)', seed: 4.1 + actIndex }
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

  if (actIndex === 0) {
    g.fillStyle = 'rgba(20,24,34,0.75)'; g.fillRect(204, 156, 42, 86);
    g.fillStyle = 'rgba(255,77,79,0.22)'; g.fillRect(223, 174, 3, 52);
    g.fillStyle = 'rgba(237,230,214,0.028)';
    for (let i = 0; i < 72; i += 1) g.fillRect((i * 71) % WORLD_W, (i * 113) % WORLD_H, 1.2, 28 + (i % 34));
  } else if (actIndex === 1) {
    for (let i = 0; i < 10; i += 1) {
      const bx = i < 5 ? 12 + i * 22 : WORLD_W - 18 - (i - 5) * 22;
      g.fillStyle = 'rgba(18,46,42,0.58)'; g.fillRect(bx, 0, 5 + (i % 3) * 2, WORLD_H);
      g.fillStyle = 'rgba(76,224,198,0.08)';
      for (let y = 80; y < WORLD_H; y += 90) g.fillRect(bx - 1, y, 9, 2);
    }
    for (let i = 0; i < 6; i += 1) {
      const lx = 58 + i * 68; const ly = 165 + (i % 3) * 48;
      const lg = g.createRadialGradient(lx, ly, 2, lx, ly, 34);
      lg.addColorStop(0, 'rgba(76,224,198,0.34)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, 34, 0, Math.PI * 2); g.fill();
    }
  } else if (actIndex === 2) {
    g.fillStyle = 'rgba(179,136,255,0.07)';
    for (let y = 370; y < WORLD_H; y += 22) {
      const w = 120 + ((y * 17) % 190);
      g.fillRect((WORLD_W - w) / 2, y, w, 1.5);
    }
    g.strokeStyle = 'rgba(237,230,214,0.16)'; g.lineWidth = 2;
    g.beginPath(); g.arc(225, 190, 40, 0.3, Math.PI * 1.8); g.stroke();
  } else {
    g.strokeStyle = 'rgba(232,194,106,0.16)'; g.lineWidth = 1.6;
    for (const r of [120, 170, 215]) { g.beginPath(); g.arc(WORLD_W / 2, 410, r, 0, Math.PI * 2); g.stroke(); }
    for (let i = 0; i < 4; i += 1) {
      const px = i % 2 === 0 ? 48 : WORLD_W - 64;
      const py = i < 2 ? 170 : 560;
      g.fillStyle = 'rgba(38,28,64,0.72)'; g.fillRect(px, py, 16, 70);
      g.fillStyle = 'rgba(232,194,106,0.22)'; g.fillRect(px + 2, py, 12, 4);
    }
  }

  g.save(); g.translate(WORLD_W / 2, 410);
  g.strokeStyle = pal[4]; g.lineWidth = 1.2;
  g.beginPath(); g.arc(0, 0, 152, 0, Math.PI * 2); g.stroke();
  g.setLineDash([8, 10]); g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.stroke();
  g.restore();

  const { left, top, right, bottom } = ARENA_BOUNDS;
  g.strokeStyle = pal[4]; g.lineWidth = 1;
  g.strokeRect(left, top, right - left, bottom - top);
  return c;
}

export function drawPlayer(ctx, p, t) {
  const aura = p.daoStyle === 'qinglian' ? '#4CE0C6' : p.daoStyle === 'chisha' ? '#FF4D4F' : '#E8C26A';
  for (let i = 0; i < p.swordCount; i += 1) {
    const a = t * 3.2 + (i * Math.PI * 2) / p.swordCount;
    ctx.save(); ctx.translate(p.x + Math.cos(a) * 29, p.y + Math.sin(a) * 29); ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = aura; ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(3, 4); ctx.lineTo(0, 8); ctx.lineTo(-3, 4);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.strokeStyle = p.hitFlash > 0 ? '#FFFFFF' : aura;
  ctx.globalAlpha = p.invuln > 0 ? 0.55 + Math.sin(t * 36) * 0.25 : 0.48;
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = p.hitFlash > 0 ? '#FFFFFF' : '#EDE6D6';
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(11, 12); ctx.lineTo(0, 8); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0F141F'; ctx.beginPath(); ctx.arc(0, -6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -6, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawEnemy(ctx, e, t) {
  ctx.save(); ctx.translate(e.x, e.y);
  const fl = e.hitFlash > 0;
  if (e.isBoss) {
    ctx.fillStyle = e.stunnedTimer > 0 ? 'rgba(76,224,198,0.2)' : 'rgba(255,77,79,0.14)';
    ctx.beginPath(); ctx.arc(0, 0, e.radius + 11 + Math.sin(t * 4.5) * 2, 0, Math.PI * 2); ctx.fill();
    if (e.type === 'willow_demon') {
      ctx.fillStyle = fl ? '#FFFFFF' : '#132829'; ctx.strokeStyle = '#4CE0C6'; ctx.lineWidth = 2.2;
      for (let i = -1; i <= 1; i += 2) {
        ctx.beginPath(); ctx.ellipse(i * 22, 6, 12, 24, i * 0.45 + Math.sin(t * 3) * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, -6, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF6B9E'; ctx.beginPath(); ctx.arc(0, -6, 6, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === 'heart_demon') {
      ctx.fillStyle = fl ? '#FFFFFF' : '#1F1536'; ctx.strokeStyle = '#B388FF'; ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(24, 0); ctx.lineTo(0, 32); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#EDE6D6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-28, -16); ctx.lineTo(28, 16); ctx.moveTo(28, -16); ctx.lineTo(-28, 16); ctx.stroke();
    } else if (e.type === 'heaven_arbiter') {
      ctx.save(); ctx.rotate(t * 0.8); ctx.strokeStyle = '#E8C26A'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.fillStyle = '#E8C26A'; ctx.fillRect(Math.cos(a) * (e.radius + 6) - 3, Math.sin(a) * (e.radius + 6) - 6, 6, 12);
      }
      ctx.restore();
      ctx.fillStyle = fl ? '#FFFFFF' : '#241B3E'; ctx.strokeStyle = '#E8C26A'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(26, -6); ctx.lineTo(18, 30); ctx.lineTo(-18, 30); ctx.lineTo(-26, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E8C26A'; ctx.beginPath(); ctx.arc(0, -4, 7, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = fl ? '#FFFFFF' : '#181C26'; ctx.strokeStyle = fl ? '#FFFFFF' : '#E8C26A'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(24, -34); ctx.lineTo(30, 30); ctx.lineTo(-30, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = fl ? '#EDE6D6' : '#FF4D4F'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 18); ctx.moveTo(-12, -8); ctx.lineTo(12, -8); ctx.moveTo(-9, 6); ctx.lineTo(9, 6); ctx.stroke();
    }
    if (e.stunnedTimer > 0) {
      ctx.strokeStyle = '#4CE0C6'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(0, -e.radius - 10, 14, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
  } else if (e.type === 'ink_archer' || e.type === 'bone_lantern') {
    ctx.fillStyle = fl ? '#FFFFFF' : e.color; ctx.strokeStyle = e.accent; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -e.radius); ctx.lineTo(e.radius, 0); ctx.lineTo(0, e.radius); ctx.lineTo(-e.radius, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = e.accent; ctx.beginPath(); ctx.arc(0, 0, e.type === 'bone_lantern' ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'bamboo_wisp' || e.type === 'mirror_blade') {
    ctx.fillStyle = fl ? '#FFFFFF' : e.color; ctx.strokeStyle = e.accent; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -e.radius - 2); ctx.lineTo(e.radius * 0.85, e.radius * 0.65); ctx.lineTo(0, e.radius * 0.25); ctx.lineTo(-e.radius * 0.85, e.radius * 0.65); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = e.accent; ctx.beginPath(); ctx.arc(0, -2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'thunder_guard') {
    ctx.fillStyle = fl ? '#FFFFFF' : e.color; ctx.strokeStyle = '#E8C26A'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6;
      if (i === 0) ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
      else ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9B6BFF'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = fl ? '#FFFFFF' : '#1C2230'; ctx.strokeStyle = '#FF4D4F'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF4D4F'; ctx.beginPath(); ctx.arc(-4.5, -2, 2.2, 0, Math.PI * 2); ctx.arc(4.5, -2, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  if (e.stunTimer > 0 && !e.isBoss) { ctx.strokeStyle = '#9B6BFF'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
