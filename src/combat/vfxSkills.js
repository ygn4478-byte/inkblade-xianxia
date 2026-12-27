const TRIGRAMS = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];

export function drawBaguaArrays(ctx, arrays, time) {
  for (const arr of arrays) {
    const fade = Math.min(1, arr.life * 2.2) * Math.min(1, (arr.maxLife - arr.life + 0.1) * 4);
    ctx.save();
    ctx.translate(arr.x, arr.y);
    ctx.globalAlpha = 0.78 * fade;

    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, arr.radius);
    grad.addColorStop(0, 'rgba(76,224,198,0.18)');
    grad.addColorStop(0.68, 'rgba(76,224,198,0.09)');
    grad.addColorStop(1, 'rgba(232,194,106,0.22)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, arr.radius, 0, Math.PI * 2);
    ctx.fill();

    // Outer jade ring
    ctx.rotate(arr.rot);
    ctx.strokeStyle = '#4CE0C6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, arr.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#E8C26A';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, arr.radius - 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 8 trigrams around rim
    ctx.fillStyle = '#E8C26A';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI * 2 * i) / 8;
      ctx.save();
      ctx.rotate(ang);
      ctx.translate(0, -(arr.radius - 26));
      ctx.fillText(TRIGRAMS[i], 0, 0);
      ctx.restore();
    }

    // Counter-rotating inner octagon + Taiji pulse
    ctx.rotate(-arr.rot * 2.2);
    const pulse = 1 + Math.sin(time * 7) * 0.06;
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = 'rgba(76,224,198,0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8;
      const px = Math.cos(a) * 52;
      const py = Math.sin(a) * 52;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner Yin-Yang motif
    ctx.fillStyle = 'rgba(237,230,214,0.22)';
    ctx.beginPath(); ctx.arc(0, 0, 26, -Math.PI / 2, Math.PI / 2); ctx.fill();
    ctx.fillStyle = 'rgba(11,13,18,0.45)';
    ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI / 2, Math.PI * 1.5); ctx.fill();
    ctx.fillStyle = '#4CE0C6';
    ctx.beginPath(); ctx.arc(0, -13, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E8C26A';
    ctx.beginPath(); ctx.arc(0, 13, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function drawLightningBolts(ctx, bolts) {
  for (const b of bolts) {
    const k = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = k;
    const pts = [{ x: b.x + Math.sin(b.seed) * 28, y: 0 }];
    const segs = 10;
    for (let i = 1; i < segs; i += 1) {
      const t = i / segs;
      pts.push({
        x: b.x + Math.sin(b.seed + i * 3.7) * (1 - t) * 26 + Math.cos(b.seed + i * 7.1) * 14,
        y: b.y * t
      });
    }
    pts.push({ x: b.x, y: b.y });

    // Outer glow
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 10 * k + 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Inner bright white core
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * k + 1;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Ground scorch ring
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * (1 - k * 0.45), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCastSigils(ctx, sigils) {
  for (const s of sigils) {
    const k = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.globalAlpha = k * 0.85;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * (1.25 - k * 0.35), Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 0.72, Math.PI * 0.92, Math.PI * 2.08);
    ctx.stroke();
    for (let i = 0; i < 9; i += 1) {
      const a = Math.PI * 0.9 + (i / 8) * Math.PI * 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s.radius * 0.55, Math.sin(a) * s.radius * 0.55);
      ctx.lineTo(Math.cos(a) * s.radius * 1.15, Math.sin(a) * s.radius * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawInkBombs(ctx, bombs) {
  for (const b of bombs) {
    const p = 1 - Math.max(0, b.timer / b.duration);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = `rgba(255,77,79,${0.08 + p * 0.22})`;
    ctx.beginPath(); ctx.arc(0, 0, b.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FF6B6B';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, b.radius * (1 - p * 0.65), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#0F111A';
    ctx.strokeStyle = '#FF4D4F';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 12 + Math.sin(p * 18) * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF6B6B';
    ctx.font = '700 12px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('印', 0, 1);
    ctx.restore();
  }
}

export function drawShockwaves(ctx, waves) {
  for (const w of waves) {
    const k = Math.max(0, w.life / w.maxLife);
    ctx.save();
    ctx.globalAlpha = k * 0.85;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 6 * k + 1.5;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w.x, w.y, Math.max(1, w.radius - 6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBossHazards(ctx, view) {
  // Ink-lotus ground traps
  for (const tr of view.traps || []) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    if (tr.timer > 0) {
      const p = 1 - Math.max(0, tr.timer / tr.duration);
      ctx.fillStyle = `rgba(76,224,198,${0.06 + p * 0.16})`;
      ctx.strokeStyle = `rgba(255,77,79,${0.4 + p * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, tr.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, tr.radius * p, 0, Math.PI * 2); ctx.stroke();
    } else {
      const k = Math.max(0, tr.bloomLife / 0.42);
      ctx.globalAlpha = k;
      ctx.fillStyle = '#FF4D4F';
      for (let i = 0; i < 6; i += 1) {
        ctx.save(); ctx.rotate((Math.PI * 2 * i) / 6);
        ctx.beginPath(); ctx.ellipse(0, -tr.radius * 0.45, 9, tr.radius * 0.48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  // Sky-thunder targeted zones
  for (const z of view.skyZones || []) {
    const p = 1 - Math.max(0, z.timer / z.duration);
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.fillStyle = `rgba(232,194,106,${0.06 + p * 0.2})`;
    ctx.strokeStyle = `rgba(232,194,106,${0.45 + p * 0.55})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#9B6BFF';
    ctx.beginPath(); ctx.arc(0, 0, z.radius * (1 - p * 0.72), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Rotating rune beams
  for (const bm of view.beams || []) {
    if (!bm.owner || bm.owner.hp <= 0) continue;
    const x2 = bm.owner.x + Math.cos(bm.angle) * bm.len;
    const y2 = bm.owner.y + Math.sin(bm.angle) * bm.len;
    ctx.save();
    if (bm.warn > 0) {
      ctx.strokeStyle = 'rgba(232,194,106,0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(bm.owner.x, bm.owner.y); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = bm.width;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(bm.owner.x, bm.owner.y); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = '#FFF9E6';
      ctx.lineWidth = bm.width * 0.36;
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(bm.owner.x, bm.owner.y); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }
  // Twin phantom demon clones
  for (const cl of view.clones || []) {
    ctx.save();
    if (cl.warn > 0) {
      ctx.strokeStyle = cl.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(cl.x, cl.y); ctx.lineTo(cl.x + cl.vx * 1.1, cl.y + cl.vy * 1.1); ctx.stroke();
    } else {
      ctx.translate(cl.x, cl.y);
      ctx.fillStyle = cl.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(18, 0); ctx.lineTo(0, 22); ctx.lineTo(-18, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawBossShield(ctx, boss, time) {
  if (!boss || !boss.shield || boss.shield <= 0) return;
  const r = boss.radius + 22;
  const ratio = boss.shield / Math.max(1, boss.maxShield || 520);
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.rotate(time * 0.7);
  ctx.fillStyle = `rgba(232,194,106,${0.08 + ratio * 0.14})`;
  ctx.strokeStyle = ratio < 0.35 ? '#FF6B6B' : '#E8C26A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI * 2 * i) / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.rotate(-time * 1.3);
  ctx.strokeStyle = 'rgba(76,224,198,0.65)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, 0, Math.PI * 2 * ratio);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
