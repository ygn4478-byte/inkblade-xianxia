import { ACT_ENCOUNTERS, ENEMY_TYPES, SKILLS } from '../data/skills.js';
import { computePlayerStats } from '../core/state.js';
import { ARENA_BOUNDS, WORLD_H, WORLD_W, createVfxRenderer } from './vfx.js';
import { castSkill, spawnInkBomb, spawnTimeStopEcho, updateSkillEffects } from './skillsCombat.js';
import { checkBossPhaseTransition, damageBossShield, forceBossPhase, updateBossHazards } from './bossAI.js';
import { checkGraze, inBounds, updateEnemies, updateOrbs, updateSwords, updateTelegraphs } from './enemiesAI.js';

export { WORLD_W, WORLD_H };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

function resolvePerkFlags(st) {
  const pf = st.perkFlags || {};
  return {
    pierceBlade: Boolean(pf.pierceBlade),
    comboFrenzy: Boolean(pf.comboFrenzy),
    wanjianReturn: Boolean(pf.wanjianReturn),
    baguaThunder: Boolean(pf.baguaThunder),
    shenleiChain: Boolean(pf.shenleiChain),
    timestopEcho: Boolean(pf.timestopEcho),
    dashInkbomb: Boolean(pf.dashInkbomb),
    lifeSteal: pf.lifeSteal ?? 0,
    shieldBreakBonus: pf.shieldBreakBonus ?? 0,
    mpRegenMult: pf.mpRegenMult ?? 1,
    cdMult: pf.cdMult ?? 1,
    comboMaxBonus: pf.comboMaxBonus ?? (pf.comboFrenzy ? 0.6 : 0.35)
  };
}

export class CombatEngine {
  constructor({ canvas, onHudUpdate, onVictory, onDefeat, audio }) {
    Object.assign(this, {
      canvas, ctx: canvas.getContext('2d'), vfx: createVfxRenderer(), audio,
      onHudUpdate: onHudUpdate || (() => {}), onVictory: onVictory || (() => {}), onDefeat: onDefeat || (() => {}),
      rafId: 0, running: false, paused: false, lastTs: 0, hudAccum: 0, moveInput: { x: 0, y: 0 }
    });
    this.resetWorld(0);
    this.resize();
  }

  resetWorld(actIndex = 0) {
    const st = computePlayerStats();
    this.perkFlags = resolvePerkFlags(st);
    Object.assign(this, {
      actIndex, encounters: ACT_ENCOUNTERS[actIndex] || ACT_ENCOUNTERS[0], waveIndex: 0, waveDelay: 0,
      time: 0, elapsed: 0, hitstop: 0, timeScale: 1, timeStopTimer: 0, combo: 0, comboTimer: 0, ended: false,
      stats: { kills: 0, perfectDodges: 0, elapsed: 0, damageDealt: 0, skillsUsed: 0 },
      skillCds: { wanjian: 0, bagua: 0, shenlei: 0 },
      enemies: [], swords: [], enemyOrbs: [], telegraphs: [], afterimages: [],
      baguaArrays: [], lightningQueue: [], lightningBolts: [], inkBombs: [], shockwaves: [], castSigils: [],
      traps: [], beams: [], skyZones: [], clones: []
    });
    this.player = {
      ...st, x: WORLD_W / 2, y: 560, radius: 13, hp: st.maxHp, mp: st.startMp,
      invuln: 0, hitFlash: 0, dashTimer: 0, dashCd: 0, dashDirX: 0, dashDirY: -1, afterimageTimer: 0, swordTimer: 0.15
    };
    this.vfx.reset();
    this.spawnWave(0);
  }

  resize() {
    const r = this.canvas.parentElement?.getBoundingClientRect();
    this.vfx.resize(this.canvas, r?.width || WORLD_W, r?.height || WORLD_H);
    this.renderFrame();
  }

