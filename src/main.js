import { ACTS, ENDINGS } from './data/story.js';
import { REALMS } from './data/skills.js';
import * as state from './core/state.js';
import * as audio from './core/audio.js';
import { CombatEngine } from './combat/engine.js';
import { createStoryUI } from './ui/storyUI.js';
import { createOverlays } from './ui/overlays.js';
import { createHud } from './ui/hud.js';

const storyEl = document.querySelector('#story-layer');
const storyUI = createStoryUI(storyEl);
const overlays = createOverlays(storyEl);

let scene = 'TITLE'; // TITLE|ACT_SPLASH|STORY_PRE|CHOICE|CHOICE_REPLY|COMBAT|PAUSE|STORY_POST|BREAKTHROUGH|DEFEAT|ENDING
let currentActIndex = 0;
let currentAmbient = null;
let bossActive = false;

const initialSave = state.loadProgress();
if (initialSave) audio.setMuted(initialSave.muted);

const setAmbient = (mode) => {
  if (currentAmbient === mode) return;
  currentAmbient = mode;
  audio.startAmbient(mode);
};
const unlockAudio = () => {
  audio.unlock();
  if (currentAmbient) audio.startAmbient(currentAmbient);
};
const clearOverlays = () => { storyUI.hideAll(); overlays.hideAll(); };
const enterOverlayScene = (nextScene, ambientMode) => {
  scene = nextScene;
  bossActive = false;
  engine.stop();
  hud.setVisible(false);
  clearOverlays();
  setAmbient(ambientMode);
};

const hud = createHud(document.querySelector('#hud-layer'), {
  onFirstGesture: unlockAudio,
  onMove: (dx, dy) => engine.setMoveInput(dx, dy),
  onDash: () => { if (scene === 'COMBAT') engine.triggerDash(); },
  onSkill: (id) => {
    if (scene !== 'COMBAT') return;
    const res = engine.triggerSkill(id);
    if (!res.ok) hud.showToast(res.reason === 'mp' ? '灵力不足' : res.reason === 'locked' ? `突破【${res.label}】后解锁` : '');
  },
  onToggleMute: () => {
    unlockAudio();
    const next = !state.getState().muted;
    state.setMuted(next);
    audio.setMuted(next);
    hud.setMuted(next);
    if (!next) {
      if (currentAmbient) audio.startAmbient(currentAmbient);
      audio.playClick();
    }
  },
  onTogglePause: () => togglePause()
});
hud.setMuted(state.getState().muted);

const engine = new CombatEngine({
  canvas: document.querySelector('#combat-canvas'),
  audio,
  onHudUpdate: (snap) => {
    hud.update(snap);
    if (scene === 'COMBAT' && Boolean(snap.boss) !== bossActive) {
      bossActive = Boolean(snap.boss);
      setAmbient(bossActive ? 'boss' : 'combat');
    }
  },
  onVictory: (runStats) => handleVictory(runStats),
  onDefeat: (runStats) => handleDefeat(runStats)
});

function showTitleScene() {
  enterOverlayScene('TITLE', 'title');
  const s = state.getState();
  storyUI.showTitle({
    hasSave: Boolean(s.hasSave || state.hasSavedGame()),
    savedActIndex: s.actIndex || 0,
    unlockedCount: (s.endingUnlocked || []).length,
    bestRecord: s.bestRecord,
    onStart: () => { unlockAudio(); audio.playClick(); state.startNewRun(); startActSplash(0); },
    onContinue: () => {
      unlockAudio();
      audio.playClick();
      const loaded = state.loadProgress() || state.getState();
      audio.setMuted(loaded.muted);
      hud.setMuted(loaded.muted);
      const act = loaded.actIndex || 0;
      if (loaded.stagePhase === 'combat') startCombat(act);
      else if (loaded.stagePhase === 'breakthrough') openBreakthroughScene(act);
      else startActSplash(act);
    }
  });
}

function startActSplash(actIndex = 0) {
  const act = ACTS[actIndex] || ACTS[0];
  currentActIndex = act.index;
  state.setActIndex(act.index);
  state.setStagePhase('pre');
  enterOverlayScene('ACT_SPLASH', 'story');
  overlays.showActSplash({
    actNum: act.index + 1,
    title: act.title,
    subtitle: act.subtitle,
    realmName: REALMS[state.getState().realmIndex]?.name || '炼气',
    onDone: () => startPreStory(act.index)
  });
}

function startPreStory(actIndex = 0) {
  const act = ACTS[actIndex] || ACTS[0];
  currentActIndex = act.index;
  enterOverlayScene('STORY_PRE', 'story');
  storyUI.showDialogue({ actTitle: act.title, lines: act.preDialogue, onComplete: () => showChoiceScene(act) });
}

