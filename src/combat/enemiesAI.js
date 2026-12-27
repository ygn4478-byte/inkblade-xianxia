import { ARENA_BOUNDS, WORLD_W } from './vfx.js';
import { getSlowFactor } from './skillsCombat.js';
import { updateBoss } from './bossAI.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const inBounds = (e) => {
  e.x = clamp(e.x, ARENA_BOUNDS.left + e.radius, ARENA_BOUNDS.right - e.radius);
  e.y = clamp(e.y, ARENA_BOUNDS.top + e.radius, ARENA_BOUNDS.bottom - e.radius);
};
const segDist = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1; const dy = y2 - y1; const l2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
};

export function checkGraze(ctx) {
  const p = ctx.player;
  const r = 56;
  return ctx.enemies.some((e) => dist(p.x, p.y, e.x, e.y) <= e.radius + r)
    || ctx.enemyOrbs.some((o) => dist(p.x, p.y, o.x, o.y) <= o.radius + r)
    || ctx.telegraphs.some((tg) => (tg.kind === 'ring'
      ? dist(p.x, p.y, tg.x, tg.y) <= tg.radius + r
      : segDist(p.x, p.y, tg.x1, tg.y1, tg.x2, tg.y2) <= (tg.width || 30) * 0.5 + r))
    || ctx.traps.some((tr) => tr.timer > 0 && dist(p.x, p.y, tr.x, tr.y) <= tr.radius + r)
    || ctx.skyZones.some((z) => dist(p.x, p.y, z.x, z.y) <= z.radius + r)
    || ctx.beams.some((bm) => bm.owner && segDist(
      p.x, p.y, bm.owner.x, bm.owner.y,
      bm.owner.x + Math.cos(bm.angle) * bm.len, bm.owner.y + Math.sin(bm.angle) * bm.len
    ) <= bm.width * 0.5 + r);
}

