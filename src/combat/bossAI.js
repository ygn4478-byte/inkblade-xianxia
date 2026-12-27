import { ARENA_BOUNDS, WORLD_W } from './vfx.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

function fireOrb(x, y, ang, speed, damage, color, life, ctx, radius = 7.5) {
  ctx.enemyOrbs.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, radius, damage, color, life });
}

function enterPhase(boss, nextPhase, ctx) {
  if (nextPhase <= boss.phase || nextPhase > (boss.maxPhases || 2)) return;
  boss.phase = nextPhase; boss.bossPhase = 'idle'; boss.bossTimer = 0.85; boss.activeTelegraph = null;
  ctx.telegraphs = ctx.telegraphs.filter((tg) => tg.owner !== boss);
  ctx.hitstop = 0.09; ctx.vfx.addShake(11, 0.3);
  ctx.vfx.addParticles(boss.x, boss.y, 28, boss.accent || '#FF4D4F', 230, 4.2, 0.55);
  ctx.shockwaves.push({ x: boss.x, y: boss.y, radius: boss.radius, maxRadius: 210, speed: 460, color: boss.accent || '#FF4D4F', dmg: 0, hits: new Set(), life: 0.45, maxLife: 0.45 });
  ctx.audio?.playBossPhase?.();
  let banner = '煞气暴走';
  if (boss.type === 'iron_stele') banner = '碑傀狂怒';
  else if (boss.type === 'willow_demon') banner = '双影幽莲';
  else if (boss.type === 'heart_demon') banner = '万象心劫';
  else if (boss.type === 'heaven_arbiter') {
    if (nextPhase === 2) banner = '九霄天雷';
    else { banner = '天道护体'; boss.maxShield = boss.shieldAmount || 520; boss.shield = boss.maxShield; ctx.vfx.addScreenFlash('#E8C26A', 0.32, 0.25); }
  }
  ctx.vfx.addCalligraphy(banner, boss.accent || '#FF4D4F', 1.25);
}

export function forceBossPhase(boss, targetPhase, ctx) {
  if (!boss || !boss.isBoss) return false;
  const p = clamp(targetPhase, 1, boss.maxPhases || 2);
  const thresholds = boss.phaseThresholds || [0.5];
  if (p > 1 && thresholds[p - 2] != null) boss.hp = Math.min(boss.hp, Math.max(1, Math.floor(boss.maxHp * thresholds[p - 2] - 1)));
  enterPhase(boss, p, ctx);
  return true;
}

export function checkBossPhaseTransition(boss, ctx) {
  if (!boss.isBoss) return;
  const thresholds = boss.phaseThresholds || [];
  const ratio = boss.hp / boss.maxHp;
  let desired = 1;
  for (let i = 0; i < thresholds.length; i += 1) if (ratio <= thresholds[i]) desired = i + 2;
  if (desired > boss.phase) enterPhase(boss, desired, ctx);
}

export function damageBossShield(boss, amount, isSkillOrCounter, ctx, explicitMult = null) {
  if (!boss || !boss.shield || boss.shield <= 0) return { absorbed: 0, overflow: amount };
  const mult = explicitMult !== null ? explicitMult : (isSkillOrCounter ? 2.5 : 1.0);
  const eff = Math.max(1, Math.round(amount * mult));
  if (eff >= boss.shield) {
    const ratioLeft = 1 - boss.shield / eff;
    const absorbed = boss.shield;
    boss.shield = 0; boss.stunnedTimer = 2.2; boss.bossPhase = 'idle'; boss.bossTimer = 2.2;
    ctx.hitstop = 0.12; ctx.vfx.addCalligraphy('护盾破碎', '#4CE0C6', 1.25);
    ctx.vfx.addScreenFlash('#4CE0C6', 0.36, 0.28); ctx.vfx.addShake(14, 0.36);
    ctx.vfx.addParticles(boss.x, boss.y, 40, '#4CE0C6', 250, 4.5, 0.65);
    ctx.audio?.playShieldBreak?.();
    return { absorbed, overflow: Math.max(0, Math.round(amount * ratioLeft)) };
  }
  boss.shield -= eff;
  ctx.vfx.addFloatText(boss.x + (Math.random() - 0.5) * 24, boss.y - boss.radius - 10, `盾-${eff}`, mult > 1.2 ? '#4CE0C6' : '#CBD5E1', mult > 1.2 ? 1.15 : 0.9);
  ctx.vfx.addParticles(boss.x, boss.y, 5, '#E8C26A', 120, 2.4, 0.25);
  return { absorbed: eff, overflow: 0 };
}