function showChoiceScene(act) {
  scene = 'CHOICE';
  clearOverlays();
  setAmbient('story');
  storyUI.showChoice({
    actTitle: act.title,
    prompt: act.choice.prompt,
    daoHeart: state.getState().daoHeart,
    options: act.choice.options,
    onSelect: (option) => {
      audio.playClick();
      state.applyChoice(act.id, option);
      scene = 'CHOICE_REPLY';
      storyUI.showDialogue({
        actTitle: act.title,
        lines: act.choiceReplies?.[option.id] || [],
        onComplete: () => startCombat(act.index)
      });
    }
  });
}

function startCombat(actIndex = 0) {
  currentActIndex = actIndex;
  state.setActIndex(actIndex);
  state.setStagePhase('combat');
  scene = 'COMBAT';
  bossActive = false;
  clearOverlays();
  hud.setVisible(true);
  hud.setMuted(state.getState().muted);
  setAmbient('combat');
  engine.start({ actIndex });
}

function togglePause() {
  if (scene === 'COMBAT') {
    scene = 'PAUSE';
    engine.setPaused(true);
    hud.resetInput();
    const s = state.getState();
    overlays.showPause({
      daoHeart: s.daoHeart,
      daoStyle: s.daoStyle,
      realm: REALMS[s.realmIndex]?.name || '炼气',
      actTitle: (ACTS[currentActIndex] || ACTS[0]).title,
      ownedPerks: s.perks,
      onResume: () => { audio.playClick(); scene = 'COMBAT'; clearOverlays(); engine.setPaused(false); },
      onRestartAct: () => { audio.playClick(); state.retryCurrentAct(); startCombat(currentActIndex); },
      onTitle: () => { audio.playClick(); showTitleScene(); }
    });
  } else if (scene === 'PAUSE') {
    audio.playClick();
    scene = 'COMBAT';
    clearOverlays();
    engine.setPaused(false);
  }
}

function openBreakthroughScene(actIndex = currentActIndex) {
  const targetRealmIdx = Math.min(REALMS.length - 1, actIndex + 1);
  if (state.getState().realmIndex < targetRealmIdx) state.advanceRealm();
  state.setStagePhase('breakthrough');
  const curIdx = state.getState().realmIndex;
  enterOverlayScene('BREAKTHROUGH', 'story');
  audio.playBreakthrough();
  overlays.showBreakthrough({
    fromRealm: REALMS[Math.max(0, curIdx - 1)]?.name || '炼气',
    toRealm: REALMS[curIdx]?.name || '筑基',
    perks: state.rollBreakthroughPerks(3),
    onPick: (perk) => {
      audio.playClick();
      state.pickPerk(perk.id);
      startActSplash(state.advanceToNextAct());
    }
  });
}

function showEndingScene(ending) {
  const chosen = ending || state.resolveEnding();
  const unlocked = state.recordEnding(chosen.id);
  const s = state.getState();
  enterOverlayScene('ENDING', 'ending');
  audio.playEnding(chosen.theme);
  overlays.showEnding({
    ending: chosen,
    stats: s.stats,
    daoHeart: s.daoHeart,
    choices: s.choices,
    perks: s.perks,
    unlockedCount: unlocked.length,
    onReplay: () => { audio.playClick(); state.startNewRun(); startActSplash(0); },
    onTitle: () => { audio.playClick(); showTitleScene(); }
  });
}

function handleVictory(runStats) {
  audio.playVictory();
  state.recordCombatStats(runStats, true);
  const act = ACTS[currentActIndex] || ACTS[0];
  enterOverlayScene('STORY_POST', 'story');
  storyUI.showDialogue({
    actTitle: act.title,
    lines: act.postDialogue,
    onComplete: () => {
      if (act.index >= ACTS.length - 1) {
        if (state.getState().realmIndex < REALMS.length - 1) state.advanceRealm();
        showEndingScene(state.resolveEnding());
      } else {
        openBreakthroughScene(act.index);
      }
    }
  });
}

function handleDefeat(runStats) {
  audio.playDefeat();
  state.recordCombatStats(runStats, false);
  enterOverlayScene('DEFEAT', 'story');
  overlays.showDefeat({
    actTitle: (ACTS[currentActIndex] || ACTS[0]).title,
    stats: state.getState().stats,
    onRetryAct: () => { audio.playClick(); state.retryCurrentAct(); startCombat(currentActIndex); },
    onTitle: () => { audio.playClick(); showTitleScene(); }
  });
}

if (new URLSearchParams(location.search).get('qa') === '1') {
  window.__qa = {
    jumpToAct: (idx = 0) => {
      const clamped = Math.max(0, Math.min(ACTS.length - 1, Number(idx) || 0));
      while (state.getState().realmIndex < clamped) state.advanceRealm();
      startCombat(clamped);
    },
    triggerBreakthrough: () => openBreakthroughScene(currentActIndex),
    previewEnding: (endingId) => showEndingScene(ENDINGS[endingId] || state.resolveEnding()),
    winCurrentCombat: () => engine.forceVictoryForTest(),
    forceBossPhase: (phaseNum) => engine.forceBossPhaseForTest(phaseNum)
  };
}

window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('resize', () => engine.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'COMBAT') togglePause(); });

showTitleScene();