  start({ actIndex = 0 } = {}) {
    this.stop();
    this.resetWorld(actIndex);
    this.running = true;
    this.paused = false;
    this.lastTs = performance.now();
    this.emitHud();
    const tick = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused) this.update(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() { this.running = false; if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; } }
  setPaused(flag) { this.paused = Boolean(flag); if (!this.paused) this.lastTs = performance.now(); }
  isPaused() { return this.paused; }
  setMoveInput(dx, dy) {
    const l = Math.hypot(dx, dy);
    this.moveInput.x = l > 1 ? dx / l : dx;
    this.moveInput.y = l > 1 ? dy / l : dy;
  }

  forceVictoryForTest() {
    if (this.ended) return false;
    this.ended = true; this.stats.elapsed = this.elapsed; this.stop();
    this.onVictory({ ...this.stats }); return true;
  }

  forceBossPhaseForTest(phaseNum) {
    const boss = this.enemies.find((e) => e.isBoss);
    if (!boss) return false;
    const ok = forceBossPhase(boss, phaseNum, this);
    this.emitHud();
    return ok;
  }

  spawnWave(idx) {
    const wave = this.encounters[idx];
    if (!wave) return;
    this.waveIndex = idx;
    if (wave.isBoss) {
      this.vfx.addCalligraphy(wave.bossName ? wave.bossName.split(' ')[0] : '强敌降临', '#FF4D4F', 1.2);
      this.audio?.playBossWarn();
    } else {
      this.vfx.addCalligraphy(wave.label || '妖煞现形', '#E8C26A', 0.95);
    }
    for (const grp of wave.spawns) {
      const def = ENEMY_TYPES[grp.type];
      if (!def) continue;
      for (let i = 0; i < grp.count; i += 1) {
        const a = (Math.PI * 2 * i) / Math.max(1, grp.count) + Math.random() * 0.4;
        const e = {
          ...def, type: grp.type, hp: def.hp, maxHp: def.hp, hitFlash: 0, fireTimer: 0.9 + Math.random() * 0.9,
          dashTimer: 0, dashCd: def.dashCooldown || 2.5, dashVx: 0, dashVy: 0, stunTimer: 0,
          x: def.isBoss ? WORLD_W / 2 : WORLD_W / 2 + Math.cos(a) * 140,
          y: def.isBoss ? 220 : clamp(205 + Math.sin(a) * 58, ARENA_BOUNDS.top + 28, 360),
          phase: 1, maxPhases: def.maxPhases || 1, shield: 0, maxShield: def.shieldAmount || 0, stunnedTimer: 0,
          bossPhase: 'idle', bossTimer: 1.25, chargeVx: 0, chargeVy: 0, chargeTimer: 0, activeTelegraph: null, nextBossAttack: 'charge'
        };
        inBounds(e);
        this.enemies.push(e);
      }
    }
    this.emitHud();
  }

  triggerDash() {
    if (!this.running || this.paused || this.ended || this.player.dashCd > 0) return false;
    const p = this.player;
    const moving = Math.hypot(this.moveInput.x, this.moveInput.y) > 0.1;
    if (this.perkFlags.dashInkbomb) spawnInkBomb(p.x, p.y, this);
    p.dashDirX = moving ? this.moveInput.x : 0;
    p.dashDirY = moving ? this.moveInput.y : -1;
    p.dashTimer = p.dashDuration;
    p.dashCd = p.dashCooldown;
    p.invuln = Math.max(p.invuln, p.dashDuration + 0.08);
    p.afterimageTimer = 0;
    this.audio?.playDash();

    if (checkGraze(this) && this.timeStopTimer <= 0.15) {
      this.timeScale = 0.2;
      this.timeStopTimer = this.perkFlags.timestopEcho ? 1.8 : 1.2;
      p.mp = Math.min(p.maxMp, p.mp + 30);
      this.stats.perfectDodges += 1;
      this.vfx.addCalligraphy('破', '#4CE0C6', 0.9);
      this.vfx.addFloatText(p.x, p.y - 26, '剑意时停 +30灵', '#4CE0C6', 1.15);
      this.vfx.addScreenFlash('#4CE0C6', 0.26, 0.22);
      this.audio?.playPerfectDodge();
      if (this.perkFlags.timestopEcho) spawnTimeStopEcho(p.x, p.y, this);
    }
    this.emitHud();
    return true;
  }

