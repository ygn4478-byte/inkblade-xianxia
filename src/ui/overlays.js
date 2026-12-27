import { PERKS } from '../data/skills.js';

function formatTime(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function daoLabel(daoStyle, daoHeart) {
  const sign = daoHeart > 0 ? `+${daoHeart}` : `${daoHeart}`;
  if (daoStyle === 'qinglian' || daoHeart >= 30) return `青莲 (${sign})`;
  if (daoStyle === 'chisha' || daoHeart <= -30) return `赤煞 (${sign})`;
  return `太虚 (${sign})`;
}

function resolvePerkList(list = []) {
  return list
    .map((item) => (typeof item === 'string' ? PERKS.find((p) => p.id === item) : item))
    .filter(Boolean);
}

const CN_NUM = ['一', '二', '三', '四', '五'];

export function createOverlays(container) {
  let cleanupFn = null;
  let splashTimer = 0;

  function clearActive() {
    if (splashTimer) {
      clearTimeout(splashTimer);
      splashTimer = 0;
    }
    if (cleanupFn) {
      cleanupFn();
      cleanupFn = null;
    }
  }

  function hideAll() {
    clearActive();
    container.innerHTML = '';
  }

  function showActSplash({ actNum = 1, title = '', subtitle = '', realmName = '', onDone }) {
    hideAll();
    const parts = title.split('·').map((s) => s.trim());
    const chapterHeading = parts[1] || parts[0] || title;
    const chapterDetail = parts[2] || subtitle;
    const numChar = CN_NUM[Math.max(0, actNum - 1)] || String(actNum);
    let finished = false;

    container.innerHTML = `
      <section class="overlay-backdrop act-splash" role="dialog" aria-label="${title}">
        <div class="splash-ink-frame">
          <div class="splash-num">第 ${numChar} 幕</div>
          <h2 class="splash-title">${chapterHeading}</h2>
          <div class="splash-divider"></div>
          <p class="splash-sub">${chapterDetail}</p>
          ${realmName ? `<div class="splash-realm">当前境界 · ${realmName}</div>` : ''}
          <div class="splash-skip">点击或空格跳过</div>
        </div>
      </section>
    `;

    const finish = () => {
      if (finished) return;
      finished = true;
      hideAll();
      onDone?.();
    };

    const el = container.querySelector('.act-splash');
    el?.addEventListener('click', finish);
    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    cleanupFn = () => window.removeEventListener('keydown', onKey);
    splashTimer = setTimeout(finish, 1800);
  }

  function showBreakthrough({ fromRealm, toRealm, perks = [], onPick }) {
    hideAll();
    const cardsHtml = perks.map((p) => `
      <button class="perk-card school-${p.school}" type="button" data-perk-id="${p.id}" style="--perk-accent: ${p.color}">
        <div class="perk-card-top">
          <span class="perk-school">${p.schoolLabel}</span>
          <span class="perk-dot"></span>
        </div>
        <div class="perk-name">${p.name}</div>
        <div class="perk-desc">${p.desc}</div>
        <div class="perk-pick-hint">点击悟得</div>
      </button>
    `).join('');

    container.innerHTML = `
      <section class="overlay-backdrop breakthrough-screen" role="dialog" aria-label="破境悟道">
        <div class="breakthrough-head">
          <div class="breakthrough-seal">破境飞升</div>
          <h2 class="breakthrough-title">破境成功：${fromRealm} → ${toRealm}</h2>
          <p class="breakthrough-sub">择一道韵神通，融汇丹田剑海</p>
        </div>
        <div class="perk-grid">${cardsHtml}</div>
      </section>
    `;

    container.querySelectorAll('.perk-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.perkId;
        const picked = perks.find((p) => p.id === id);
        if (picked) {
          hideAll();
          onPick?.(picked);
        }
      });
    });
  }

  function showPause({ daoHeart, daoStyle, realm, actTitle, ownedPerks = [], onResume, onRestartAct, onTitle }) {
    hideAll();
    const resolved = resolvePerkList(ownedPerks);
    const chipsHtml = resolved.length > 0
      ? resolved.map((p) => `<span class="perk-chip school-${p.school}">${p.name}</span>`).join('')
      : '<span class="perk-empty">尚未悟得道韵</span>';

    container.innerHTML = `
      <section class="overlay-backdrop modal-screen" role="dialog" aria-label="暂停">
        <div class="modal-card">
          <h2 class="modal-title">暂歇悟道</h2>
          ${actTitle ? `<div class="modal-act-tag">${actTitle}</div>` : ''}
          <p class="modal-sub">境界：${realm} · 道心：${daoLabel(daoStyle, daoHeart)}</p>
          <div class="perk-chips-wrap">
            <div class="perk-chips-label">已悟道韵 (${resolved.length})</div>
            <div class="perk-chips">${chipsHtml}</div>
          </div>
          <div class="modal-actions">
            <button id="btn-resume" class="ink-btn primary" type="button">继续斩煞</button>
            <button id="btn-restart-act" class="ink-btn ghost" type="button">重开此幕</button>
            <button id="btn-title" class="ink-btn ghost" type="button">返回封面</button>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-resume')?.addEventListener('click', () => onResume?.());
    container.querySelector('#btn-restart-act')?.addEventListener('click', () => onRestartAct?.());
    container.querySelector('#btn-title')?.addEventListener('click', () => onTitle?.());
  }

  function showDefeat({ actTitle = '', stats = {}, onRetryAct, onTitle }) {
    hideAll();
    container.innerHTML = `
      <section class="overlay-backdrop modal-screen" role="dialog" aria-label="道消身陨">
        <div class="modal-card defeat-card">
          <h2 class="modal-title defeat">道消身陨</h2>
          <p class="modal-sub">${actTitle ? `止步于 · ${actTitle}` : '本幕未能度劫'}（保留过往境界与道韵）</p>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-val">${stats.kills || 0}</div><div class="stat-lbl">斩除妖煞</div></div>
            <div class="stat-box"><div class="stat-val">${formatTime(stats.elapsed || 0)}</div><div class="stat-lbl">历时</div></div>
            <div class="stat-box"><div class="stat-val">${stats.perfectDodges || 0}</div><div class="stat-lbl">剑意时停</div></div>
            <div class="stat-box"><div class="stat-val">${stats.damageDealt || 0}</div><div class="stat-lbl">总伤害</div></div>
          </div>
          <div class="modal-actions">
            <button id="btn-retry-act" class="ink-btn primary" type="button">再战此幕</button>
            <button id="btn-title" class="ink-btn ghost" type="button">返回封面</button>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-retry-act')?.addEventListener('click', () => onRetryAct?.());
    container.querySelector('#btn-title')?.addEventListener('click', () => onTitle?.());
  }

  function showEnding({ ending, stats = {}, daoHeart = 0, choices = [], perks = [], unlockedCount = 1, onReplay, onTitle }) {
    hideAll();
    const theme = ending?.theme || 'taixu';
    const parasHtml = (ending?.paragraphs || []).map((t) => `<p class="ending-para">${t}</p>`).join('');
    const choicesHtml = choices.length > 0
      ? choices.map((c) => `<span class="summary-chip style-${c.style || 'taixu'}">${c.label}</span>`).join('')
      : '<span class="perk-empty">无尘无执</span>';
    const resolvedPerks = resolvePerkList(perks);

    container.innerHTML = `
      <section class="overlay-backdrop ending-screen theme-${theme}" role="dialog" aria-label="${ending?.name || '结局'}">
        <div class="ending-scroll">
          <div class="ending-scroll-inner">
            <div class="ending-top-meta">
              <span class="ending-unlocked-badge">已证结局 ${unlockedCount}/3</span>
              <span class="ending-dao-val">终局道心 ${daoHeart > 0 ? `+${daoHeart}` : daoHeart}</span>
            </div>
            <div class="ending-seal-wrap">
              <span class="ending-wax-seal">${ending?.seal || '道'}</span>
            </div>
            <h2 class="ending-title">${ending?.name || '一剑证道'}</h2>
            <p class="ending-subtitle">${ending?.subtitle || ''}</p>
            <div class="ending-poems">${parasHtml}</div>
            <div class="ending-divider"></div>
            <div class="stats-grid compact">
              <div class="stat-box"><div class="stat-val">${stats.kills || 0}</div><div class="stat-lbl">斩敌</div></div>
              <div class="stat-box"><div class="stat-val">${formatTime(stats.elapsed || 0)}</div><div class="stat-lbl">总历时</div></div>
              <div class="stat-box"><div class="stat-val">${stats.perfectDodges || 0}</div><div class="stat-lbl">剑意时停</div></div>
              <div class="stat-box"><div class="stat-val">${resolvedPerks.length}</div><div class="stat-lbl">所悟道韵</div></div>
            </div>
            <div class="ending-choices-row">${choicesHtml}</div>
            <div class="modal-actions ending-actions">
              <button id="btn-replay" class="ink-btn primary" type="button">再入轮回</button>
              <button id="btn-ending-title" class="ink-btn ghost" type="button">返回封面</button>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-replay')?.addEventListener('click', () => onReplay?.());
    container.querySelector('#btn-ending-title')?.addEventListener('click', () => onTitle?.());
  }

  return { showActSplash, showBreakthrough, showPause, showDefeat, showEnding, hideAll };
}