function updateIronStele(b, dt, d, a, ctx) {
  const p2 = b.phase >= 2;
  if (b.bossPhase === 'idle') {
    b.x += Math.cos(a) * b.speed * (p2 ? 1.25 : 1) * dt; b.y += Math.sin(a) * b.speed * (p2 ? 1.25 : 1) * dt;
    if ((b.bossTimer -= dt) <= 0) {
      if (b.nextBossAttack === 'charge') {
        b.bossPhase = 'warn_charge'; b.nextBossAttack = 'shock';
        const len = clamp(d + 115, 200, 325); const spd = p2 ? 510 : 430;
        b.chargeVx = Math.cos(a) * spd; b.chargeVy = Math.sin(a) * spd;
        b.activeTelegraph = { kind: 'line', x1: b.x, y1: b.y, x2: b.x + Math.cos(a) * len, y2: b.y + Math.sin(a) * len, width: 42, time: p2 ? 0.68 : 0.8, duration: p2 ? 0.68 : 0.8, owner: b };
      } else {
        b.bossPhase = 'warn_shock'; b.nextBossAttack = 'charge';
        b.activeTelegraph = { kind: 'ring', x: b.x, y: b.y, radius: p2 ? 155 : 132, doubleRing: p2, time: p2 ? 0.78 : 0.85, duration: p2 ? 0.78 : 0.85, owner: b };
      }
      ctx.telegraphs.push(b.activeTelegraph); ctx.audio?.playBossWarn();
    }
  } else if (b.bossPhase === 'charging' && (b.chargeTimer -= dt) > 0) {
    b.x += b.chargeVx * dt; b.y += b.chargeVy * dt;
  } else if (b.bossPhase === 'charging') {
    b.bossPhase = 'idle'; b.bossTimer = p2 ? 1.05 : 1.45; ctx.vfx.addShake(5, 0.14);
  }
}

function updateWillowDemon(b, dt, d, a, ctx) {
  const p2 = b.phase >= 2;
  const hoverX = WORLD_W / 2 + Math.sin(ctx.time * 0.9) * 115;
  const hoverY = 215 + Math.cos(ctx.time * 1.2) * 32;
  b.x += (hoverX - b.x) * Math.min(1, dt * 1.8); b.y += (hoverY - b.y) * Math.min(1, dt * 1.8);
  if ((b.bossTimer -= dt) <= 0) {
    b.patternIdx = ((b.patternIdx || 0) + 1) % 3;
    if (b.patternIdx === 0) {
      const count = p2 ? 7 : 5;
      for (let i = 0; i < count; i += 1) fireOrb(b.x, b.y, a + ((i / (count - 1)) - 0.5) * 1.15, p2 ? 205 : 175, 16, '#4CE0C6', 3.4, ctx);
      b.bossTimer = p2 ? 1.15 : 1.45;
    } else if (b.patternIdx === 1) {
      const spots = [{ x: ctx.player.x, y: ctx.player.y }];
      const cx = (dx) => clamp(ctx.player.x + dx, ARENA_BOUNDS.left + 40, ARENA_BOUNDS.right - 40);
      const cy = (dy) => clamp(ctx.player.y + dy, ARENA_BOUNDS.top + 40, ARENA_BOUNDS.bottom - 40);
      if (p2) spots.push({ x: cx(86), y: cy(-44) }, { x: cx(-86), y: cy(40) });
      else spots.push({ x: cx((Math.random() - 0.5) * 130), y: cy(-50) });
      for (const s of spots) ctx.traps.push({ x: s.x, y: s.y, radius: 52, timer: 1.05, duration: 1.05, bloomLife: 0, dmg: 20, hit: false });
      b.bossTimer = p2 ? 1.35 : 1.65;
    } else if (p2) {
      const py = clamp(ctx.player.y, ARENA_BOUNDS.top + 80, ARENA_BOUNDS.bottom - 80);
      ctx.clones.push({ x: ARENA_BOUNDS.left + 12, y: py - 26, vx: 380, vy: 28, radius: 18, life: 1.1, maxLife: 1.1, warn: 0.45, color: '#4CE0C6', dmg: 19, hit: false });
      ctx.clones.push({ x: ARENA_BOUNDS.right - 12, y: py + 26, vx: -380, vy: -28, radius: 18, life: 1.1, maxLife: 1.1, warn: 0.45, color: '#FF6B9E', dmg: 19, hit: false });
      for (let k = 0; k < 10; k += 1) fireOrb(b.x, b.y, ctx.time + (Math.PI * 2 * k) / 10, 155, 15, '#FF6B9E', 3.6, ctx);
      ctx.audio?.playBossWarn(); b.bossTimer = 1.6;
    } else {
      for (let k = 0; k < 6; k += 1) fireOrb(b.x, b.y, a + (Math.PI * 2 * k) / 6, 145, 15, '#5FE8D4', 3.2, ctx);
      b.bossTimer = 1.4;
    }
  }
}

