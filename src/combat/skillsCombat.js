const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

function pickThunderTarget(ctx, poolFilter) {
  const candidates = ctx.enemies.filter((e) => e.hp > 0 && (!poolFilter || poolFilter(e)));
  if (candidates.length === 0) return null;
  const boss = candidates.find((e) => e.isBoss);
  if (boss && Math.random() < 0.72) return boss;
  candidates.sort((a, b) => b.hp - a.hp);
  return candidates[Math.random() < 0.65 ? 0 : Math.floor(Math.random() * candidates.length)];
}

export function getSlowFactor(x, y, baguaArrays) {
  for (const arr of baguaArrays) {
    if (dist(x, y, arr.x, arr.y) <= arr.radius) return 0.45;
  }
  return 1;
}

export function spawnLightningStrike(x, y, dmg, color, ctx, { stun = 0.55, shieldMult = 2.5, radius = 78 } = {}) {
  ctx.lightningBolts.push({ x, y, radius, color, life: 0.28, maxLife: 0.28, seed: Math.random() * 100 });
  ctx.vfx.addParticles(x, y, 16, color, 210, 3.6, 0.38);
  ctx.vfx.addShake(color === '#4CE0C6' ? 4 : 8, 0.18);
  if (color !== '#4CE0C6') ctx.vfx.addScreenFlash(color, 0.2, 0.14);
  const bonus = ctx.perkFlags.shenleiChain ? (1 + (ctx.perkFlags.shieldBreakBonus ?? 0.5)) : 1;
  for (const e of ctx.enemies) {
    if (e.hp <= 0 || dist(x, y, e.x, e.y) > radius + e.radius) continue;
    const crit = Math.random() < ctx.player.critChance;
    const finalDmg = Math.round(dmg * (crit ? ctx.player.critMult : 1));
    ctx.damageEnemy(e, finalDmg, crit, { isSkill: true, shieldMult: shieldMult * bonus });
    if (!e.isBoss && e.hp > 0) e.stunTimer = Math.max(e.stunTimer || 0, stun);
  }
}

export function castSkill(skillId, ctx) {
  const p = ctx.player;
  const pf = ctx.perkFlags;
  if (skillId === 'wanjian') {
    const count = pf.wanjianReturn ? 28 : 20;
    ctx.hitstop = 0.06;
    ctx.vfx.addCalligraphy('万剑归宗', '#E8C26A', 1.05);
    ctx.vfx.addScreenFlash('#E8C26A', 0.26, 0.2);
    ctx.vfx.addShake(7, 0.2);
    ctx.audio?.playSkill('wanjian');
    ctx.castSigils.push({ x: p.x, y: p.y, radius: 64, life: 0.62, maxLife: 0.62, color: '#E8C26A', count });
    for (let i = 0; i < count; i += 1) {
      const a = Math.PI / 2 + ((i / (count - 1)) - 0.5) * Math.PI * 1.4;
      ctx.swords.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 235,
        vy: Math.sin(a) * 235,
        speed: 485,
        damage: Math.round(p.swordDamage * 1.1),
        homing: true,
        pierce: pf.pierceBlade ? 4 : 2,
        hits: new Set(),
        life: pf.wanjianReturn ? 3.2 : 2.3,
        delay: 0.1 + i * 0.012,
        color: '#E8C26A',
        big: true,
        isSkill: true,
        canReturn: Boolean(pf.wanjianReturn),
        returning: false,
        outTimer: 0.85
      });
    }
  } else if (skillId === 'bagua') {
    ctx.vfx.addCalligraphy('八卦镇魔', '#4CE0C6', 1.0);
    ctx.vfx.addScreenFlash('#4CE0C6', 0.18, 0.2);
    ctx.vfx.addShake(5, 0.16);
    ctx.audio?.playSkill('bagua');
    ctx.baguaArrays.push({
      x: p.x,
      y: p.y,
      radius: 135,
      life: 5.0,
      maxLife: 5.0,
      pulseTimer: 0.1,
      thunderTimer: 0.75,
      rot: 0,
      hasThunder: Boolean(pf.baguaThunder)
    });
  } else if (skillId === 'shenlei') {
    const count = pf.shenleiChain ? 9 : 6;
    ctx.hitstop = 0.05;
    ctx.vfx.addCalligraphy('九霄神雷', '#9B6BFF', 1.08);
    ctx.vfx.addScreenFlash('#9B6BFF', 0.3, 0.22);
    ctx.vfx.addShake(10, 0.26);
    ctx.audio?.playSkill('shenlei');
    for (let i = 0; i < count; i += 1) {
      ctx.lightningQueue.push({
        delay: i * 0.16,
        dmg: Math.round(p.swordDamage * 2.55),
        color: i % 2 === 0 ? '#9B6BFF' : '#D5B8FF'
      });
    }
  }
}

export function spawnInkBomb(x, y, ctx) {
  ctx.inkBombs.push({
    x,
    y,
    radius: 82,
    timer: 0.65,
    duration: 0.65,
    dmg: Math.round(ctx.player.swordDamage * 2.3)
  });
}

