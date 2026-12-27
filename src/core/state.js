import { PERKS, PLAYER_BASE, REALMS } from '../data/skills.js';
import { ENDINGS } from '../data/story.js';

const SAVE_KEY = 'inkblade_save_v2';
const VALID_PHASES = new Set(['pre', 'combat', 'breakthrough']);
const MAX_ACT = 3;

const CHOICE_MODS = {
  protect_lotus: { hp: 25, dr: 0.12 },
  devour_ink: { dmgMult: 1.22, crit: 0.15 },
  save_sister: { hp: 30, mpRegen: 1.25 },
  take_core: { crit: 0.14, lifeSteal: 0.05 },
  shatter_illusion: { dr: 0.1, mpRegen: 1.15 },
  embrace_shadow: { dmgMult: 1.25, crit: 0.12 },
  vow_mortals: { hp: 50, dr: 0.18 },
  vow_sever_sky: { crit: 0.16, spdMult: 1.14, cdMult: 0.88 },
  vow_replace_sky: { dmgMult: 1.28, lifeSteal: 0.06 }
};

const emptyStats = () => ({ kills: 0, perfectDodges: 0, elapsed: 0, damageDealt: 0, skillsUsed: 0 });
const defaultBest = () => ({ kills: 0, time: 0, perfectDodges: 0, daoHeart: 0 });
const clampDao = (v) => Math.max(-100, Math.min(100, Math.round(v)));
const clampAct = (i) => Math.max(0, Math.min(MAX_ACT, Math.floor(Number(i) || 0)));

function sanitizeEndings(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((id) => Object.hasOwn(ENDINGS, id)))];
}

function deriveStyle(daoHeart, preferred) {
  if (daoHeart >= 15) return 'qinglian';
  if (daoHeart <= -15) return 'chisha';
  return preferred === 'qinglian' || preferred === 'chisha' ? preferred : 'taixu';
}

export function createInitialState() {
  return {
    actIndex: 0,
    stagePhase: 'pre',
    realmIndex: 0,
    daoHeart: 0,
    daoStyle: 'taixu',
    choices: [],
    perks: [],
    endingUnlocked: [],
    muted: false,
    hasSave: false,
    bestRecord: defaultBest(),
    stats: emptyStats()
  };
}

let state = createInitialState();

export const getState = () => state;

export function resetRun(keepMeta = true) {
  const meta = keepMeta
    ? { bestRecord: { ...state.bestRecord }, muted: state.muted, endingUnlocked: [...state.endingUnlocked] }
    : {};
  state = { ...createInitialState(), ...meta, hasSave: false };
  return state;
}

export function startNewRun() {
  resetRun(true);
  state.actIndex = 0;
  state.stagePhase = 'pre';
  saveProgress();
  return state;
}

export function setActIndex(index) {
  state.actIndex = clampAct(index);
  saveProgress();
  return state.actIndex;
}

export function setStagePhase(phase) {
  if (VALID_PHASES.has(phase)) {
    state.stagePhase = phase;
    saveProgress();
  }
  return state.stagePhase;
}

export function applyChoice(actId, option) {
  if (!option) return state;
  state.choices = state.choices.filter((c) => c.actId !== actId);
  state.choices.push({ actId, optionId: option.id, label: option.label, style: option.style });
  if (option.pullTowardZero) {
    const pull = Math.abs(Number(option.pullTowardZero) || 0);
    if (state.daoHeart > 0) state.daoHeart = Math.max(0, state.daoHeart - pull);
    else if (state.daoHeart < 0) state.daoHeart = Math.min(0, state.daoHeart + pull);
  } else {
    state.daoHeart = clampDao(state.daoHeart + (option.daoDelta || 0));
  }
  state.daoStyle = deriveStyle(state.daoHeart, option.style);
  state.stagePhase = 'combat';
  saveProgress();
  return state;
}

export function advanceRealm() {
  if (state.realmIndex < REALMS.length - 1) state.realmIndex += 1;
  saveProgress();
  return REALMS[state.realmIndex];
}