function updateHeartDemon(b, dt, d, a, ctx) {
  const p2 = b.phase >= 2;
  if (b.bossPhase === 'idle') {
    b.x += Math.cos(a) * b.speed * dt;
    b.y += Math.sin(a) * b.speed * dt;
    if ((b.bossTimer -= dt) <= 0) {
      b.patternIdx = ((b.patternIdx || 0) + 1) % 3;
      if (b.patternIdx === 0 || (p2 && b.patternIdx === 1)) {
        b.bossPhase = 'warn_charge';
        b.blinkStepsLeft = p2 ? 2 : 1;
        const len = clamp(d + 95, 180, 290);
        b.chargeVx = Math.cos(a) * (p2 ? 540 : 460);
        b.chargeVy = Math.sin(a) * (p2 ? 540 : 460);
        b.activeTelegraph = { kind: 'line', x1: b.x, y1: b.y, x2: b.x + Math.cos(a) * len, y2: b.y + Math.sin(a) * len, width: 36, time: p2 ? 0.62 : 0.72, duration: p2 ? 0.62 : 0.72, owner: b };
        ctx.telegraphs.push(b.activeTelegraph);
        ctx.audio?.playBossWarn();
      } else {
        const count = p2 ? 12 : 6;
        for (let i = 0; i < count; i += 1) {
          const ang = p2 ? (Math.PI * 2 * i) / count : a + ((i / (count - 1)) - 0.5) * 1.1;
          fireOrb(b.x, b.y, ang, p2 ? 195 : 220, 17, '#B388FF', 3.4, ctx);
        }
        b.bossTimer = p2 ? 1.15 : 1.35;
      }
    }
  } else if (b.bossPhase === 'charging' && (b.chargeTimer -= dt) > 0) {
    b.x += b.chargeVx * dt; b.y += b.chargeVy * dt;
    if (Math.random() < 0.7) ctx.afterimages.push({ x: b.x, y: b.y, life: 0.3, maxLife: 0.3, color: '#B388FF', r: 22 });
  } else if (b.bossPhase === 'charging') {
    if ((b.blinkStepsLeft || 0) > 1) {
      b.blinkStepsLeft -= 1;
      b.bossPhase = 'warn_charge';
      const na = Math.atan2(ctx.player.y - b.y, ctx.player.x - b.x);
      b.chargeVx = Math.cos(na) * 540; b.chargeVy = Math.sin(na) * 540;
      b.activeTelegraph = { kind: 'line', x1: b.x, y1: b.y, x2: b.x + Math.cos(na) * 240, y2: b.y + Math.sin(na) * 240, width: 36, time: 0.58, duration: 0.58, owner: b };
      ctx.telegraphs.push(b.activeTelegraph);
    } else {
      b.bossPhase = 'idle'; b.bossTimer = p2 ? 1.05 : 1.3;
    }
  }
}

function updateHeavenArbiter(b, dt, d, a, ctx) {
  const tx = WORLD_W / 2 + Math.sin(ctx.time * 0.6) * 82;
  const ty = 205 + Math.cos(ctx.time * 0.8) * 24;
  b.x += (tx - b.x) * Math.min(1, dt * 1.4);
  b.y += (ty - b.y) * Math.min(1, dt * 1.4);
  if ((b.bossTimer -= dt) <= 0) {
    b.patternIdx = ((b.patternIdx || 0) + 1) % 3;
    if (b.phase === 1 && b.patternIdx !== 2) {
      // Rotating dual rune-laser streams
      ctx.beams.push({ owner: b, angle: a - 0.6, rotSpeed: 0.58, len: 520, width: 18, warn: 0.85, life: 2.35, color: '#E8C26A', dmg: 19 });
      ctx.beams.push({ owner: b, angle: a + Math.PI - 0.6, rotSpeed: 0.58, len: 520, width: 18, warn: 0.85, life: 2.35, color: '#FF6B6B', dmg: 19 });
      ctx.audio?.playBossWarn();
      b.bossTimer = 2.65;
    } else if (b.phase >= 2 && b.patternIdx === 0) {
      // Nine-heavens targeted sky-thunder warning circles
      const count = b.phase >= 3 ? 5 : 4;
      for (let i = 0; i < count; i += 1) {
        const zx = i === 0 ? ctx.player.x : clamp(ctx.player.x + (Math.random() - 0.5) * 220, ARENA_BOUNDS.left + 38, ARENA_BOUNDS.right - 38);
        const zy = i === 0 ? ctx.player.y : clamp(ctx.player.y + (Math.random() - 0.5) * 190, ARENA_BOUNDS.top + 38, ARENA_BOUNDS.bottom - 38);
        ctx.skyZones.push({ x: zx, y: zy, radius: 50, timer: 1.0 + i * 0.14, duration: 1.0 + i * 0.14, dmg: 24 });
      }
      ctx.audio?.playBossWarn();
      b.bossTimer = b.phase >= 3 ? 1.55 : 1.85;
    } else {
      // Radial orbs + aimed sword rain
      const count = b.phase >= 3 ? 12 : 8;
      for (let i = 0; i < count; i += 1) {
        fireOrb(b.x, b.y, a + (Math.PI * 2 * i) / count, b.phase >= 3 ? 195 : 175, 17, '#E8C26A', 3.6, ctx);
      }
      b.bossTimer = b.phase >= 3 ? 1.3 : 1.65;
    }
  }
}