export function spawnTimeStopEcho(x, y, ctx) {
  ctx.shockwaves.push({
    x,
    y,
    radius: 18,
    maxRadius: 520,
    speed: 780,
    color: '#B388FF',
    dmg: Math.round(ctx.player.swordDamage * 2.4),
    hits: new Set(),
    life: 0.75,
    maxLife: 0.75
  });
  ctx.vfx.addShake(8, 0.22);
}

export function updateSkillEffects(dt, ctx) {
  const p = ctx.player;
  // Cast sigils
  for (let i = ctx.castSigils.length - 1; i >= 0; i -= 1) {
    if ((ctx.castSigils[i].life -= dt) <= 0) ctx.castSigils.splice(i, 1);
  }
  // Lightning visual bolts
  for (let i = ctx.lightningBolts.length - 1; i >= 0; i -= 1) {
    if ((ctx.lightningBolts[i].life -= dt) <= 0) ctx.lightningBolts.splice(i, 1);
  }
  // Lightning strike queue
  for (let i = ctx.lightningQueue.length - 1; i >= 0; i -= 1) {
    const q = ctx.lightningQueue[i];
    if ((q.delay -= dt) > 0) continue;
    ctx.lightningQueue.splice(i, 1);
    const t = pickThunderTarget(ctx);
    const tx = t ? t.x + (Math.random() - 0.5) * 18 : p.x + (Math.random() - 0.5) * 160;
    const ty = t ? t.y + (Math.random() - 0.5) * 18 : Math.max(150, p.y - 160);
    spawnLightningStrike(tx, ty, q.dmg, q.color, ctx, { stun: 0.55, shieldMult: 2.5, radius: 78 });
    ctx.audio?.playHit(true);
  }
  // Bagua arrays
  for (let i = ctx.baguaArrays.length - 1; i >= 0; i -= 1) {
    const arr = ctx.baguaArrays[i];
    arr.rot += dt * 1.15;
    if ((arr.life -= dt) <= 0) { ctx.baguaArrays.splice(i, 1); continue; }
    if ((arr.pulseTimer -= dt) <= 0) {
      arr.pulseTimer = 0.45;
      const pulseDmg = Math.round(p.swordDamage * 0.72);
      for (const e of ctx.enemies) {
        if (e.hp > 0 && dist(arr.x, arr.y, e.x, e.y) <= arr.radius + e.radius) {
          ctx.damageEnemy(e, pulseDmg, false, { isSkill: true, shieldMult: 2.2 });
        }
      }
      if (p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + 5);
        ctx.vfx.addFloatText(p.x, p.y - 24, '+5气血', '#4CE0C6', 0.92);
      }
      ctx.vfx.addParticles(arr.x, arr.y, 7, '#4CE0C6', 95, 2.5, 0.35);
    }
    if (arr.hasThunder && (arr.thunderTimer -= dt) <= 0) {
      arr.thunderTimer = 0.9;
      const t = pickThunderTarget(ctx, (e) => dist(arr.x, arr.y, e.x, e.y) <= arr.radius + e.radius + 14);
      if (t) {
        spawnLightningStrike(t.x, t.y, Math.round(p.swordDamage * 1.65), '#4CE0C6', ctx, { stun: 0.35, shieldMult: 2.5, radius: 56 });
      }
    }
  }
  // Ink bombs (from dash_inkbomb perk)
  for (let i = ctx.inkBombs.length - 1; i >= 0; i -= 1) {
    const b = ctx.inkBombs[i];
    if ((b.timer -= dt) > 0) continue;
    ctx.inkBombs.splice(i, 1);
    ctx.vfx.addParticles(b.x, b.y, 20, '#FF6B6B', 190, 3.6, 0.44);
    ctx.vfx.addShake(5, 0.14);
    ctx.shockwaves.push({
      x: b.x, y: b.y, radius: 14, maxRadius: b.radius, speed: 380,
      color: '#FF6B6B', dmg: 0, hits: new Set(), life: 0.24, maxLife: 0.24
    });
    for (const e of ctx.enemies) {
      if (e.hp > 0 && dist(b.x, b.y, e.x, e.y) <= b.radius + e.radius) {
        ctx.damageEnemy(e, b.dmg, false, { isSkill: true, shieldMult: 1.8 });
      }
    }
  }
  // Expanding radial sword waves
  for (let i = ctx.shockwaves.length - 1; i >= 0; i -= 1) {
    const w = ctx.shockwaves[i];
    w.radius = Math.min(w.maxRadius, w.radius + w.speed * dt);
    if ((w.life -= dt) <= 0) { ctx.shockwaves.splice(i, 1); continue; }
    if (w.dmg <= 0) continue;
    for (const e of ctx.enemies) {
      if (e.hp > 0 && !w.hits.has(e) && dist(w.x, w.y, e.x, e.y) <= w.radius + e.radius) {
        w.hits.add(e);
        ctx.damageEnemy(e, w.dmg, true, { isSkill: true, shieldMult: 2.5 });
      }
    }
  }
}