export function rollBreakthroughPerks(count = 3) {
  const owned = new Set(state.perks);
  const copy = PERKS.filter((p) => !owned.has(p.id));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function pickPerk(perkId) {
  if (PERKS.some((p) => p.id === perkId) && !state.perks.includes(perkId)) {
    state.perks.push(perkId);
    saveProgress();
  }
  return [...state.perks];
}

export function advanceToNextAct() {
  if (state.actIndex < MAX_ACT) state.actIndex += 1;
  state.stagePhase = 'pre';
  saveProgress();
  return state.actIndex;
}

export function retryCurrentAct() {
  state.stagePhase = 'combat';
  saveProgress();
  return state.actIndex;
}

export function resolveEnding() {
  if (state.daoHeart >= 30) return ENDINGS.qinglian;
  if (state.daoHeart <= -30) return ENDINGS.chisha;
  return ENDINGS.taixu;
}

export function recordEnding(endingId) {
  if (ENDINGS[endingId] && !state.endingUnlocked.includes(endingId)) {
    state.endingUnlocked.push(endingId);
    saveProgress();
  }
  return [...state.endingUnlocked];
}

export function recordCombatStats(runStats, isVictory = false) {
  const add = runStats || {};
  state.stats = {
    kills: (state.stats.kills || 0) + (add.kills || 0),
    perfectDodges: (state.stats.perfectDodges || 0) + (add.perfectDodges || 0),
    elapsed: (state.stats.elapsed || 0) + (add.elapsed || 0),
    damageDealt: (state.stats.damageDealt || 0) + (add.damageDealt || 0),
    skillsUsed: (state.stats.skillsUsed || 0) + (add.skillsUsed || 0)
  };
  if (state.stats.kills > state.bestRecord.kills) state.bestRecord.kills = state.stats.kills;
  if (state.stats.perfectDodges > state.bestRecord.perfectDodges) state.bestRecord.perfectDodges = state.stats.perfectDodges;
  if (isVictory && state.actIndex >= MAX_ACT) {
    if (state.bestRecord.time <= 0 || state.stats.elapsed < state.bestRecord.time) state.bestRecord.time = state.stats.elapsed;
    state.bestRecord.daoHeart = state.daoHeart;
  }
  saveProgress();
  return state.stats;
}

export function setMuted(muted) {
  state.muted = Boolean(muted);
  saveProgress();
}

export function computePlayerStats() {
  const realm = REALMS[state.realmIndex] || REALMS[0];
  let maxHp = PLAYER_BASE.hp + realm.hpBonus;
  let maxMp = PLAYER_BASE.mp + realm.mpBonus;
  let swordDamage = PLAYER_BASE.swordDamage * realm.atkMult;
  let swordCount = PLAYER_BASE.swordCount;
  let speed = PLAYER_BASE.speed;
  let dashCooldown = PLAYER_BASE.dashCooldown;
  let critChance = PLAYER_BASE.critChance;
  let damageReduce = PLAYER_BASE.damageReduce;

  const perkFlags = {
    pierceBlade: false, comboFrenzy: false, wanjianReturn: false, baguaThunder: false,
    shenleiChain: false, timestopEcho: false, dashInkbomb: false,
    lifeSteal: 0, shieldBreakBonus: 0, mpRegenMult: 1, cdMult: 1, comboMaxBonus: 0.35
  };

  for (const c of state.choices) {
    const m = CHOICE_MODS[c.optionId];
    if (!m) continue;
    if (m.hp) maxHp += m.hp;
    if (m.dr) damageReduce += m.dr;
    if (m.dmgMult) swordDamage *= m.dmgMult;
    if (m.crit) critChance += m.crit;
    if (m.spdMult) speed *= m.spdMult;
    if (m.mpRegen) perkFlags.mpRegenMult *= m.mpRegen;
    if (m.cdMult) perkFlags.cdMult *= m.cdMult;
    if (m.lifeSteal) perkFlags.lifeSteal += m.lifeSteal;
  }

  for (const perkId of state.perks) {
    const fx = PERKS.find((p) => p.id === perkId)?.effects;
    if (!fx) continue;
    if (fx.swordCountAdd) swordCount += fx.swordCountAdd;
    if (fx.swordDamageMult) swordDamage *= fx.swordDamageMult;
    if (fx.maxHpAdd) maxHp += fx.maxHpAdd;
    if (fx.damageReduceAdd) damageReduce += fx.damageReduceAdd;
    if (fx.critChanceAdd) critChance += fx.critChanceAdd;
    if (fx.dashCdMult) dashCooldown *= fx.dashCdMult;
    if (fx.speedMult) speed *= fx.speedMult;
    if (fx.mpRegenMult) perkFlags.mpRegenMult *= fx.mpRegenMult;
    if (fx.cdMult) perkFlags.cdMult *= fx.cdMult;
    if (fx.lifeSteal) perkFlags.lifeSteal += fx.lifeSteal;
    if (fx.shieldBreakBonus) perkFlags.shieldBreakBonus += fx.shieldBreakBonus;
    if (fx.comboMaxBonus) perkFlags.comboMaxBonus = Math.max(perkFlags.comboMaxBonus, fx.comboMaxBonus);
    for (const k of ['pierceBlade', 'comboFrenzy', 'wanjianReturn', 'baguaThunder', 'shenleiChain', 'timestopEcho', 'dashInkbomb']) {
      if (fx[k]) perkFlags[k] = true;
    }
  }

  return {
    ...PLAYER_BASE,
    maxHp: Math.round(maxHp),
    maxMp: Math.round(maxMp),
    startMp: Math.min(Math.round(maxMp), PLAYER_BASE.startMp + Math.floor(state.realmIndex * 10)),
    swordDamage: Math.round(swordDamage),
    swordCount,
    speed: Math.round(speed),
    dashCooldown: Math.max(0.45, Number(dashCooldown.toFixed(2))),
    critChance: Math.min(0.85, Number(critChance.toFixed(3))),
    damageReduce: Math.min(0.65, Number(damageReduce.toFixed(3))),
    daoStyle: state.daoStyle,
    realmName: realm.name,
    realmIndex: state.realmIndex,
    perkFlags
  };
}

export function saveProgress() {
  try {
    if (typeof localStorage === 'undefined') return false;
    const { actIndex, stagePhase, realmIndex, daoHeart, daoStyle, choices, perks, stats, endingUnlocked, muted, bestRecord } = state;
    state.hasSave = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 2, actIndex, stagePhase, realmIndex, daoHeart, daoStyle, choices, perks, stats, endingUnlocked, muted, bestRecord
    }));
    return true;
  } catch {
    return false;
  }
}