export function updateSwords(dt, ctx) {
  const p = ctx.player;
  for (let i = ctx.swords.length - 1; i >= 0; i -= 1) {
    const b = ctx.swords[i];
    if ((b.life -= dt) <= 0) { ctx.swords.splice(i, 1); continue; }
    if (b.delay > 0) b.delay -= dt;
    else if (b.canReturn && !b.returning && (b.outTimer -= dt) <= 0) {
      b.returning = true; b.hits.clear(); b.pierce = 3;
    }
    if (b.delay <= 0 && b.returning) {
      const a = Math.atan2(p.y - b.y, p.x - b.x);
      b.vx = Math.cos(a) * b.speed * 1.15;
      b.vy = Math.sin(a) * b.speed * 1.15;
      if (dist(b.x, b.y, p.x, p.y) < 22) { ctx.swords.splice(i, 1); continue; }
    } else if (b.delay <= 0 && b.homing) {
      const t = ctx.nearestEnemy(b.x, b.y);
      if (t) {
        let df = Math.atan2(t.y - b.y, t.x - b.x) - Math.atan2(b.vy, b.vx);
        while (df > Math.PI) df -= Math.PI * 2;
        while (df < -Math.PI) df += Math.PI * 2;
        const na = Math.atan2(b.vy, b.vx) + clamp(df, -8.5 * dt, 8.5 * dt);
        b.vx = Math.cos(na) * b.speed;
        b.vy = Math.sin(na) * b.speed;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    let dead = false;
    for (const e of ctx.enemies) {
      if (e.hp <= 0 || b.hits.has(e) || dist(b.x, b.y, e.x, e.y) > e.radius + (b.big ? 11 : 7)) continue;
      b.hits.add(e);
      const crit = Math.random() < p.critChance;
      ctx.damageEnemy(e, Math.round(b.damage * (crit ? p.critMult : 1)), crit, { isSkill: b.isSkill });
      if (!b.big) p.mp = Math.min(p.maxMp, p.mp + 5 * (ctx.perkFlags.mpRegenMult ?? 1));
      if ((b.pierce -= 1) <= 0) {
        if (b.canReturn && !b.returning) { b.returning = true; b.hits.clear(); b.pierce = 3; }
        else { dead = true; break; }
      }
    }
    if (dead || (!b.returning && (b.x < -30 || b.x > WORLD_W + 30 || b.y < -30 || b.y > 830))) {
      ctx.swords.splice(i, 1);
    }
  }
}

export function updateEnemies(dt, ctx) {
  const p = ctx.player;
  for (const e of ctx.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.stunTimer > 0) { e.stunTimer = Math.max(0, e.stunTimer - dt); continue; }
    const eDt = dt * getSlowFactor(e.x, e.y, ctx.baguaArrays);
    const d = dist(e.x, e.y, p.x, p.y);
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    if (e.isBoss) {
      updateBoss(e, eDt, ctx);
    } else if (e.type === 'ink_archer' || e.type === 'bone_lantern' || e.type === 'thunder_guard') {
      const mv = d > e.range ? 1 : d < 130 ? -0.65 : 0;
      e.x += Math.cos(a) * e.speed * mv * eDt;
      e.y += Math.sin(a) * e.speed * mv * eDt;
      if ((e.fireTimer -= eDt) <= 0) {
        e.fireTimer = e.fireCooldown;
        if (e.type === 'bone_lantern') {
          for (let k = -1; k <= 1; k += 1) {
            ctx.enemyOrbs.push({ x: e.x, y: e.y, vx: Math.cos(a + k * 0.28) * e.orbSpeed, vy: Math.sin(a + k * 0.28) * e.orbSpeed, radius: 7, damage: e.damage, color: '#5FE8D4', life: 3.6 });
          }
        } else if (e.type === 'thunder_guard') {
          for (let k = -1; k <= 1; k += 2) {
            ctx.enemyOrbs.push({ x: e.x, y: e.y, vx: Math.cos(a + k * 0.14) * e.orbSpeed, vy: Math.sin(a + k * 0.14) * e.orbSpeed, radius: 8, damage: e.damage, color: '#E8C26A', life: 3.5 });
          }
        } else {
          ctx.enemyOrbs.push({ x: e.x, y: e.y, vx: Math.cos(a) * e.orbSpeed, vy: Math.sin(a) * e.orbSpeed, radius: 7, damage: e.damage, color: '#9B6BFF', life: 4 });
        }
      }
    } else if (e.type === 'bamboo_wisp' || e.type === 'mirror_blade') {
      if (e.dashTimer > 0) { e.dashTimer -= eDt; e.x += e.dashVx * eDt; e.y += e.dashVy * eDt; }
      else {
        const weave = Math.sin(ctx.time * 4) * 0.45;
        e.x += Math.cos(a + weave) * e.speed * eDt;
        e.y += Math.sin(a + weave) * e.speed * eDt;
        if ((e.dashCd -= eDt) <= 0 && d < 240) {
          e.dashCd = e.dashCooldown || 2.6;
          e.dashTimer = 0.26;
          e.dashVx = Math.cos(a) * 320;
          e.dashVy = Math.sin(a) * 320;
        }
      }
    } else {
      e.x += Math.cos(a) * e.speed * eDt;
      e.y += Math.sin(a) * e.speed * eDt;
    }
    inBounds(e);
    if (dist(e.x, e.y, p.x, p.y) <= e.radius + p.radius - 2) ctx.damagePlayer(e.damage);
  }
}

export function updateTelegraphs(dt, ctx) {
  for (let i = ctx.telegraphs.length - 1; i >= 0; i -= 1) {
    const tg = ctx.telegraphs[i];
    if ((tg.time -= dt) > 0) continue;
    ctx.telegraphs.splice(i, 1);
    if (tg.kind === 'line') {
      const b = ctx.enemies.find((e) => e.activeTelegraph === tg);
      if (b) { b.activeTelegraph = null; b.bossPhase = 'charging'; b.chargeTimer = b.phase >= 2 ? 0.36 : 0.42; }
    } else if (tg.owner && tg.owner.hp > 0) {
      const b = tg.owner;
      b.activeTelegraph = null; b.bossPhase = 'idle'; b.bossTimer = b.phase >= 2 ? 1.25 : 1.6;
      ctx.vfx.addShake(9, 0.25);
      ctx.vfx.addParticles(b.x, b.y, 26, '#FF4D4F', 230, 3.8, 0.48);
      ctx.shockwaves.push({ x: b.x, y: b.y, radius: 18, maxRadius: tg.radius, speed: 460, color: '#FF4D4F', dmg: 0, hits: new Set(), life: 0.34, maxLife: 0.34 });
      if (tg.doubleRing) {
        ctx.shockwaves.push({ x: b.x, y: b.y, radius: 8, maxRadius: tg.radius + 44, speed: 360, color: '#E8C26A', dmg: 0, hits: new Set(), life: 0.48, maxLife: 0.48 });
      }
      if (dist(ctx.player.x, ctx.player.y, b.x, b.y) <= tg.radius) ctx.damagePlayer(24);
      const n = tg.doubleRing ? 12 : 8;
      for (let k = 0; k < n; k += 1) {
        const a = (Math.PI * 2 * k) / n;
        ctx.enemyOrbs.push({ x: b.x, y: b.y, vx: Math.cos(a) * 148, vy: Math.sin(a) * 148, radius: 7.5, damage: 16, color: '#FF4D4F', life: 3.4 });
      }
    }
  }
}

export function updateOrbs(dt, ctx) {
  for (let i = ctx.enemyOrbs.length - 1; i >= 0; i -= 1) {
    const o = ctx.enemyOrbs[i];
    const oDt = dt * getSlowFactor(o.x, o.y, ctx.baguaArrays);
    o.life -= dt;
    o.x += o.vx * oDt;
    o.y += o.vy * oDt;
    if (o.life <= 0 || o.x < -20 || o.x > WORLD_W + 20 || o.y < -20 || o.y > 820) {
      ctx.enemyOrbs.splice(i, 1);
      continue;
    }
    if (dist(o.x, o.y, ctx.player.x, ctx.player.y) <= o.radius + ctx.player.radius - 2) {
      ctx.damagePlayer(o.damage);
      ctx.enemyOrbs.splice(i, 1);
    }
  }
}
