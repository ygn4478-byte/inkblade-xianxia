import { ACT_ENCOUNTERS, ENEMY_TYPES, SKILLS } from '../data/skills.js';
import { computePlayerStats } from '../core/state.js';
import { ARENA_BOUNDS, WORLD_H, WORLD_W, createVfxRenderer } from './vfx.js';

export { WORLD_W, WORLD_H };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const inBounds = (e) => { e.x = clamp(e.x, ARENA_BOUNDS.left + e.radius, ARENA_BOUNDS.right - e.radius); e.y = clamp(e.y, ARENA_BOUNDS.top + e.radius, ARENA_BOUNDS.bottom - e.radius); };
export class CombatEngine {
  constructor({ canvas, onHudUpdate, onVictory, onDefeat, audio }) {
    Object.assign(this, { canvas, ctx: canvas.getContext('2d'), vfx: createVfxRenderer(), audio, onHudUpdate: onHudUpdate || (() => {}), onVictory: onVictory || (() => {}), onDefeat: onDefeat || (() => {}), rafId: 0, running: false, paused: false, lastTs: 0, hudAccum: 0, moveInput: { x: 0, y: 0 } });
    this.resetWorld(0); this.resize();
  }
  resetWorld(actIndex = 0) {
    const st = computePlayerStats();
    Object.assign(this, {
      actIndex, encounters: ACT_ENCOUNTERS[actIndex] || ACT_ENCOUNTERS[0], waveIndex: 0, waveDelay: 0, time: 0, elapsed: 0,
      hitstop: 0, timeScale: 1, timeStopTimer: 0, combo: 0, comboTimer: 0, ended: false,
      stats: { kills: 0, perfectDodges: 0, elapsed: 0, damageDealt: 0, skillsUsed: 0 }, skillCds: { wanjian: 0, bagua: 0, shenlei: 0 },
      enemies: [], swords: [], enemyOrbs: [], telegraphs: [], afterimages: []
    });
    this.player = { ...st, x: WORLD_W / 2, y: 560, radius: 13, hp: st.maxHp, mp: st.startMp, invuln: 0, hitFlash: 0, dashTimer: 0, dashCd: 0, dashDirX: 0, dashDirY: -1, afterimageTimer: 0, swordTimer: 0.15 };
    this.vfx.reset(); this.spawnWave(0);
  }
  resize() { const r = this.canvas.parentElement?.getBoundingClientRect(); this.vfx.resize(this.canvas, r?.width || WORLD_W, r?.height || WORLD_H); this.renderFrame(); }
  start({ actIndex = 0 } = {}) {
    this.stop(); this.resetWorld(actIndex); this.running = true; this.paused = false; this.lastTs = performance.now(); this.emitHud();
    const tick = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000)); this.lastTs = ts;
      if (!this.paused) this.update(dt); this.renderFrame(); this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
  stop() { this.running = false; if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; } }
  setPaused(flag) { this.paused = Boolean(flag); if (!this.paused) this.lastTs = performance.now(); }
  isPaused() { return this.paused; }
  setMoveInput(dx, dy) { const l = Math.hypot(dx, dy); this.moveInput.x = l > 1 ? dx / l : dx; this.moveInput.y = l > 1 ? dy / l : dy; }

  spawnWave(idx) {
    const wave = this.encounters[idx];
    if (!wave) return;
    this.waveIndex = idx;
    if (wave.isBoss) { this.vfx.addCalligraphy('碑傀降临', '#FF4D4F', 1.25); this.audio?.playBossWarn(); }
    else this.vfx.addCalligraphy(idx === 0 ? '入世试剑' : '墨雨围村', '#E8C26A', 0.95);
    for (const grp of wave.spawns) {
      const def = ENEMY_TYPES[grp.type];
      for (let i = 0; i < grp.count; i += 1) {
        const a = (Math.PI * 2 * i) / Math.max(1, grp.count) + Math.random() * 0.4;
        const e = {
          ...def, type: grp.type, hp: def.hp, maxHp: def.hp, hitFlash: 0, fireTimer: 1 + Math.random() * 0.9,
          x: def.isBoss ? WORLD_W / 2 : WORLD_W / 2 + Math.cos(a) * 140,
          y: def.isBoss ? 220 : clamp(205 + Math.sin(a) * 58, ARENA_BOUNDS.top + 28, 360),
          bossPhase: 'idle', bossTimer: 1.4, chargeVx: 0, chargeVy: 0, chargeTimer: 0, activeTelegraph: null, nextBossAttack: 'charge'
        };
        inBounds(e); this.enemies.push(e);
      }
    }
    this.emitHud();
  }

  triggerDash() {
    if (!this.running || this.paused || this.ended || this.player.dashCd > 0) return false;
    const p = this.player, moving = Math.hypot(this.moveInput.x, this.moveInput.y) > 0.1;
    p.dashDirX = moving ? this.moveInput.x : 0; p.dashDirY = moving ? this.moveInput.y : -1;
    p.dashTimer = p.dashDuration; p.dashCd = p.dashCooldown;
    p.invuln = Math.max(p.invuln, p.dashDuration + 0.08); p.afterimageTimer = 0;
    this.audio?.playDash();

    const grazed = this.enemies.some((e) => dist(p.x, p.y, e.x, e.y) <= e.radius + 52)
      || this.enemyOrbs.some((o) => dist(p.x, p.y, o.x, o.y) <= o.radius + 52)
      || this.telegraphs.some((tg) => tg.kind === 'ring' && dist(p.x, p.y, tg.x, tg.y) <= tg.radius + 16);
    if (grazed && this.timeStopTimer <= 0.15) {
      this.timeScale = 0.25; this.timeStopTimer = 0.9; p.mp = Math.min(p.maxMp, p.mp + 25);
      this.stats.perfectDodges += 1; this.vfx.addCalligraphy('破', '#4CE0C6', 0.85);
      this.vfx.addFloatText(p.x, p.y - 26, '时停 +25灵', '#4CE0C6', 1.15);
      this.vfx.addScreenFlash('#4CE0C6', 0.24, 0.2); this.audio?.playPerfectDodge();
    }
    this.emitHud(); return true;
  }

  triggerSkill(skillId) {
    if (!this.running || this.paused || this.ended) return { ok: false, reason: 'inactive' };
    const def = SKILLS.find((s) => s.id === skillId);
    if (!def) return { ok: false, reason: 'unknown' };
    if (def.phaseLocked || this.player.realmIndex < def.unlockRealm) return { ok: false, reason: 'locked', label: def.unlockLabel || '高阶' };
    if (this.skillCds[skillId] > 0) return { ok: false, reason: 'cooldown' };
    if (this.player.mp < def.mpCost) return { ok: false, reason: 'mp' };

    this.player.mp -= def.mpCost; this.skillCds[skillId] = def.cooldown; this.stats.skillsUsed += 1;
    if (skillId === 'wanjian') {
      this.hitstop = 0.07; this.vfx.addCalligraphy('万剑归宗', '#E8C26A', 1.15);
      this.vfx.addScreenFlash('#E8C26A', 0.28, 0.22); this.vfx.addShake(7, 0.22); this.audio?.playSkill('wanjian');
      for (let i = 0; i < 18; i += 1) {
        const a = Math.PI / 2 + ((i / 17) - 0.5) * Math.PI * 1.35;
        this.swords.push({
          x: this.player.x + Math.cos(a) * 14, y: this.player.y + Math.sin(a) * 14,
          vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, speed: 470, damage: Math.round(this.player.swordDamage * 1.08),
          homing: true, pierce: 2, hits: new Set(), life: 2.2, delay: 0.14 + i * 0.015, color: '#E8C26A', big: true
        });
      }
    }
    this.emitHud(); return { ok: true };
  }

  nearestEnemy(x, y, maxRange = 9999) {
    let best = null, bestD = maxRange;
    for (const e of this.enemies) { const d = dist(x, y, e.x, e.y); if (d < bestD) { bestD = d; best = e; } }
    return best;
  }

  damageEnemy(e, amount, crit = false) {
    e.hp -= amount; e.hitFlash = 0.09; this.stats.damageDealt += amount; this.combo += 1; this.comboTimer = 2.4;
    this.vfx.addFloatText(e.x + (Math.random() - 0.5) * 14, e.y - e.radius, `${amount}`, crit ? '#E8C26A' : '#EDE6D6', crit ? 1.25 : 0.95);
    this.vfx.addParticles(e.x, e.y, crit ? 9 : 4, crit ? '#E8C26A' : '#4CE0C6', crit ? 170 : 100, crit ? 3.5 : 2.3, 0.34);
    this.audio?.playHit(crit);
    if (e.hp <= 0) {
      this.stats.kills += 1; this.audio?.playEnemyDown();
      this.vfx.addParticles(e.x, e.y, e.isBoss ? 34 : 14, e.isBoss ? '#E8C26A' : '#FF4D4F', e.isBoss ? 220 : 140, e.isBoss ? 4.4 : 3.2, 0.6);
      this.vfx.addShake(e.isBoss ? 12 : 4, e.isBoss ? 0.45 : 0.12);
    }
  }

  damagePlayer(raw) {
    const p = this.player;
    if (p.invuln > 0 || this.ended) return;
    const dmg = Math.max(1, Math.round(raw * (1 - p.damageReduce)));
    p.hp = Math.max(0, p.hp - dmg); p.invuln = 0.65; p.hitFlash = 0.18; this.combo = 0;
    this.vfx.addFloatText(p.x, p.y - 22, `-${dmg}`, '#FF4D4F', 1.15);
    this.vfx.addParticles(p.x, p.y, 12, '#FF4D4F', 140, 3, 0.38);
    this.vfx.addShake(8, 0.2); this.vfx.addScreenFlash('#FF4D4F', 0.22, 0.16);
    this.audio?.playHit(true); this.emitHud();
    if (p.hp <= 0) { this.ended = true; this.stats.elapsed = this.elapsed; this.stop(); this.onDefeat({ ...this.stats }); }
  }

  update(rawDt) {
    if (this.ended) return;
    this.vfx.update(rawDt);
    if (this.hitstop > 0) { this.hitstop -= rawDt; return; }
    if (this.timeStopTimer > 0 && (this.timeStopTimer -= rawDt) <= 0) this.timeScale = 1;
    const wDt = rawDt * this.timeScale;
    this.time += rawDt; this.elapsed += rawDt;
    this.updatePlayer(rawDt); this.updateSwords(rawDt);
    this.updateEnemies(wDt); this.updateTelegraphs(wDt); this.updateOrbs(wDt);
    this.afterimages = this.afterimages.filter((a) => (a.life -= rawDt) > 0);
    if (this.comboTimer > 0 && (this.comboTimer -= rawDt) <= 0) this.combo = 0;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    if (this.enemies.length === 0) {
      if (this.waveIndex + 1 < this.encounters.length) {
        if ((this.waveDelay += rawDt) >= 1.1) { this.waveDelay = 0; this.spawnWave(this.waveIndex + 1); }
      } else { this.ended = true; this.stats.elapsed = this.elapsed; this.stop(); this.onVictory({ ...this.stats }); return; }
    }
    if ((this.hudAccum += rawDt) >= 0.066) { this.hudAccum = 0; this.emitHud(); }
  }

  updatePlayer(dt) {
    const p = this.player;
    p.invuln = Math.max(0, p.invuln - dt); p.hitFlash = Math.max(0, p.hitFlash - dt); p.dashCd = Math.max(0, p.dashCd - dt);
    Object.keys(this.skillCds).forEach((k) => { this.skillCds[k] = Math.max(0, this.skillCds[k] - dt); });
    if (p.dashTimer > 0) {
      p.dashTimer -= dt; p.x += p.dashDirX * p.dashSpeed * dt; p.y += p.dashDirY * p.dashSpeed * dt;
      if ((p.afterimageTimer -= dt) <= 0) {
        p.afterimageTimer = 0.07;
        this.afterimages.push({ x: p.x, y: p.y, life: 0.28, maxLife: 0.28, color: p.daoStyle === 'chisha' ? '#FF4D4F' : '#4CE0C6' });
      }
    } else { p.x += this.moveInput.x * p.speed * dt; p.y += this.moveInput.y * p.speed * dt; }
    inBounds(p);
    if ((p.swordTimer -= dt) <= 0) {
      const t = this.nearestEnemy(p.x, p.y, p.swordRange);
      if (t) {
        p.swordTimer = p.swordInterval; const a = Math.atan2(t.y - p.y, t.x - p.x);
        const aura = p.daoStyle === 'qinglian' ? '#4CE0C6' : p.daoStyle === 'chisha' ? '#FF4D4F' : '#E8C26A';
        this.swords.push({
          x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
          speed: 430, damage: p.swordDamage, homing: false, pierce: 1, hits: new Set(), life: 1, delay: 0, color: aura, big: false
        });
        this.audio?.playSword();
      }
    }
  }

  updateSwords(dt) {
    for (let i = this.swords.length - 1; i >= 0; i -= 1) {
      const b = this.swords[i];
      if ((b.life -= dt) <= 0) { this.swords.splice(i, 1); continue; }
      if (b.delay > 0) b.delay -= dt;
      else if (b.homing) {
        const t = this.nearestEnemy(b.x, b.y);
        if (t) {
          let df = Math.atan2(t.y - b.y, t.x - b.x) - Math.atan2(b.vy, b.vx);
          while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
          const na = Math.atan2(b.vy, b.vx) + clamp(df, -8.5 * dt, 8.5 * dt);
          b.vx = Math.cos(na) * b.speed; b.vy = Math.sin(na) * b.speed;
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; let dead = false;
      for (const e of this.enemies) {
        if (e.hp <= 0 || b.hits.has(e) || dist(b.x, b.y, e.x, e.y) > e.radius + (b.big ? 11 : 7)) continue;
        b.hits.add(e); const crit = Math.random() < this.player.critChance;
        this.damageEnemy(e, Math.round(b.damage * (crit ? this.player.critMult : 1)), crit);
        if (!b.big) this.player.mp = Math.min(this.player.maxMp, this.player.mp + 5);
        if ((b.pierce -= 1) <= 0) { dead = true; break; }
      }
      if (dead || b.x < -30 || b.x > WORLD_W + 30 || b.y < -30 || b.y > WORLD_H + 30) this.swords.splice(i, 1);
    }
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      const d = dist(e.x, e.y, p.x, p.y), a = Math.atan2(p.y - e.y, p.x - e.x);
      if (e.isBoss) this.updateBoss(e, dt, d, a);
      else if (e.type === 'ink_archer') {
        const mv = d > e.range ? 1 : d < 130 ? -0.7 : 0;
        e.x += Math.cos(a) * e.speed * mv * dt; e.y += Math.sin(a) * e.speed * mv * dt;
        if ((e.fireTimer -= dt) <= 0) {
          e.fireTimer = e.fireCooldown;
          this.enemyOrbs.push({ x: e.x, y: e.y, vx: Math.cos(a) * e.orbSpeed, vy: Math.sin(a) * e.orbSpeed, radius: 7, damage: e.damage, color: '#9B6BFF', life: 4 });
        }
      } else { e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt; }
      inBounds(e);
      if (dist(e.x, e.y, p.x, p.y) <= e.radius + p.radius - 2) this.damagePlayer(e.damage);
    }
  }

  updateBoss(e, dt, d, a) {
    if (e.bossPhase === 'idle') {
      e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt;
      if ((e.bossTimer -= dt) <= 0) {
        if (e.nextBossAttack === 'charge') {
          e.bossPhase = 'warn_charge'; e.nextBossAttack = 'shock';
          const len = clamp(d + 110, 190, 310);
          e.chargeVx = Math.cos(a) * 430; e.chargeVy = Math.sin(a) * 430;
          e.activeTelegraph = { kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * len, y2: e.y + Math.sin(a) * len, width: 42, time: 0.8, duration: 0.8 };
        } else {
          e.bossPhase = 'warn_shock'; e.nextBossAttack = 'charge';
          e.activeTelegraph = { kind: 'ring', x: e.x, y: e.y, radius: 132, time: 0.85, duration: 0.85, owner: e };
        }
        this.telegraphs.push(e.activeTelegraph); this.audio?.playBossWarn();
      }
    } else if (e.bossPhase === 'charging' && (e.chargeTimer -= dt) > 0) {
      e.x += e.chargeVx * dt; e.y += e.chargeVy * dt;
    } else if (e.bossPhase === 'charging') { e.bossPhase = 'idle'; e.bossTimer = 1.45; this.vfx.addShake(5, 0.14); }
  }

  updateTelegraphs(dt) {
    for (let i = this.telegraphs.length - 1; i >= 0; i -= 1) {
      const tg = this.telegraphs[i]; if ((tg.time -= dt) > 0) continue;
      this.telegraphs.splice(i, 1);
      if (tg.kind === 'line') {
        const b = this.enemies.find((e) => e.activeTelegraph === tg);
        if (b) { b.activeTelegraph = null; b.bossPhase = 'charging'; b.chargeTimer = 0.42; }
      } else if (tg.owner && tg.owner.hp > 0) {
        const b = tg.owner; b.activeTelegraph = null; b.bossPhase = 'idle'; b.bossTimer = 1.65;
        this.vfx.addShake(9, 0.25); this.vfx.addParticles(b.x, b.y, 24, '#FF4D4F', 230, 3.8, 0.48);
        if (dist(this.player.x, this.player.y, b.x, b.y) <= tg.radius) this.damagePlayer(24);
        for (let k = 0; k < 8; k += 1) { const a = (Math.PI * 2 * k) / 8; this.enemyOrbs.push({ x: b.x, y: b.y, vx: Math.cos(a) * 145, vy: Math.sin(a) * 145, radius: 7.5, damage: 16, color: '#FF4D4F', life: 3.4 }); }
      }
    }
  }
  updateOrbs(dt) {
    for (let i = this.enemyOrbs.length - 1; i >= 0; i -= 1) {
      const o = this.enemyOrbs[i]; o.life -= dt; o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.life <= 0 || o.x < -20 || o.x > WORLD_W + 20 || o.y < -20 || o.y > WORLD_H + 20) { this.enemyOrbs.splice(i, 1); continue; }
      if (dist(o.x, o.y, this.player.x, this.player.y) <= o.radius + this.player.radius - 2) { this.damagePlayer(o.damage); this.enemyOrbs.splice(i, 1); }
    }
  }
  getSnapshot() {
    const boss = this.enemies.find((e) => e.isBoss) || null, p = this.player;
    return {
      hp: Math.ceil(p.hp), maxHp: p.maxHp, mp: Math.floor(p.mp), maxMp: p.maxMp, realmName: p.realmName, realmIndex: p.realmIndex,
      waveIndex: this.waveIndex + 1, waveTotal: this.encounters.length, combo: this.combo, dashCd: p.dashCd, dashMaxCd: p.dashCooldown,
      skills: SKILLS.map((s) => ({ id: s.id, cd: this.skillCds[s.id] || 0, maxCd: s.cooldown, mpCost: s.mpCost, locked: s.phaseLocked || p.realmIndex < s.unlockRealm, unlockLabel: s.unlockLabel })),
      boss: boss ? { name: boss.name, hp: Math.max(0, Math.ceil(boss.hp)), maxHp: boss.maxHp } : null
    };
  }
  emitHud() { this.onHudUpdate(this.getSnapshot()); }
  renderFrame() { this.vfx.render(this.ctx, { time: this.time, timeScale: this.timeScale, player: this.player, enemies: this.enemies, swords: this.swords, enemyOrbs: this.enemyOrbs, telegraphs: this.telegraphs, afterimages: this.afterimages }); }
}