export function loadProgress() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!data || typeof data !== 'object' || data.version !== 2) return null;
    state = {
      ...createInitialState(),
      actIndex: clampAct(data.actIndex),
      stagePhase: VALID_PHASES.has(data.stagePhase) ? data.stagePhase : 'pre',
      realmIndex: Number.isInteger(data.realmIndex) ? Math.min(REALMS.length - 1, Math.max(0, data.realmIndex)) : 0,
      daoHeart: clampDao(Number(data.daoHeart) || 0),
      daoStyle: data.daoStyle === 'qinglian' || data.daoStyle === 'chisha' ? data.daoStyle : 'taixu',
      choices: Array.isArray(data.choices) ? data.choices : [],
      perks: Array.isArray(data.perks) ? data.perks : [],
      stats: { ...emptyStats(), ...(data.stats || {}) },
      endingUnlocked: sanitizeEndings(data.endingUnlocked),
      muted: Boolean(data.muted),
      hasSave: true,
      bestRecord: { ...defaultBest(), ...(data.bestRecord || {}) }
    };
    return state;
  } catch {
    return null;
  }
}

export function hasSavedGame() {
  try {
    if (typeof localStorage === 'undefined') return false;
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return Boolean(data && typeof data === 'object' && data.version === 2);
  } catch {
    return false;
  }
}
