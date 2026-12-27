const CN_NUM = ['一', '二', '三', '四'];

function formatTime(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function choiceDeltaLabel(opt) {
  if (opt.pullTowardZero) return `归中 ${opt.pullTowardZero}`;
  const d = opt.daoDelta || 0;
  return `道心 ${d > 0 ? `+${d}` : d}`;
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

  function showTitle({ hasSave, savedActIndex = 0, unlockedCount = 0, bestRecord, onStart, onContinue }) {
    hideAll();
    const actNum = CN_NUM[Math.max(0, Math.min(3, savedActIndex))] || '一';
    const bestHtml = bestRecord && (bestRecord.kills > 0 || bestRecord.time > 0)
      ? `<div class="title-best">最佳 · 斩敌 ${bestRecord.kills} · 时停 ${bestRecord.perfectDodges}${bestRecord.time > 0 ? ` · ${formatTime(bestRecord.time)}` : ''}</div>`
      : '';

    container.innerHTML = `
      <section class="overlay-backdrop title-screen">
        <div class="title-top-badge">已证结局 ${unlockedCount}/3</div>
        <div class="title-emblem">
          <div class="title-sub">水墨暗黑修仙动作</div>
          <h1 class="title-calligraphy">墨剑问心</h1>
          <span class="wax-seal">斩墨证道</span>
          ${bestHtml}
        </div>
        <div class="title-actions">
          <button id="btn-start" class="ink-btn primary" type="button">踏入仙途</button>
          ${hasSave ? `<button id="btn-continue" class="ink-btn ghost" type="button">继续修行（第${actNum}幕）</button>` : ''}
          <div class="title-hint">移动：WASD / 方向键 / 左下摇杆 · 瞬步：空格 / Shift<br/>神通：万剑 J/1 · 八卦 K/2 · 神雷 L/3</div>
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
    let done = false;

    container.innerHTML = `
      <section class="overlay-backdrop dialogue-screen">
        <div class="act-banner">${actTitle || ''}</div>
        <button id="btn-dlg-skip" class="dlg-skip-btn" type="button" aria-label="跳过当前对话">跳过</button>
        <div class="dialogue-card">
          <div class="speaker-row">
            <span id="dlg-seal" class="speaker-seal"></span>
            <span id="dlg-speaker" class="speaker-name"></span>
            <span id="dlg-progress" class="dialogue-progress"></span>
          </div>
          <p id="dlg-text" class="dialogue-text"></p>
          <div class="dialogue-next">点击或空格继续 ▸</div>
        </div>
      </section>
    `;

    const elSeal = container.querySelector('#dlg-seal');
    const elSpeaker = container.querySelector('#dlg-speaker');
    const elProgress = container.querySelector('#dlg-progress');
    const elText = container.querySelector('#dlg-text');

    function finishBlock() {
      if (done) return;
      done = true;
      hideAll();
      onComplete?.();
    }

    function startLine() {
      if (typeTimer) clearInterval(typeTimer);
      const line = lines[idx];
      elSeal.textContent = line.seal || '道';
      elSpeaker.textContent = line.speaker || '';
      if (elProgress) elProgress.textContent = `${idx + 1}/${lines.length}`;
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
      }, 29);
    }

    function advance() {
      if (done) return;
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
      if (idx >= lines.length) finishBlock();
      else startLine();
    }

    container.querySelector('#btn-dlg-skip')?.addEventListener('click', (e) => {
      e.stopPropagation();
      finishBlock();
    });
    container.querySelector('.dialogue-screen')?.addEventListener('click', advance);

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

  function showChoice({ actTitle, prompt, daoHeart = 0, options = [], onSelect }) {
    hideAll();
    const clamped = Math.max(-100, Math.min(100, Number(daoHeart) || 0));
    const pct = Math.round(((clamped + 100) / 200) * 100);
    const scoreText = clamped > 0 ? `+${clamped}` : String(clamped);
    const countClass = options.length >= 3 ? 'is-triple' : '';

    const cardsHtml = options.map((opt) => `
      <button class="choice-card ${opt.style || ''}" type="button" data-id="${opt.id}">
        <div class="choice-title">
          <span>${opt.label}</span>
          <span class="choice-tag">${choiceDeltaLabel(opt)}</span>
        </div>
        <div class="choice-summary">${opt.summary}</div>
        <div class="choice-buff">${opt.buffText}</div>
      </button>
    `).join('');

    container.innerHTML = `
      <section class="overlay-backdrop choice-screen ${countClass}">
        <div class="act-banner">${actTitle || ''}</div>
        <div class="dao-meter" aria-label="道心倾向">
          <div class="dao-meter-labels">
            <span class="dao-side left">煞心</span>
            <span class="dao-score">道心 ${scoreText}</span>
            <span class="dao-side right">剑心</span>
          </div>
          <div class="dao-track">
            <span class="dao-zero"></span>
            <span class="dao-pointer" style="left: ${pct}%"></span>
          </div>
        </div>
        <div class="choice-prompt">${prompt || ''}</div>
        <div class="choice-list ${countClass}">${cardsHtml}</div>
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

  return { showTitle, showDialogue, showChoice, hideAll };
}