  triggerSkill(skillId) {
    if (!this.running || this.paused || this.ended) return { ok: false, reason: 'inactive' };
    const def = SKILLS.find((s) => s.id === skillId);
    if (!def) return { ok: false, reason: 'unknown' };
    if (def.phaseLocked || this.player.realmIndex < def.unlockRealm) return { ok: false, reason: 'locked', label: def.unlockLabel || '高阶' };
    if (this.skillCds[skillId] > 0) return { ok: false, reason: 'cooldown' };
    if (this.player.mp < def.mpCost) return { ok: false, reason: 'mp' };
    this.player.mp -= def.mpCost;
    this.skillCds[skillId] = def.cooldown * (this.perkFlags.cdMult ?? 1);
    this.stats.skillsUsed += 1;
    castSkill(skillId, this);
    this.emitHud();
    return { ok: true };
  }

  nearestEnemy(x, y, maxRange = 9999) {
    let best = null; let bestD = maxRange;
    for (const e of this.enemies) { const d = dist(x, y, e.x, e.y); if (d < bestD) { bestD = d; best = e; } }
    return best;
  }

  damageEnemy(e, rawAmount, crit = false, opts = {}) {
    if (e.hp <= 0) return;
    const isCounter = this.timeStopTimer > 0;
    const comboMult = 1 + Math.min(this.combo * 0.025, this.perkFlags.comboMaxBonus);
    let amount = Math.round(rawAmount * comboMult * (isCounter ? 1.5 : 1));
    if (e.shield > 0) {
      const res = damageBossShield(e, amount, Boolean(opts.isSkill || isCounter), this, opts.shieldMult ?? null);
      if (res.overflow <= 0) { this.combo += 1; this.comboTimer = 3.2; return; }
      amount = res.overflow;
    }
    e.hp -= amount; e.hitFlash = 0.09; this.stats.damageDealt += amount; this.combo += 1; this.comboTimer = 3.2;
    if (this.perkFlags.lifeSteal > 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.max(1, Math.round(amount * this.perkFlags.lifeSteal)));
    }
    this.vfx.addFloatText(e.x + (Math.random() - 0.5) * 14, e.y - e.radius, `${amount}`, crit ? '#FFD866' : isCounter ? '#4CE0C6' : '#EDE6D6', crit ? 1.38 : isCounter ? 1.12 : 0.95);
    this.vfx.addParticles(e.x, e.y, crit ? 10 : 4, crit ? '#FFD866' : '#4CE0C6', crit ? 175 : 105, crit ? 3.7 : 2.3, 0.34);
    this.audio?.playHit(crit);
    if (e.isBoss && e.hp > 0) checkBossPhaseTransition(e, this);
    if (e.hp <= 0) {
      this.stats.kills += 1; this.audio?.playEnemyDown();
      this.vfx.addParticles(e.x, e.y, e.isBoss ? 36 : 14, e.isBoss ? '#E8C26A' : '#FF4D4F', e.isBoss ? 225 : 145, e.isBoss ? 4.5 : 3.2, 0.6);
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
    this.updatePlayer(rawDt);
    updateSwords(rawDt, this);
    updateSkillEffects(rawDt, this);
    updateEnemies(wDt, this);
    updateBossHazards(wDt, this);
    updateTelegraphs(wDt, this);
    updateOrbs(wDt, this);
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
    p.mp = Math.min(p.maxMp, p.mp + 4.5 * (this.perkFlags.mpRegenMult ?? 1) * dt);
    Object.keys(this.skillCds).forEach((k) => { this.skillCds[k] = Math.max(0, this.skillCds[k] - dt); });
    if (p.dashTimer > 0) {
      p.dashTimer -= dt; p.x += p.dashDirX * p.dashSpeed * dt; p.y += p.dashDirY * p.dashSpeed * dt;
      if ((p.afterimageTimer -= dt) <= 0) { p.afterimageTimer = 0.07; this.afterimages.push({ x: p.x, y: p.y, life: 0.28, maxLife: 0.28, color: p.daoStyle === 'chisha' ? '#FF4D4F' : '#4CE0C6' }); }
    } else { p.x += this.moveInput.x * p.speed * dt; p.y += this.moveInput.y * p.speed * dt; }
    inBounds(p);
    if ((p.swordTimer -= dt) <= 0) {
      const t = this.nearestEnemy(p.x, p.y, p.swordRange);
      if (t) {
        p.swordTimer = p.swordInterval;
        const a = Math.atan2(t.y - p.y, t.x - p.x);
        const aura = p.daoStyle === 'qinglian' ? '#4CE0C6' : p.daoStyle === 'chisha' ? '#FF4D4F' : '#E8C26A';
        this.swords.push({ x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, speed: 440, damage: p.swordDamage, homing: false, pierce: this.perkFlags.pierceBlade ? 3 : 1, hits: new Set(), life: 1.05, delay: 0, color: aura, big: false });
        this.audio?.playSword();
      }
    }
  }

