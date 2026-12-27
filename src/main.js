import { ACTS } from './data/story.js';
import { REALMS } from './data/skills.js';
import * as state from './core/state.js';
import * as audio from './core/audio.js';
import { CombatEngine } from './combat/engine.js';
import { createStoryUI } from './ui/storyUI.js';
import { createHud } from './ui/hud.js';

const canvas = document.querySelector('#combat-canvas');
const hudEl = document.querySelector('#hud-layer');
const storyEl = document.querySelector('#story-layer');

const storyUI = createStoryUI(storyEl);
let scene = 'TITLE'; // TITLE | STORY_PRE | CHOICE | REPLY | COMBAT | PAUSE | STORY_POST | RESULT

const initialSave = state.hasSavedGame() ? state.loadProgress() : null;
if (initialSave) audio.setMuted(initialSave.muted);

function unlockAudio() {
  audio.unlock();
}

const hud = createHud(hudEl, {
  onFirstGesture: unlockAudio,
  onMove: (dx, dy) => engine.setMoveInput(dx, dy),
  onDash: () => {
    if (scene === 'COMBAT') engine.triggerDash();
  },
  onSkill: (id) => {
    if (scene !== 'COMBAT') return;
    const res = engine.triggerSkill(id);
    if (!res.ok) {
      if (res.reason === 'locked') hud.showToast(`突破【${res.label}】后解锁（后续阶段开放）`);
      else if (res.reason === 'mp') hud.showToast('灵力不足');
    }
  },
  onToggleMute: () => {
    unlockAudio();
    const next = !state.getState().muted;
    state.setMuted(next);
    audio.setMuted(next);
    hud.setMuted(next);
    if (!next) audio.playClick();
  },
  onTogglePause: () => togglePause()
});

hud.setMuted(state.getState().muted);

const engine = new CombatEngine({
  canvas,
  audio,
  onHudUpdate: (snap) => hud.update(snap),
  onVictory: (runStats) => handleVictory(runStats),
  onDefeat: (runStats) => handleDefeat(runStats)
});

function showTitleScene() {
  scene = 'TITLE';
  engine.stop();
  hud.setVisible(false);
  const s = state.getState();
  storyUI.showTitle({
    hasSave: state.hasSavedGame(),
    bestRecord: s.bestRecord,
    onStart: () => {
      unlockAudio();
      audio.playClick();
      state.resetRun(true);
      startPreStory(0);
    },
    onContinue: () => {
      unlockAudio();
      audio.playClick();
      state.loadProgress();
      audio.setMuted(state.getState().muted);
      hud.setMuted(state.getState().muted);
      startCombat(0);
    }
  });
}

function startPreStory(actIndex = 0) {
  const act = ACTS[actIndex] || ACTS[0];
  scene = 'STORY_PRE';
  hud.setVisible(false);
  storyUI.showDialogue({
    actTitle: act.title,
    lines: act.preDialogue,
    onComplete: () => showChoiceScene(act)
  });
}

function showChoiceScene(act) {
  scene = 'CHOICE';
  storyUI.showChoice({
    actTitle: act.title,
    prompt: act.choice.prompt,
    options: act.choice.options,
    onSelect: (option) => {
      audio.playClick();
      state.applyChoice(act.id, option);
      scene = 'REPLY';
      const replyLines = act.choiceReplies?.[option.id] || [];
      storyUI.showDialogue({
        actTitle: act.title,
        lines: replyLines,
        onComplete: () => startCombat(act.index)
      });
    }
  });
}

function startCombat(actIndex = 0) {
  scene = 'COMBAT';
  storyUI.hideAll();
  hud.setVisible(true);
  hud.setMuted(state.getState().muted);
  engine.start({ actIndex });
}

function togglePause() {
  if (scene === 'COMBAT') {
    scene = 'PAUSE';
    engine.setPaused(true);
    hud.resetInput();
    const s = state.getState();
    const realmName = REALMS[s.realmIndex]?.name || '炼气';
    storyUI.showPause({
      daoHeart: s.daoHeart,
      daoStyle: s.daoStyle,
      realm: realmName,
      onResume: () => {
        audio.playClick();
        scene = 'COMBAT';
        storyUI.hideAll();
        engine.setPaused(false);
      },
      onRestart: () => {
        audio.playClick();
        startCombat(0);
      },
      onTitle: () => {
        audio.playClick();
        showTitleScene();
      }
    });
  } else if (scene === 'PAUSE') {
    audio.playClick();
    scene = 'COMBAT';
    storyUI.hideAll();
    engine.setPaused(false);
  }
}

function handleVictory(runStats) {
  audio.playVictory();
  state.recordCombatStats(runStats, true);
  hud.setVisible(false);
  const act = ACTS[0];
  scene = 'STORY_POST';
  storyUI.showDialogue({
    actTitle: act.title,
    lines: act.postDialogue,
    onComplete: () => {
      if (state.getState().realmIndex < 1) state.advanceRealm();
      state.saveProgress();
      showResultScene(true, act.nextTeaser);
    }
  });
}

function handleDefeat(runStats) {
  audio.playDefeat();
  state.recordCombatStats(runStats, false);
  hud.setVisible(false);
  showResultScene(false, '');
}

function showResultScene(victory, nextTeaser) {
  scene = 'RESULT';
  const s = state.getState();
  storyUI.showResult({
    victory,
    stats: s.stats,
    daoHeart: s.daoHeart,
    daoStyle: s.daoStyle,
    realm: REALMS[s.realmIndex]?.name || '炼气',
    nextTeaser,
    onRetry: () => {
      audio.playClick();
      startCombat(0);
    },
    onTitle: () => {
      audio.playClick();
      showTitleScene();
    }
  });
}

window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('resize', () => engine.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scene === 'COMBAT') togglePause();
});

showTitleScene();
