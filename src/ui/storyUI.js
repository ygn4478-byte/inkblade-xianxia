function formatTime(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function daoLabel(daoStyle, daoHeart) {
  const sign = daoHeart > 0 ? `+${daoHeart}` : `${daoHeart}`;
  if (daoStyle === 'qinglian') return `青莲 (${sign})`;
  if (daoStyle === 'chisha') return `赤煞 (${sign})`;
  return `太虚 (${sign})`;
}

export function createStoryUI(container) {
  let keyCleanup = null;
  let typeTimer = 0;

  function clearHandlers() {
    if (keyCleanup) {
      keyCleanup();
      keyCleanup = null;
    }
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = 0;
    }
  }

  function hideAll() {
    clearHandlers();
    container.innerHTML = '';
  }

  function showTitle({ hasSave, bestRecord, onStart, onContinue }) {
    hideAll();
    const bestHtml = hasSave && bestRecord && (bestRecord.kills > 0 || bestRecord.time > 0)
      ? `<div class="title-best">最佳记录 · 斩敌 ${bestRecord.kills} · 闪避 ${bestRecord.perfectDodges}${bestRecord.time > 0 ? ` · ${formatTime(bestRecord.time)}` : ''}</div>`
      : '';

    container.innerHTML = `
      <section class="overlay-backdrop title-screen">
        <div class="title-emblem">
          <div class="title-sub">水墨暗黑修仙动作</div>
          <h1 class="title-calligraphy">墨剑问心</h1>
          <span class="wax-seal">斩墨证道</span>
          ${bestHtml}
        </div>
        <div class="title-actions">
          <button id="btn-start" class="ink-btn primary" type="button">踏入仙途</button>
          ${hasSave ? '<button id="btn-continue" class="ink-btn ghost" type="button">继续修行</button>' : ''}
          <div class="title-hint">移动：WASD / 方向键 / 左下摇杆<br/>瞬步：空格 / Shift / 右下按钮 · 万剑：J / 1</div>
        </div>
      </section>
    `;

    container.querySelector('#btn-start')?.addEventListener('click', () => onStart?.());
    container.querySelector('#btn-continue')?.addEventListener('click', () => onContinue?.());
  }

  function showDialogue({ actTitle, lines, onComplete }) {
    hideAll();
    if (!lines || lines.length === 0) {
      onComplete?.();
      return;
    }
    let idx = 0;
    let charIdx = 0;
    let typing = true;

    container.innerHTML = `
      <section class="overlay-backdrop dialogue-screen">
        <div class="act-banner">${actTitle || ''}</div>
        <div class="dialogue-card">
          <div class="speaker-row">
            <span id="dlg-seal" class="speaker-seal"></span>
            <span id="dlg-speaker" class="speaker-name"></span>
          </div>
          <p id="dlg-text" class="dialogue-text"></p>
          <div class="dialogue-next">点击或空格继续 ▸</div>
        </div>
      </section>
    `;

    const elSeal = container.querySelector('#dlg-seal');
    const elSpeaker = container.querySelector('#dlg-speaker');
    const elText = container.querySelector('#dlg-text');

    function startLine() {
      if (typeTimer) clearInterval(typeTimer);
      const line = lines[idx];
      elSeal.textContent = line.seal || '道';
      elSpeaker.textContent = line.speaker || '';
      elText.textContent = '';
      charIdx = 0;
      typing = true;
      typeTimer = setInterval(() => {
        charIdx += 1;
        elText.textContent = line.text.slice(0, charIdx);
        if (charIdx >= line.text.length) {
          clearInterval(typeTimer);
          typeTimer = 0;
          typing = false;
        }
      }, 31);
    }

    function advance() {
      const line = lines[idx];
      if (!line) return;
      if (typing) {
        if (typeTimer) clearInterval(typeTimer);
        typeTimer = 0;
        elText.textContent = line.text;
        typing = false;
        return;
      }
      idx += 1;
      if (idx >= lines.length) {
        hideAll();
        onComplete?.();
      } else {
        startLine();
      }
    }

    const screen = container.querySelector('.dialogue-screen');
    screen?.addEventListener('click', advance);
    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    keyCleanup = () => window.removeEventListener('keydown', onKey);
    startLine();
  }

  function showChoice({ actTitle, prompt, options, onSelect }) {
    hideAll();
    const cardsHtml = (options || []).map((opt) => `
      <button class="choice-card ${opt.style || ''}" type="button" data-id="${opt.id}">
        <div class="choice-title">
          <span>${opt.label}</span>
          <span class="choice-tag">道心 ${opt.daoDelta > 0 ? `+${opt.daoDelta}` : opt.daoDelta}</span>
        </div>
        <div class="choice-summary">${opt.summary}</div>
        <div class="choice-buff">${opt.buffText}</div>
      </button>
    `).join('');

    container.innerHTML = `
      <section class="overlay-backdrop choice-screen">
        <div class="act-banner">${actTitle || ''}</div>
        <div class="choice-prompt">${prompt || ''}</div>
        <div class="choice-list">${cardsHtml}</div>
      </section>
    `;

    container.querySelectorAll('.choice-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = options.find((o) => o.id === btn.dataset.id);
        if (picked) {
          hideAll();
          onSelect?.(picked);
        }
      });
    });
  }

  function showPause({ daoHeart, daoStyle, realm, onResume, onRestart, onTitle }) {
    hideAll();
    container.innerHTML = `
      <section class="overlay-backdrop modal-screen">
        <div class="modal-card">
          <h2 class="modal-title">暂歇悟道</h2>
          <p class="modal-sub">境界：${realm} · 道心：${daoLabel(daoStyle, daoHeart)}</p>
          <div class="modal-actions">
            <button id="btn-resume" class="ink-btn primary" type="button">继续斩煞</button>
            <button id="btn-restart" class="ink-btn ghost" type="button">重开此幕</button>
            <button id="btn-title" class="ink-btn ghost" type="button">返回封面</button>
          </div>
        </div>
      </section>
    `;
    container.querySelector('#btn-resume')?.addEventListener('click', () => onResume?.());
    container.querySelector('#btn-restart')?.addEventListener('click', () => onRestart?.());
    container.querySelector('#btn-title')?.addEventListener('click', () => onTitle?.());
  }

  function showResult({ victory, stats, daoHeart, daoStyle, realm, nextTeaser, onRetry, onTitle }) {
    hideAll();
    const title = victory ? '破境凯旋' : '道消身陨';
    const sub = victory ? `突破境界：${realm} · 道心：${daoLabel(daoStyle, daoHeart)}` : `止步第一幕 · 道心：${daoLabel(daoStyle, daoHeart)}`;
    container.innerHTML = `
      <section class="overlay-backdrop modal-screen">
        <div class="modal-card">
          <h2 class="modal-title ${victory ? '' : 'defeat'}">${title}</h2>
          <p class="modal-sub">${sub}</p>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-val">${stats?.kills || 0}</div><div class="stat-lbl">斩除妖煞</div></div>
            <div class="stat-box"><div class="stat-val">${formatTime(stats?.elapsed || 0)}</div><div class="stat-lbl">历时</div></div>
            <div class="stat-box"><div class="stat-val">${stats?.perfectDodges || 0}</div><div class="stat-lbl">剑意时停</div></div>
            <div class="stat-box"><div class="stat-val">${stats?.damageDealt || 0}</div><div class="stat-lbl">总伤害</div></div>
          </div>
          ${victory && nextTeaser ? `<div class="teaser-box">${nextTeaser}</div>` : ''}
          <div class="modal-actions">
            <button id="btn-retry" class="ink-btn primary" type="button">${victory ? '再战第一幕' : '重振剑心'}</button>
            <button id="btn-title" class="ink-btn ghost" type="button">返回封面</button>
          </div>
        </div>
      </section>
    `;
    container.querySelector('#btn-retry')?.addEventListener('click', () => onRetry?.());
    container.querySelector('#btn-title')?.addEventListener('click', () => onTitle?.());
  }

  return { showTitle, showDialogue, showChoice, showPause, showResult, hideAll };
}