  getSnapshot() {
    const boss = this.enemies.find((e) => e.isBoss) || null;
    const p = this.player;
    const skills = {};
    for (const s of SKILLS) {
      const cd = this.skillCds[s.id] || 0;
      const locked = Boolean(s.phaseLocked || p.realmIndex < s.unlockRealm);
      skills[s.id] = { id: s.id, cd, maxCd: s.cooldown * (this.perkFlags.cdMult ?? 1), mpCost: s.mpCost, locked, ready: !locked && cd <= 0.05 && p.mp >= s.mpCost, unlockLabel: s.unlockLabel };
    }
    Object.defineProperty(skills, Symbol.iterator, { value() { return [this.wanjian, this.bagua, this.shenlei][Symbol.iterator](); } });
    return {
      hp: Math.ceil(p.hp), maxHp: p.maxHp, mp: Math.floor(p.mp), maxMp: p.maxMp, realmName: p.realmName, realmIndex: p.realmIndex,
      waveIndex: this.waveIndex + 1, waveTotal: this.encounters.length, totalWaves: this.encounters.length, waveLabel: this.encounters[this.waveIndex]?.label || '',
      combo: this.combo, timeStopActive: this.timeStopTimer > 0, dashCd: p.dashCd, dashMaxCd: p.dashCooldown, actIndex: this.actIndex, skills,
      boss: boss ? { name: boss.name, hp: Math.max(0, Math.ceil(boss.hp)), maxHp: boss.maxHp, phase: boss.phase || 1, maxPhases: boss.maxPhases || 1, shield: Math.max(0, Math.ceil(boss.shield || 0)), maxShield: boss.maxShield || 0, stunned: (boss.stunnedTimer || 0) > 0 } : null
    };
  }
  emitHud() { this.onHudUpdate(this.getSnapshot()); }
  renderFrame() {
    this.vfx.render(this.ctx, {
      actIndex: this.actIndex, time: this.time, timeScale: this.timeScale, player: this.player, enemies: this.enemies,
      swords: this.swords, enemyOrbs: this.enemyOrbs, telegraphs: this.telegraphs, afterimages: this.afterimages,
      baguaArrays: this.baguaArrays, lightningBolts: this.lightningBolts, castSigils: this.castSigils, inkBombs: this.inkBombs,
      shockwaves: this.shockwaves, traps: this.traps, skyZones: this.skyZones, beams: this.beams, clones: this.clones
    });
  }
}