export function updateBoss(b, dt, ctx) {
  if (b.stunnedTimer > 0) {
    b.stunnedTimer = Math.max(0, b.stunnedTimer - dt);
    return;
  }
  const d = dist(b.x, b.y, ctx.player.x, ctx.player.y);
  const a = Math.atan2(ctx.player.y - b.y, ctx.player.x - b.x);
  if (b.type === 'willow_demon') updateWillowDemon(b, dt, d, a, ctx);
  else if (b.type === 'heart_demon') updateHeartDemon(b, dt, d, a, ctx);
  else if (b.type === 'heaven_arbiter') updateHeavenArbiter(b, dt, d, a, ctx);
  else updateIronStele(b, dt, d, a, ctx);
}

function pointToSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1; const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function updateBossHazards(dt, ctx) {
  const p = ctx.player;
  // Ink-lotus ground traps
  for (let i = ctx.traps.length - 1; i >= 0; i -= 1) {
    const tr = ctx.traps[i];
    if (tr.timer > 0) {
      if ((tr.timer -= dt) <= 0) {
        tr.bloomLife = 0.42;
        ctx.vfx.addParticles(tr.x, tr.y, 12, '#4CE0C6', 140, 3, 0.35);
        if (dist(p.x, p.y, tr.x, tr.y) <= tr.radius + p.radius - 6) ctx.damagePlayer(tr.dmg);
      }
    } else if ((tr.bloomLife -= dt) <= 0) {
      ctx.traps.splice(i, 1);
    }
  }
  // Nine-heavens sky-thunder circles
  for (let i = ctx.skyZones.length - 1; i >= 0; i -= 1) {
    const z = ctx.skyZones[i];
    if ((z.timer -= dt) <= 0) {
      ctx.skyZones.splice(i, 1);
      ctx.lightningBolts.push({ x: z.x, y: z.y, radius: z.radius, color: '#E8C26A', life: 0.28, maxLife: 0.28, seed: Math.random() * 100 });
      ctx.vfx.addParticles(z.x, z.y, 16, '#E8C26A', 175, 3.2, 0.36);
      ctx.vfx.addShake(6, 0.14);
      if (dist(p.x, p.y, z.x, z.y) <= z.radius + p.radius - 6) ctx.damagePlayer(z.dmg);
    }
  }
  // Rotating rune beams
  for (let i = ctx.beams.length - 1; i >= 0; i -= 1) {
    const bm = ctx.beams[i];
    if (!bm.owner || bm.owner.hp <= 0 || bm.owner.stunnedTimer > 0) { ctx.beams.splice(i, 1); continue; }
    bm.angle += bm.rotSpeed * dt;
    if (bm.warn > 0) { bm.warn -= dt; continue; }
    if ((bm.life -= dt) <= 0) { ctx.beams.splice(i, 1); continue; }
    const x2 = bm.owner.x + Math.cos(bm.angle) * bm.len;
    const y2 = bm.owner.y + Math.sin(bm.angle) * bm.len;
    if (pointToSegDist(p.x, p.y, bm.owner.x, bm.owner.y, x2, y2) <= bm.width * 0.5 + p.radius - 4) {
      ctx.damagePlayer(bm.dmg);
    }
  }
  // Twin phantom demon clones
  for (let i = ctx.clones.length - 1; i >= 0; i -= 1) {
    const cl = ctx.clones[i];
    if (cl.warn > 0) { cl.warn -= dt; continue; }
    cl.x += cl.vx * dt; cl.y += cl.vy * dt;
    if ((cl.life -= dt) <= 0) { ctx.clones.splice(i, 1); continue; }
    if (!cl.hit && dist(p.x, p.y, cl.x, cl.y) <= cl.radius + p.radius - 3) {
      cl.hit = true;
      ctx.damagePlayer(cl.dmg);
    }
  }
}
