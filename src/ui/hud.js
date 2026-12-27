export function createHud(container, handlers = {}) {
  const hpFill = container.querySelector('#hp-fill');
  const hpText = container.querySelector('#hp-text');
  const mpFill = container.querySelector('#mp-fill');
  const mpText = container.querySelector('#mp-text');
  const realmBadge = container.querySelector('#realm-badge');
  const waveBadge = container.querySelector('#wave-badge');
  const bossBar = container.querySelector('#boss-bar');
  const bossName = container.querySelector('#boss-name');
  const bossPhaseTag = container.querySelector('#boss-phase-tag');
  const bossStunTag = container.querySelector('#boss-stun-tag');
  const bossHpFill = container.querySelector('#boss-hp-fill');
  const bossHpText = container.querySelector('#boss-hp-text');
  const bossTicks = container.querySelector('#boss-ticks');
  const bossShieldWrap = container.querySelector('#boss-shield-wrap');
  const bossShieldFill = container.querySelector('#boss-shield-fill');
  const bossShieldText = container.querySelector('#boss-shield-text');
  const comboPill = container.querySelector('#combo-pill');
  const toastBadge = container.querySelector('#toast-badge');
  const btnMute = container.querySelector('#btn-mute');
  const btnPause = container.querySelector('#btn-pause');
  const joyZone = container.querySelector('#joystick-zone');
  const joyBase = container.querySelector('#joystick-base');
  const joyKnob = container.querySelector('#joystick-knob');
  const btnDash = container.querySelector('#btn-dash');
  const skillBtns = {
    wanjian: container.querySelector('#btn-skill-wanjian'),
    bagua: container.querySelector('#btn-skill-bagua'),
    shenlei: container.querySelector('#btn-skill-shenlei')
  };

  let visible = false;
  let toastTimer = 0;
  let joyPointerId = null;
  let joyOrigin = { x: 0, y: 0 };
  let joyVec = { x: 0, y: 0 };
  let renderedMaxPhases = 0;
  const keys = new Set();
  const MAX_JOY_R = 38;

  function showToast(msg, ms = 1400) {
    if (!toastBadge) return;
    toastBadge.textContent = msg;
    toastBadge.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBadge.classList.add('hidden'), ms);
  }

  function pushMove() {
    let kx = 0;
    let ky = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;
    const dx = kx !== 0 || ky !== 0 ? kx : joyVec.x;
    const dy = kx !== 0 || ky !== 0 ? ky : joyVec.y;
    handlers.onMove?.(dx, dy);
  }

  function resetInput() {
    keys.clear();
    joyPointerId = null;
    joyVec = { x: 0, y: 0 };
    joyBase?.classList.add('hidden');
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    handlers.onMove?.(0, 0);
  }

  function setVisible(flag) {
    visible = Boolean(flag);
    container.classList.toggle('hidden', !visible);
    container.setAttribute('aria-hidden', String(!visible));
    if (!visible) resetInput();
  }

  function setMuted(muted) {
    const isMuted = Boolean(muted);
    btnMute?.querySelector('.ico-on')?.classList.toggle('hidden', isMuted);
    btnMute?.querySelector('.ico-off')?.classList.toggle('hidden', !isMuted);
    btnMute?.setAttribute('aria-pressed', String(isMuted));
  }

  function renderBossTicks(maxPhases) {
    if (!bossTicks || maxPhases === renderedMaxPhases) return;
    renderedMaxPhases = maxPhases;
    if (maxPhases <= 1) {
      bossTicks.innerHTML = '';
      return;
    }
    const marks = [];
    for (let i = 1; i < maxPhases; i += 1) {
      const pct = Math.round((i / maxPhases) * 1000) / 10;
      marks.push(`<i class="boss-tick" style="left: ${pct}%"></i>`);
    }
    bossTicks.innerHTML = marks.join('');
  }

  function updateCdBtn(btn, cd, maxCd) {
    if (!btn) return;
    const overlay = btn.querySelector('.cd-overlay');
    const num = btn.querySelector('.cd-num');
    const onCd = cd > 0.05;
    const pct = maxCd > 0 ? Math.min(100, (cd / maxCd) * 100) : 0;
    btn.classList.toggle('on-cd', onCd);
    if (overlay) overlay.style.height = `${pct}%`;
    if (num) num.textContent = onCd ? `${cd.toFixed(1)}` : '';
  }

  function updateBoss(boss) {
    if (!bossBar) return;
    if (!boss) {
      bossBar.classList.add('hidden');
      return;
    }
    bossBar.classList.remove('hidden');
    if (bossName) bossName.textContent = boss.name;
    if (bossPhaseTag) {
      const maxP = boss.maxPhases || 1;
      bossPhaseTag.textContent = maxP > 1 ? `P${boss.phase || 1}/${maxP}` : '';
      bossPhaseTag.classList.toggle('hidden', maxP <= 1);
    }
    if (bossStunTag) bossStunTag.classList.toggle('hidden', !boss.stunned);
    bossBar.classList.toggle('is-stunned', Boolean(boss.stunned));
    const bPct = boss.maxHp > 0 ? Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)) : 0;
    if (bossHpFill) bossHpFill.style.width = `${bPct}%`;
    if (bossHpText) bossHpText.textContent = `${boss.hp}/${boss.maxHp}`;
    renderBossTicks(boss.maxPhases || 1);

    const hasShield = boss.maxShield > 0 && boss.shield > 0;
    if (bossShieldWrap) {
      bossShieldWrap.classList.toggle('hidden', !hasShield);
      if (hasShield) {
        const sPct = Math.max(0, Math.min(100, (boss.shield / boss.maxShield) * 100));
        if (bossShieldFill) bossShieldFill.style.width = `${sPct}%`;
        if (bossShieldText) bossShieldText.textContent = `天道护盾 ${boss.shield}/${boss.maxShield}`;
      }
    }
  }

  function update(snap) {
    if (!snap) return;
    const hpPct = snap.maxHp > 0 ? Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100)) : 0;
    const mpPct = snap.maxMp > 0 ? Math.max(0, Math.min(100, (snap.mp / snap.maxMp) * 100)) : 0;
    if (hpFill) hpFill.style.width = `${hpPct}%`;
    if (hpText) hpText.textContent = `${snap.hp}/${snap.maxHp}`;
    if (mpFill) mpFill.style.width = `${mpPct}%`;
    if (mpText) mpText.textContent = `${snap.mp}/${snap.maxMp}`;
    if (realmBadge) realmBadge.textContent = snap.realmName;
    if (waveBadge) waveBadge.textContent = snap.boss ? '首领战' : `第${snap.waveIndex}/${snap.waveTotal}波`;

    if (comboPill) {
      if (snap.combo >= 3) {
        comboPill.textContent = `连斩 ×${snap.combo}`;
        comboPill.classList.remove('hidden');
      } else {
        comboPill.classList.add('hidden');
      }
    }

    updateBoss(snap.boss);
    updateCdBtn(btnDash, snap.dashCd, snap.dashMaxCd);

    const skillList = Object.values(snap.skills || {});
    for (const s of skillList) {
      const btn = skillBtns[s.id];
      if (!btn) continue;
      const locked = Boolean(s.locked);
      btn.classList.toggle('sealed', locked);
      btn.disabled = locked;
      btn.setAttribute('aria-disabled', String(locked));
      const lowMp = !locked && snap.mp < s.mpCost;
      btn.classList.toggle('low-mp', lowMp);
      btn.classList.toggle('ready', !locked && !lowMp && s.cd <= 0.05);
      updateCdBtn(btn, locked ? 0 : s.cd, s.maxCd);
    }
  }

  const onJoyDown = (e) => {
    if (!visible || joyPointerId !== null) return;
    e.preventDefault();
    joyPointerId = e.pointerId;
    const rect = container.getBoundingClientRect();
    joyOrigin = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    if (joyBase) {
      joyBase.style.left = `${joyOrigin.x}px`;
      joyBase.style.top = `${joyOrigin.y}px`;
      joyBase.classList.remove('hidden');
    }
    joyZone.setPointerCapture?.(e.pointerId);
    handlers.onFirstGesture?.();
  };
  const onJoyMove = (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    const rect = container.getBoundingClientRect();
    const dx = (e.clientX - rect.left) - joyOrigin.x;
    const dy = (e.clientY - rect.top) - joyOrigin.y;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, MAX_JOY_R);
    const ang = d > 0 ? Math.atan2(dy, dx) : 0;
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    if (joyKnob) joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    joyVec = { x: kx / MAX_JOY_R, y: ky / MAX_JOY_R };
    pushMove();
  };
  const onJoyEnd = (e) => {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    joyVec = { x: 0, y: 0 };
    joyBase?.classList.add('hidden');
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    pushMove();
  };

  joyZone?.addEventListener('pointerdown', onJoyDown);
  joyZone?.addEventListener('pointermove', onJoyMove);
  joyZone?.addEventListener('pointerup', onJoyEnd);
  joyZone?.addEventListener('pointercancel', onJoyEnd);

  const onDashDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    handlers.onFirstGesture?.();
    handlers.onDash?.();
  };
  btnDash?.addEventListener('pointerdown', onDashDown);

  const skillDownHandlers = {};
  Object.entries(skillBtns).forEach(([id, btn]) => {
    const fn = (e) => {
      e.preventDefault();
      e.stopPropagation();
      handlers.onFirstGesture?.();
      handlers.onSkill?.(id);
    };
    skillDownHandlers[id] = fn;
    btn?.addEventListener('pointerdown', fn);
  });

  const onMuteClick = (e) => { e.stopPropagation(); handlers.onToggleMute?.(); };
  const onPauseClick = (e) => { e.stopPropagation(); handlers.onTogglePause?.(); };
  btnMute?.addEventListener('click', onMuteClick);
  btnPause?.addEventListener('click', onPauseClick);

  const onKeyDown = (e) => {
    if (!visible) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    handlers.onFirstGesture?.();
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      keys.add(e.code);
      pushMove();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') handlers.onDash?.();
    else if (e.code === 'KeyJ' || e.code === 'Digit1') handlers.onSkill?.('wanjian');
    else if (e.code === 'KeyK' || e.code === 'Digit2') handlers.onSkill?.('bagua');
    else if (e.code === 'KeyL' || e.code === 'Digit3') handlers.onSkill?.('shenlei');
    else if (e.code === 'KeyP' || e.code === 'Escape') handlers.onTogglePause?.();
  };
  const onKeyUp = (e) => {
    if (keys.delete(e.code)) pushMove();
  };
  const onContextMenu = (e) => {
    if (!visible) return;
    e.preventDefault();
    handlers.onFirstGesture?.();
    handlers.onDash?.();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  container.parentElement?.addEventListener('contextmenu', onContextMenu);

  function destroy() {
    if (toastTimer) clearTimeout(toastTimer);
    joyZone?.removeEventListener('pointerdown', onJoyDown);
    joyZone?.removeEventListener('pointermove', onJoyMove);
    joyZone?.removeEventListener('pointerup', onJoyEnd);
    joyZone?.removeEventListener('pointercancel', onJoyEnd);
    btnDash?.removeEventListener('pointerdown', onDashDown);
    Object.entries(skillBtns).forEach(([id, btn]) => btn?.removeEventListener('pointerdown', skillDownHandlers[id]));
    btnMute?.removeEventListener('click', onMuteClick);
    btnPause?.removeEventListener('click', onPauseClick);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    container.parentElement?.removeEventListener('contextmenu', onContextMenu);
  }

  return { setVisible, update, setMuted, resetInput, showToast, destroy };
}
