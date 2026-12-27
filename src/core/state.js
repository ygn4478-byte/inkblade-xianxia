import { PLAYER_BASE, REALMS } from '../data/skills.js';

const SAVE_KEY = 'inkblade_save_v1';

function emptyStats() {
  return { kills: 0, perfectDodges: 0, elapsed: 0, damageDealt: 0, skillsUsed: 0 };
}

function defaultBest() {
  return { kills: 0, time: 0, perfectDodges: 0, daoHeart: 0 };
}

export function createInitialState() {
  return {
    actIndex: 0,
    realmIndex: 0,
    daoHeart: 0,
    daoStyle: 'taixu',
    choices: [],
    perks: [],
    muted: false,
    hasSave: false,
    bestRecord: defaultBest(),
    stats: emptyStats()
  };
}

let state = createInitialState();

function clampDao(value) {
  return Math.max(-100, Math.min(100, Math.round(value)));
}

function deriveStyle(daoHeart, preferred) {
  if (daoHeart >= 15) return 'qinglian';
  if (daoHeart <= -15) return 'chisha';
  return preferred || 'taixu';
}

export function getState() {
  return state;
}

export function resetRun(keepMeta = true) {
  const best = keepMeta ? { ...state.bestRecord } : defaultBest();
  const muted = keepMeta ? state.muted : false;
  const hasSave = keepMeta ? state.hasSave : false;
  state = createInitialState();
  state.bestRecord = best;
  state.muted = muted;
  state.hasSave = hasSave;
  return state;
}

export function applyChoice(actId, option) {
  if (!option) return state;
  state.choices = state.choices.filter((c) => c.actId !== actId);
  state.choices.push({ actId, optionId: option.id, label: option.label, style: option.style });
  state.daoHeart = clampDao(state.daoHeart + (option.daoDelta || 0));
  state.daoStyle = deriveStyle(state.daoHeart, option.style);
  saveProgress();
  return state;
}

export function advanceRealm() {
  if (state.realmIndex < REALMS.length - 1) {
    state.realmIndex += 1;
  }
  return REALMS[state.realmIndex];
}

export function recordCombatStats(runStats, isVictory = false) {
  state.stats = {
    kills: runStats.kills || 0,
    perfectDodges: runStats.perfectDodges || 0,
    elapsed: runStats.elapsed || 0,
    damageDealt: runStats.damageDealt || 0,
    skillsUsed: runStats.skillsUsed || 0
  };
  if (state.stats.kills > state.bestRecord.kills) {
    state.bestRecord.kills = state.stats.kills;
  }
  if (state.stats.perfectDodges > state.bestRecord.perfectDodges) {
    state.bestRecord.perfectDodges = state.stats.perfectDodges;
  }
  if (isVictory) {
    const prev = state.bestRecord.time;
    if (prev <= 0 || state.stats.elapsed < prev) {
      state.bestRecord.time = state.stats.elapsed;
    }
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
  let critChance = PLAYER_BASE.critChance;
  let damageReduce = PLAYER_BASE.damageReduce;

  const pickedLotus = state.choices.some((c) => c.optionId === 'protect_lotus');
  const pickedInk = state.choices.some((c) => c.optionId === 'devour_ink');

  if (pickedLotus) {
    maxHp += 25;
    damageReduce += 0.12;
  }
  if (pickedInk) {
    swordDamage *= 1.22;
    critChance += 0.15;
  }

  return {
    ...PLAYER_BASE,
    maxHp: Math.round(maxHp),
    maxMp: Math.round(maxMp),
    startMp: Math.min(Math.round(maxMp), PLAYER_BASE.startMp),
    swordDamage: Math.round(swordDamage),
    critChance: Math.min(0.85, critChance),
    damageReduce: Math.min(0.6, damageReduce),
    daoStyle: state.daoStyle,
    realmName: realm.name,
    realmIndex: state.realmIndex
  };
}

export function saveProgress() {
  try {
    const payload = {
      actIndex: state.actIndex,
      realmIndex: state.realmIndex,
      daoHeart: state.daoHeart,
      daoStyle: state.daoStyle,
      choices: state.choices,
      perks: state.perks,
      muted: state.muted,
      bestRecord: state.bestRecord
    };
    state.hasSave = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    state = {
      ...createInitialState(),
      actIndex: Number.isInteger(data.actIndex) ? data.actIndex : 0,
      realmIndex: Number.isInteger(data.realmIndex) ? Math.min(REALMS.length - 1, Math.max(0, data.realmIndex)) : 0,
      daoHeart: clampDao(Number(data.daoHeart) || 0),
      daoStyle: data.daoStyle === 'qinglian' || data.daoStyle === 'chisha' ? data.daoStyle : 'taixu',
      choices: Array.isArray(data.choices) ? data.choices : [],
      perks: Array.isArray(data.perks) ? data.perks : [],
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
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}
