// js/ui.js
// Рендеринг винтажного следственного стола 4x4, карандашных связей, фазы Ордера на арест,
// Лидерборда, Ателье стилей (Stars), мини-игры «Взлом сейфа», Карьеры и модальных окон.

import { getUiIcon, getCharacterIcon } from './art.js';
import {
  MAX_AD_HINTS,
  MEDALS_CATALOG,
  THEMES_CATALOG,
  FRAMES_CATALOG,
  THREADS_CATALOG,
  STAMPS_CATALOG,
  getRankInfo,
} from './state.js';
import { SAFE_MAX_ATTEMPTS } from './minigame.js';

let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayerDialog(dialog) {
  if (!dialog || !dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

export class GameUI {
  constructor() {
    this.el = {
      app: document.getElementById('app'),
      splash: document.getElementById('app-splash'),
      splashBarFill: document.getElementById('splash-bar-fill'),
      splashStatus: document.getElementById('splash-status'),
      caseNum: document.getElementById('hud-case-num'),
      timer: document.getElementById('hud-timer'),
      lives: document.getElementById('hud-lives'),
      btnLeaderboard: document.getElementById('btn-leaderboard'),
      btnCareer: document.getElementById('btn-career'),
      btnArchive: document.getElementById('btn-archive'),
      btnSettings: document.getElementById('btn-settings'),

      duelBanner: document.getElementById('duel-banner'),
      duelBannerText: document.getElementById('duel-banner-text'),
      btnDuelCancel: document.getElementById('btn-duel-cancel'),

      cluePanel: document.getElementById('clue-panel'),
      clueCaseTitle: document.getElementById('clue-case-title'),
      btnHardcore: document.getElementById('btn-hardcore'),
      hardcorePillText: document.getElementById('hardcore-pill-text'),
      clueComboPill: document.getElementById('clue-combo-pill'),
      clueTag: document.getElementById('clue-tag'),
      clueText: document.getElementById('clue-text'),
      clueProgress: document.getElementById('clue-progress'),
      clueMeterFill: document.getElementById('clue-meter-fill'),
      mastermindTraitsBar: document.getElementById('mastermind-traits-bar'),

      boardMat: document.getElementById('board-mat'),
      grid: document.getElementById('board-grid'),
      threadOverlay: document.getElementById('thread-overlay'),

      decisionDock: document.getElementById('decision-dock'),
      selectedLabel: document.getElementById('selected-card-label'),
      selectedDesc: document.getElementById('selected-card-desc'),
      decisionButtons: document.getElementById('decision-buttons'),
      arrestActions: document.getElementById('arrest-actions'),
      btnClean: document.getElementById('btn-clean'),
      btnEvidence: document.getElementById('btn-evidence'),
      btnArrest: document.getElementById('btn-arrest'),

      btnHint: document.getElementById('btn-hint'),
      btnHintIcon: document.getElementById('btn-hint-icon'),
      btnHintText: document.getElementById('btn-hint-text'),
      btnSafe: document.getElementById('btn-safe'),
      safeNotifyDot: document.getElementById('safe-notify-dot'),
      btnNight: document.getElementById('btn-night'),
      btnNightText: document.getElementById('btn-night-text'),
      btnShop: document.getElementById('btn-shop'),
      toast: document.getElementById('toast'),

      // Победа
      winModal: document.getElementById('win-modal'),
      winCaseSubtitle: document.getElementById('win-case-subtitle'),
      winCaseNum: document.getElementById('win-case-num'),
      winCulpritArt: document.getElementById('win-culprit-art'),
      winCulpritName: document.getElementById('win-culprit-name'),
      winCulpritRole: document.getElementById('win-culprit-role'),
      winTime: document.getElementById('win-time'),
      winRating: document.getElementById('win-rating'),
      winCombo: document.getElementById('win-combo'),
      winXp: document.getElementById('win-xp'),
      winPromoBanner: document.getElementById('win-promo-banner'),
      winNextCountdown: document.getElementById('win-next-countdown'),
      winMinimap: document.getElementById('win-minimap'),
      btnChallengeFriend: document.getElementById('btn-challenge-friend'),
      btnNextNight: document.getElementById('btn-next-night'),
      btnNextNightText: document.getElementById('btn-next-night-text'),
      btnShare: document.getElementById('btn-share'),

      // Лидерборд
      leaderboardModal: document.getElementById('leaderboard-modal'),
      lbTabAlltime: document.getElementById('lb-tab-alltime'),
      lbTabDaily: document.getElementById('lb-tab-daily'),
      lbFormulaNote: document.getElementById('lb-formula-note'),
      lbList: document.getElementById('lb-list'),
      btnLbCustomize: document.getElementById('btn-lb-customize'),
      btnLbInvite: document.getElementById('btn-lb-invite'),

      // Мини-игры: Сейф + Блиц-допрос + Кроссворд дня
      safeModal: document.getElementById('safe-modal'),
      miniTabSafe: document.getElementById('mini-tab-safe'),
      miniTabBlitz: document.getElementById('mini-tab-blitz'),
      miniTabCrossword: document.getElementById('mini-tab-crossword'),
      miniPanelSafe: document.getElementById('mini-panel-safe'),
      miniPanelBlitz: document.getElementById('mini-panel-blitz'),
      miniPanelCrossword: document.getElementById('mini-panel-crossword'),
      cwProgress: document.getElementById('cw-progress'),
      btnCwHint: document.getElementById('btn-cw-hint'),
      cwClueBadge: document.getElementById('cw-clue-badge'),
      cwClueText: document.getElementById('cw-clue-text'),
      cwGridWrap: document.getElementById('cw-grid-wrap'),
      cwGrid: document.getElementById('cw-grid'),
      cwNativeInput: document.getElementById('cw-native-input'),
      safeDesc: document.getElementById('safe-desc'),
      safeAttemptsLabel: document.getElementById('safe-attempts-label'),
      safeDials: document.getElementById('safe-dials'),
      safeDigitTracker: document.getElementById('safe-digit-tracker'),
      safeHistory: document.getElementById('safe-history'),
      btnSafeSubmit: document.getElementById('btn-safe-submit'),
      btnSafeRetryAd: document.getElementById('btn-safe-retry-ad'),
      blitzProgress: document.getElementById('blitz-progress'),
      blitzTimer: document.getElementById('blitz-timer'),
      blitzQuestion: document.getElementById('blitz-question'),
      btnBlitzStart: document.getElementById('btn-blitz-start'),
      blitzAnswerRow: document.getElementById('blitz-answer-row'),
      btnBlitzTrue: document.getElementById('btn-blitz-true'),
      btnBlitzFalse: document.getElementById('btn-blitz-false'),

      // Магазин Ателье (Stars)
      shopModal: document.getElementById('shop-modal'),
      shopTabThemes: document.getElementById('shop-tab-themes'),
      shopTabThreads: document.getElementById('shop-tab-threads'),
      shopTabFrames: document.getElementById('shop-tab-frames'),
      shopTabPacks: document.getElementById('shop-tab-packs'),
      shopContent: document.getElementById('shop-content'),
      shopStatusNote: document.getElementById('shop-status-note'),

      // Карьера
      careerModal: document.getElementById('career-modal'),
      careerTitle: document.getElementById('career-title'),
      careerXpLabel: document.getElementById('career-xp-label'),
      careerNextRank: document.getElementById('career-next-rank'),
      careerXpFill: document.getElementById('career-xp-fill'),
      careerRating: document.getElementById('career-rating'),
      careerStreak: document.getElementById('career-streak'),
      careerTokens: document.getElementById('career-tokens'),
      careerShields: document.getElementById('career-shields'),
      careerMinigames: document.getElementById('career-minigames'),
      careerStarsBal: document.getElementById('career-stars-bal'),
      btnWithdrawGift: document.getElementById('btn-withdraw-gift'),
      careerTasksList: document.getElementById('career-tasks-list'),
      careerRefsCount: document.getElementById('career-refs-count'),
      careerRefsList: document.getElementById('career-refs-list'),
      careerBonusCard: document.getElementById('career-bonus-card'),
      careerBonusDesc: document.getElementById('career-bonus-desc'),
      btnShareBonusLink: document.getElementById('btn-share-bonus-link'),
      btnInviteFriend: document.getElementById('btn-invite-friend'),
      careerMedals: document.getElementById('career-medals'),
      btnCareerDaily: document.getElementById('btn-career-daily'),
      btnCareerNight: document.getElementById('btn-career-night'),

      // Настройки кабинета
      settingsModal: document.getElementById('settings-modal'),
      settingSound: document.getElementById('setting-sound'),
      settingHaptics: document.getElementById('setting-haptics'),
      settingParticles: document.getElementById('setting-particles'),
      settingNotify: document.getElementById('setting-notify'),
      settingRefNotify: document.getElementById('setting-ref-notify'),
      settingHardcore: document.getElementById('setting-hardcore'),
      btnSettingsShop: document.getElementById('btn-settings-shop'),
      btnSettingsRestart: document.getElementById('btn-settings-restart'),

      // Поражение и архив
      loseModal: document.getElementById('lose-modal'),
      loseDesc: document.getElementById('lose-desc'),
      loseRevealed: document.getElementById('lose-revealed'),
      loseTime: document.getElementById('lose-time'),
      btnRestoreLife: document.getElementById('btn-restore-life'),
      btnRestoreLifeText: document.getElementById('btn-restore-life-text'),
      btnRestart: document.getElementById('btn-restart'),
      btnRestartText: document.getElementById('btn-restart-text'),

      archiveModal: document.getElementById('archive-modal'),
      archTabCampaign: document.getElementById('arch-tab-campaign'),
      archTabDaily: document.getElementById('arch-tab-daily'),
      archiveList: document.getElementById('archive-list'),
      archiveUnlockBox: document.getElementById('archive-unlock-box'),
      btnUnlockArchive: document.getElementById('btn-unlock-archive'),
    };

    this.cardEls = [];
    this.toastTimer = null;
    this._lastState = null;
    this._lastLives = null;
    this._activeSafeSlot = 0;
    this._lastThreadKey = '';
    this._lastMatSize = '';
    this._injectStaticIcons();
    this._setupDialogEnhancements();

    if (typeof ResizeObserver !== 'undefined' && this.el.boardMat) {
      this._boardResizeObserver = new ResizeObserver(() => {
        if (this._lastState) {
          this.renderThreads(this._lastState, true);
        }
      });
      this._boardResizeObserver.observe(this.el.boardMat);
    }

    window.addEventListener('resize', () => {
      if (this._lastState) {
        this.renderThreads(this._lastState, true);
      }
    });
  }

  _injectStaticIcons() {
    const iconSlots = document.querySelectorAll('[data-icon]');
    for (const slot of iconSlots) {
      const name = slot.getAttribute('data-icon');
      slot.innerHTML = getUiIcon(name);
    }
  }

  _setupDialogEnhancements() {
    const dialogs = document.querySelectorAll('dialog.noir-modal');
    for (const dialog of dialogs) {
      // Автоматически добавляем 4 объёмных латунных уголка с винтами на каждую кожаную папку
      if (!dialog.querySelector('.modal-bracket')) {
        ['tl', 'tr', 'bl', 'br'].forEach((pos) => {
          const br = document.createElement('span');
          br.className = `modal-bracket br-${pos}`;
          br.setAttribute('aria-hidden', 'true');
          dialog.appendChild(br);
        });
      }

      if (dialog.getAttribute('closedby') === 'none') {
        // ИСПРАВЛЕН БАГ СОФТЛОКА: запрещаем закрытие lose-modal и ad-modal клавишей Escape!
        dialog.addEventListener('cancel', (event) => {
          event.preventDefault();
        });
      } else {
        dialog.addEventListener('cancel', (event) => {
          event.preventDefault();
          closeTopLayerDialog(dialog);
        });
      }
    }

    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) {
          closeTopLayerDialog(dialog);
        }
      });
    }
  }

  setSplashProgress(pct, statusText) {
    if (this.el.splashBarFill) this.el.splashBarFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    if (this.el.splashStatus && statusText) this.el.splashStatus.textContent = statusText;
  }

  dismissSplash() {
    if (this.el.app) {
      this.el.app.classList.remove('is-entering');
      this.el.app.classList.add('is-ready');
    }
    if (this.el.splash && !this.el.splash.classList.contains('is-hidden')) {
      this.el.splash.classList.add('is-hidden');
      setTimeout(() => this.el.splash?.remove(), 520);
    }
  }

  applyTheme(theme) {
    const allThemeClasses = ['theme-gold', 'theme-emerald', 'theme-crimson', 'theme-midnight'];
    document.body.classList.remove(...allThemeClasses);
    if (theme && theme !== 'default') {
      document.body.classList.add(`theme-${theme}`);
    }
  }

  applyCosmetics(threadStyle = 'classic', stampStyle = 'classic') {
    document.body.dataset.threadStyle = threadStyle || 'classic';
    document.body.dataset.stampStyle = stampStyle || 'classic';
  }

  renderSoundIcon(muted) {
    if (this.el.btnSettings) {
      this.el.btnSettings.classList.toggle('is-muted', muted);
    }
  }

  _setSwitchState(el, isOn) {
    if (!el) return;
    el.classList.toggle('is-on', Boolean(isOn));
    el.setAttribute('aria-checked', String(Boolean(isOn)));
  }

  openSettingsModal(state) {
    this.syncSettingsModal(state);
    if (!this.el.settingsModal.open) {
      this.el.settingsModal.showModal();
    }
  }

  syncSettingsModal(state) {
    this._setSwitchState(this.el.settingSound, !state.profile.muted);
    this._setSwitchState(this.el.settingHaptics, state.profile.hapticsEnabled !== false);
    this._setSwitchState(this.el.settingParticles, state.profile.particlesEnabled !== false);
    this._setSwitchState(this.el.settingNotify, Boolean(state.profile.notificationsEnabled));
    this._setSwitchState(this.el.settingRefNotify, state.profile.refNotificationsEnabled !== false);
    this._setSwitchState(this.el.settingHardcore, state.difficulty === 'hard');
  }

  closeSettingsModal() {
    closeTopLayerDialog(this.el.settingsModal);
  }

  renderHeader(state) {
    const isNight = state.mode === 'night';
    const isCampaign = state.mode === 'campaign';
    document.body.classList.toggle('is-night-shift', isNight);
    document.body.classList.toggle('is-campaign-mode', isCampaign);

    if (this.el.caseNum) {
      this.el.caseNum.textContent = isCampaign
        ? `ОПЕР. #${state.caseNumber}`
        : isNight
          ? `НОЧЬ #${state.caseNumber}`
          : `ДЕЛО #${state.caseNumber}`;
      this.el.caseNum.classList.toggle('is-night', isNight);
      this.el.caseNum.classList.toggle('is-campaign', isCampaign);
    }
    const timerDisplay = state.timeLimitSec > 0
      ? state.formatTime(Math.max(0, state.timeLimitSec - state.elapsedSec))
      : state.formatTime();
    this.renderTimer(timerDisplay);
    this.renderLives(state.lives, state.maxLives, {
      resetTracking: true,
      baseMaxLives: state.baseMaxLives || state.maxLives,
      animateLockout: Boolean(state._justRetried),
    });
    state._justRetried = false;
    this.renderDuelBanner(state);
    this.renderHardcoreToggle(state);
  }

  renderDuelBanner(state) {
    if (!this.el.duelBanner) return;
    const ch = state.activeChallenge;
    if (ch && ch.caseNumber === state.caseNumber) {
      this.el.duelBanner.hidden = false;
      if (this.el.duelBannerText) {
        this.el.duelBannerText.textContent = `Вызов от ${ch.challengerName}: побей ${state.formatTime(ch.targetTimeSec)}!`;
      }
    } else {
      this.el.duelBanner.hidden = true;
    }
  }

  renderHardcoreToggle(state) {
    if (!this.el.btnHardcore || !this.el.hardcorePillText) return;
    const isHard = state.difficulty === 'hard';
    this.el.btnHardcore.classList.toggle('is-hard', isHard);
    this.el.hardcorePillText.textContent = isHard ? 'ХАРД ×1.4' : 'ОБЫЧН.';
  }

  renderTimer(formatted) {
    if (this.el.timer) {
      this.el.timer.textContent = formatted;
    }
  }

  renderLives(lives, maxLives = 3, { animateLoss = false, resetTracking = false, baseMaxLives = maxLives, animateLockout = false } = {}) {
    if (!this.el.lives) return;
    const totalSlots = Math.max(baseMaxLives, maxLives);
    const lostIdx = !resetTracking && animateLoss && this._lastLives !== null && lives < this._lastLives
      ? lives
      : -1;
    this._lastLives = lives;

    let html = '';
    for (let i = 0; i < totalSlots; i++) {
      const isLockedOut = i >= maxLives;
      const active = !isLockedOut && i < lives;
      const shattering = !isLockedOut && i === lostIdx;
      const crossing = isLockedOut && animateLockout && i === maxLives;
      html += `<span class="life-badge ${isLockedOut ? 'is-locked-out' : active ? 'is-active' : 'is-lost'} ${shattering ? 'is-shattering' : ''} ${crossing ? 'is-crossing-out' : ''}" data-life-idx="${i}" aria-hidden="true">${getUiIcon('badge')}</span>`;
    }
    this.el.lives.innerHTML = html;
    this.el.lives.setAttribute('aria-label', `Репутация: ${lives} из ${maxLives}`);

    if (lostIdx >= 0) {
      const header = document.querySelector('.hud-header');
      if (header) {
        header.classList.remove('is-damage-flash');
        void header.offsetWidth;
        header.classList.add('is-damage-flash');
        setTimeout(() => header.classList.remove('is-damage-flash'), 620);
      }
      const lostBadge = this.el.lives.querySelector(`[data-life-idx="${lostIdx}"]`);
      if (lostBadge) {
        setTimeout(() => lostBadge.classList.remove('is-shattering'), 680);
      }
    }
  }

  getLifeBadgeCenter(lifeIdx) {
    const badge = this.el.lives?.querySelector(`[data-life-idx="${lifeIdx}"]`);
    if (!badge) return { x: window.innerWidth * 0.65, y: 36 };
    const r = badge.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  replaceCardVisual(index, card) {
    const el = this.cardEls[index];
    if (!el || !card) return;
    const artWrap = el.querySelector('.card-art-wrap');
    const nameEl = el.querySelector('.card-name');
    const backNameEl = el.querySelector('.card-back-name');
    if (artWrap) artWrap.innerHTML = getCharacterIcon(card.id, card.name);
    if (nameEl) nameEl.textContent = card.name;
    if (backNameEl) backNameEl.textContent = card.name;
    el.setAttribute('aria-label', `${card.name}, ряд ${card.row + 1}, столбец ${card.col + 1}`);
    el.classList.remove('is-burning');
    el.classList.add('is-replaced-in');
    setTimeout(() => el.classList.remove('is-replaced-in'), 520);
  }

  _createCardElement(card, clue, onCardClick, extraClass = 'is-dealing', dealOrder = card.index) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `card ${extraClass}`;
    btn.style.setProperty('--deal-i', String(dealOrder));
    btn.dataset.index = String(card.index);
    btn.setAttribute(
      'aria-label',
      `${card.name}, ряд ${card.row + 1}, столбец ${card.col + 1}`
    );

    const statusClass = card.isEvidence ? 'is-evidence' : 'is-clean';
    const statusLabel = card.isEvidence ? 'УЛИКА' : 'ЧИСТ';

    const forensicBadge =
      card.hasForensic && !card.minigameDone
        ? `<span class="card-forensic-ribbon" title="Полевая экспертиза" aria-hidden="true"></span>`
        : '';

    btn.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-front">
          <div class="card-front-top">
            <span class="card-coord">${card.row + 1}-${card.col + 1}</span>
            ${forensicBadge}
            <span class="card-pin" aria-hidden="true"></span>
          </div>
          <div class="card-art-wrap">
            ${getCharacterIcon(card.id, card.name)}
          </div>
          <span class="card-name">${card.name}</span>
        </div>
        <div class="card-face card-back ${statusClass}">
          <div class="card-back-head">
            <span class="card-coord">${card.row + 1}-${card.col + 1}</span>
            <span class="card-back-pin" aria-hidden="true"></span>
          </div>
          <span class="card-back-name">${card.name}</span>
          <span class="card-back-clue">${clue ? clue.shortText : ''}</span>
          <span class="card-stamp">${statusLabel}</span>
        </div>
      </div>
    `;

    btn.addEventListener('click', () => onCardClick(card.index));
    return btn;
  }

  buildBoard(state, onCardClick) {
    this.el.grid.innerHTML = '';
    this.cardEls = [];
    const cols = state.puzzle.cols || 4;
    const rows = state.puzzle.rows || 4;
    const gridSize = state.puzzle.gridSize || '4x4';

    this.el.grid.style.setProperty('--grid-cols', String(cols));
    this.el.grid.style.setProperty('--grid-rows', String(rows));
    this.el.grid.classList.remove('grid-4x4', 'grid-4x5', 'grid-5x6', 'is-expanded');
    this.el.grid.classList.add(`grid-${gridSize}`);
    document.body.dataset.gridSize = gridSize;

    for (let i = 0; i < state.puzzle.cards.length; i++) {
      const card = state.puzzle.cards[i];
      const clue = state.puzzle.clues[card.index];
      const btn = this._createCardElement(card, clue, onCardClick, 'is-dealing', i);
      this.el.grid.appendChild(btn);
      this.cardEls.push(btn);
    }

    this._lastThreadKey = '';
    this.syncBoard(state);
    setTimeout(() => {
      this.cardEls.forEach((el) => el.classList.remove('is-dealing'));
    }, 680);
    requestAnimationFrame(() => this.renderThreads(state, true));
  }

  /**
   * Ультра-плавная анимация динамического расширения доски 4×4 -> 4×5:
   * вылетают 4 новые карточки Подкрепления Синдиката с золотым сиянием!
   */
  appendExpansionRow(state, onCardClick) {
    if (!state.puzzle || state.puzzle.cards.length <= 16) return;
    if (this.cardEls.length >= 20) return;

    this.el.grid.classList.add('is-expanded');
    if (this.el.boardMat) {
      this.el.boardMat.classList.remove('is-expanding');
      void this.el.boardMat.offsetWidth;
      this.el.boardMat.classList.add('is-expanding');
      setTimeout(() => this.el.boardMat?.classList.remove('is-expanding'), 1100);
    }

    for (let i = 16; i < state.puzzle.cards.length; i++) {
      const card = state.puzzle.cards[i];
      const clue = state.puzzle.clues[card.index];
      const btn = this._createCardElement(card, clue, onCardClick, 'is-reinforce-entering', i - 16);
      this.el.grid.appendChild(btn);
      this.cardEls.push(btn);
    }

    this.syncBoard(state);
    setTimeout(() => {
      for (let i = 16; i < this.cardEls.length; i++) {
        this.cardEls[i]?.classList.remove('is-reinforce-entering');
      }
      this.renderThreads(state, true);
    }, 650);
  }

  syncBoard(state) {
    this._lastState = state;

    const isArrest = state.status === 'arrest';
    const isWon = state.status === 'won';
    const suspectSet = new Set(state.puzzle.suspectEvidenceIndices || []);

    const threadTargetSet = new Set();
    if (!isArrest && !isWon && !state.insightLink && state.inspectedCell !== null && state.revealed.has(state.inspectedCell)) {
      const clue = state.puzzle.clues[state.inspectedCell];
      if (clue && Array.isArray(clue.targets)) {
        for (const t of clue.targets) threadTargetSet.add(t);
      }
    }

    for (let i = 0; i < this.cardEls.length; i++) {
      const el = this.cardEls[i];
      const isRevealed = state.revealed.has(i);
      const isSelected = !isArrest && state.selectedCell === i;
      const isInspected = !isArrest && isRevealed && state.inspectedCell === i;
      const isHighlighted = state.highlightedClues.has(i);
      const isThreadTarget = threadTargetSet.has(i);
      const isInsightTarget = Boolean(state.insightLink && state.insightLink.target === i);

      const isArrestCandidate = isArrest && suspectSet.has(i);
      const isArrestDim = isArrest && !suspectSet.has(i);
      const isArrestSelected = isArrest && state.selectedCell === i;
      const isMastermindCaught = isWon && state.puzzle.mastermindIndex === i;

      el.classList.toggle('is-revealed', isRevealed);
      el.classList.toggle('is-selected', isSelected);
      el.classList.toggle('is-inspected', isInspected);
      el.classList.toggle('is-clue-pulse', isHighlighted);
      el.classList.toggle('is-thread-target', isThreadTarget);
      el.classList.toggle('is-insight-target', isInsightTarget);
      el.classList.toggle('is-arrest-candidate', isArrestCandidate);
      el.classList.toggle('is-arrest-dim', isArrestDim);
      el.classList.toggle('is-arrest-selected', isArrestSelected);
      el.classList.toggle('is-mastermind-caught', isMastermindCaught);

      const cardObj = state.puzzle.cards[i];
      const fBadge = el.querySelector('.card-forensic-ribbon, .card-forensic-badge');
      if (fBadge && cardObj && (cardObj.minigameDone || isRevealed)) {
        fBadge.remove();
      }
      el.classList.toggle('has-forensic', Boolean(cardObj && cardObj.hasForensic && !cardObj.minigameDone && !isRevealed));

      // Если экспертиза на карточке уже пройдена, но карточка ещё не перевёрнута —
      // держим на ней аккуратную бирку с результатом (чтобы игрок не забыл!)
      let verdictEl = el.querySelector('.card-forensic-verdict');
      if (cardObj && cardObj.forensicResult && !isRevealed) {
        if (!verdictEl) {
          verdictEl = document.createElement('span');
          verdictEl.className = 'card-forensic-verdict';
          el.querySelector('.card-front')?.appendChild(verdictEl);
        }
        verdictEl.textContent = cardObj.forensicResult;
        verdictEl.classList.toggle('is-ev', cardObj.forensicResult === 'УЛИКА');
        verdictEl.classList.toggle('is-cl', cardObj.forensicResult === 'ЧИСТ');
      } else if (verdictEl) {
        verdictEl.remove();
      }

      if (isMastermindCaught) {
        const stamp = el.querySelector('.card-stamp');
        if (stamp) stamp.textContent = 'ГЛАВАРЬ';
      }
    }

    this.renderCluePanel(state);
    this.renderDecisionBar(state);
    this.renderBottomBar(state);
    this.renderThreads(state);
  }

  renderThreads(state, forceRedraw = false) {
    const svg = this.el.threadOverlay;
    const mat = this.el.boardMat;
    const grid = this.el.grid;
    if (!svg || !mat || !grid || !state || !state.puzzle) return;

    const matW = mat.clientWidth;
    const matH = mat.clientHeight;
    if (matW === 0 || matH === 0) return;

    const retractExistingGroups = () => {
      const oldGroups = Array.from(svg.querySelectorAll('g.thread-group:not(.is-retracting)'));
      for (const grp of oldGroups) {
        grp.classList.add('is-retracting');
        setTimeout(() => grp.remove(), 250);
      }
    };

    if (state.status === 'arrest' || state.status === 'won') {
      if (this._lastThreadKey !== 'hidden') {
        retractExistingGroups();
        this._lastThreadKey = 'hidden';
      }
      return;
    }

    let mode = 'red';
    let pairs = [];
    let anchorIdx = null;

    if (state.insightLink) {
      mode = 'gold';
      const { target, sources } = state.insightLink;
      const srcList = sources && sources.length > 0 ? sources : [state.puzzle.startCell];
      pairs = srcList.map((s) => [s, target]);
    } else {
      const ownerIdx =
        state.inspectedCell !== null && state.revealed.has(state.inspectedCell)
          ? state.inspectedCell
          : state.puzzle.startCell;
      const clue = state.puzzle.clues[ownerIdx];
      if (clue && Array.isArray(clue.targets) && clue.targets.length > 0) {
        anchorIdx = ownerIdx;
        pairs = clue.targets.map((t) => [ownerIdx, t]);
      }
    }

    const threadStyle = state.profile?.threadStyle || 'classic';
    const sizeKey = `${matW}x${matH}`;
    const threadKey = `${state.caseNumber}|${state.mode}|${state.difficulty}|${threadStyle}|${mode}|${pairs.map((p) => p.join('-')).join(',')}|${sizeKey}`;

    if (!forceRedraw && threadKey === this._lastThreadKey) {
      return;
    }
    const animate = this._lastMatSize === sizeKey || !this._lastThreadKey;
    this._lastThreadKey = threadKey;
    this._lastMatSize = sizeKey;

    svg.setAttribute('viewBox', `0 0 ${matW} ${matH}`);

    // Плавно сматываем старые верёвки при переключении квадрата!
    if (animate) {
      retractExistingGroups();
    } else {
      svg.querySelectorAll('g.thread-group').forEach((g) => g.remove());
    }

    if (pairs.length === 0) return;

    const NS = 'http://www.w3.org/2000/svg';
    const group = document.createElementNS(NS, 'g');
    group.setAttribute('class', `thread-group ${mode === 'gold' ? 'is-gold-mode' : ''}`);

    const gridOffX = grid.offsetLeft;
    const gridOffY = grid.offsetTop;
    const getPinPoint = (idx) => {
      const cardEl = this.cardEls[idx];
      if (!cardEl) return null;
      return {
        x: gridOffX + cardEl.offsetLeft + cardEl.offsetWidth - 8,
        y: gridOffY + cardEl.offsetTop + 9,
      };
    };

    const isGold = mode === 'gold';
    const baseOpacity = isGold ? 0.98 : pairs.length > 5 ? 0.68 : 0.92;

    const drawBraidedRope = (fromIdx, toIdx, idxOrder) => {
      const p1 = getPinPoint(fromIdx);
      const p2 = getPinPoint(toIdx);
      if (!p1 || !p2) return;

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) return;

      // Естественное провисание плетёной верёвки + лёгкий разброс
      const hash = ((fromIdx * 31 + toIdx * 17) % 11) - 5;
      const sag = Math.min(26, dist * 0.14 + 6) + hash * 0.65;
      const cx = (p1.x + p2.x) / 2 + hash * 0.8;
      const cy = (p1.y + p2.y) / 2 + sag;

      const dRope = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      const dShadow = `M ${p1.x.toFixed(1)} ${(p1.y + 3.2).toFixed(1)} Q ${cx.toFixed(1)} ${(cy + 4.4).toFixed(1)} ${p2.x.toFixed(1)} ${(p2.y + 3.2).toFixed(1)}`;
      const delayMs = Math.min(idxOrder * 32, 160);

      // 1. Мягкая объёмная тень верёвки на столе
      const shadow = document.createElementNS(NS, 'path');
      shadow.setAttribute('d', dShadow);
      shadow.setAttribute('pathLength', '1');
      shadow.setAttribute('class', 'rope-shadow');
      shadow.style.opacity = String(baseOpacity * 0.45);
      if (animate) shadow.style.animationDelay = `${delayMs}ms`;
      else { shadow.style.animation = 'none'; shadow.style.strokeDashoffset = '0'; }
      group.appendChild(shadow);

      // 2. Основной плотный шнур
      const core = document.createElementNS(NS, 'path');
      core.setAttribute('d', dRope);
      core.setAttribute('pathLength', '1');
      core.setAttribute('class', `rope-core ${isGold ? 'is-gold' : ''}`);
      core.style.opacity = String(baseOpacity);
      if (animate) core.style.animationDelay = `${delayMs}ms`;
      else { core.style.animation = 'none'; core.style.strokeDashoffset = '0'; }
      group.appendChild(core);

      // 3. Витой блик прядей верёвки (эффект плетёного шпагата!)
      const braid = document.createElementNS(NS, 'path');
      braid.setAttribute('d', dRope);
      braid.setAttribute('class', `rope-braid ${isGold ? 'is-gold' : ''}`);
      braid.style.opacity = String(baseOpacity * 0.72);
      if (animate) braid.style.animationDelay = `${delayMs + 70}ms`;
      else { braid.style.animation = 'none'; braid.style.opacity = String(baseOpacity * 0.72); }
      group.appendChild(braid);

      // 4. Волна-кольцо при попадании верёвки в булавку цели
      if (animate) {
        const ripple = document.createElementNS(NS, 'circle');
        ripple.setAttribute('cx', p2.x.toFixed(1));
        ripple.setAttribute('cy', p2.y.toFixed(1));
        ripple.setAttribute('r', '4');
        ripple.setAttribute('class', `pin-ripple ${isGold ? 'is-gold' : ''}`);
        ripple.style.animationDelay = `${delayMs + 190}ms`;
        group.appendChild(ripple);
      }

      // 5. Объёмная кнопка-гвоздик на целевой карточке
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('cx', p2.x.toFixed(1));
      ring.setAttribute('cy', p2.y.toFixed(1));
      ring.setAttribute('r', isGold ? '5.2' : '4.4');
      ring.setAttribute('class', `rope-pin-head ${isGold ? 'is-gold' : ''}`);
      group.appendChild(ring);

      const glint = document.createElementNS(NS, 'circle');
      glint.setAttribute('cx', (p2.x - 1.2).toFixed(1));
      glint.setAttribute('cy', (p2.y - 1.2).toFixed(1));
      glint.setAttribute('r', '1.2');
      glint.setAttribute('class', 'rope-pin-glint');
      group.appendChild(glint);
    };

    pairs.forEach(([fromIdx, toIdx], idxOrder) => drawBraidedRope(fromIdx, toIdx, idxOrder));

    if (anchorIdx !== null) {
      const origin = getPinPoint(anchorIdx);
      if (origin) {
        const ring = document.createElementNS(NS, 'circle');
        ring.setAttribute('cx', origin.x.toFixed(1));
        ring.setAttribute('cy', origin.y.toFixed(1));
        ring.setAttribute('r', '5.5');
        ring.setAttribute('class', 'rope-pin-head is-anchor');
        group.appendChild(ring);

        const glint = document.createElementNS(NS, 'circle');
        glint.setAttribute('cx', (origin.x - 1.3).toFixed(1));
        glint.setAttribute('cy', (origin.y - 1.3).toFixed(1));
        glint.setAttribute('r', '1.4');
        glint.setAttribute('class', 'rope-pin-glint');
        group.appendChild(glint);
      }
    }

    svg.appendChild(group);
  }

  renderCluePanel(state) {
    const revealedCount = state.revealed.size;
    let foundEvidence = 0;
    for (const idx of state.revealed) {
      if (state.puzzle.cards[idx].isEvidence) foundEvidence++;
    }

    if (this.el.clueCaseTitle) {
      this.el.clueCaseTitle.textContent = state.mode === 'night'
        ? `☾ ${state.puzzle.scenario.title} · ×1.25 XP`
        : state.puzzle.scenario.title;
    }

    if (this.el.clueComboPill) {
      if (state.combo >= 2 && state.status === 'playing') {
        this.el.clueComboPill.hidden = false;
        this.el.clueComboPill.textContent = `×${state.combo}`;
      } else {
        this.el.clueComboPill.hidden = true;
      }
    }

    const totalCards = state.getTotalTargetCells();
    const totalEv = state.expansionActive ? state.puzzle.totalEvidence : state.puzzle.totalBaseEvidence;

    if (this.el.clueProgress) {
      this.el.clueProgress.textContent =
        state.status === 'arrest'
          ? 'ФИНАЛ · АРЕСТ'
          : `${revealedCount}/${totalCards} · УЛИК ${foundEvidence}/${totalEv}`;
    }

    if (this.el.clueMeterFill) {
      const pct = state.status === 'arrest' || state.status === 'won'
        ? 100
        : Math.max(8, Math.round((revealedCount / totalCards) * 100));
      this.el.clueMeterFill.style.width = `${pct}%`;
    }

    this.el.cluePanel.classList.remove('tone-warning', 'tone-success', 'tone-error', 'is-arrest-phase');

    const traits = state.getUnlockedMastermindTraits();
    if (this.el.mastermindTraitsBar) {
      if (state.status === 'arrest') {
        this.el.mastermindTraitsBar.hidden = false;
        this.el.mastermindTraitsBar.innerHTML = traits
          .map((t, i) => `<span class="trait-chip">${i + 1}. ${t}</span>`)
          .join('');
      } else if (traits.length > 0 && !state.statusMessage) {
        this.el.mastermindTraitsBar.hidden = false;
        const latest = traits[traits.length - 1];
        this.el.mastermindTraitsBar.innerHTML = `<span class="trait-chip">ПРИМЕТА ${traits.length}/${state.puzzle.mastermindTraits.length}: ${latest}</span>`;
      } else {
        this.el.mastermindTraitsBar.hidden = true;
        this.el.mastermindTraitsBar.innerHTML = '';
      }
    }

    if (state.status === 'arrest') {
      this.el.cluePanel.classList.add('is-arrest-phase');
      if (state.statusMessage) {
        this.el.cluePanel.classList.add(`tone-${state.statusTone}`);
        this.el.clueTag.textContent = 'ОРДЕР · ОШИБКА';
        this.el.clueText.textContent = state.statusMessage;
      } else {
        this.el.clueTag.textContent = 'ОРДЕР НА АРЕСТ';
        this.el.clueText.textContent = 'Все улики собраны! Вычисли Главаря среди подсвеченных подозреваемых:';
      }
      return;
    }

    if (state.statusMessage) {
      if (state.statusTone !== 'neutral') {
        this.el.cluePanel.classList.add(`tone-${state.statusTone}`);
      }
      this.el.clueTag.textContent =
        state.statusTone === 'warning'
          ? 'ДЕДУКЦИЯ'
          : state.statusTone === 'error'
            ? 'ОШИБКА'
            : 'ОЗАРЕНИЕ';
      this.el.clueText.textContent = state.statusMessage;
      return;
    }

    const targetIdx =
      state.inspectedCell !== null && state.revealed.has(state.inspectedCell)
        ? state.inspectedCell
        : state.puzzle.startCell;
    const card = state.puzzle.cards[targetIdx];
    const clue = state.puzzle.clues[targetIdx];

    this.el.clueTag.textContent = `${card.name.toUpperCase()} [${card.row + 1}-${card.col + 1}]`;
    this.el.clueText.textContent = clue ? clue.text : 'Изучи открытые карточки для вывода.';
  }

  renderDecisionBar(state) {
    const isArrest = state.status === 'arrest';
    const hasSelection = state.selectedCell !== null && (state.status === 'playing' || isArrest);

    if (this.el.decisionButtons) this.el.decisionButtons.hidden = isArrest;
    if (this.el.arrestActions) this.el.arrestActions.hidden = !isArrest;

    if (this.el.decisionDock) {
      this.el.decisionDock.classList.toggle('has-selection', hasSelection);
    }

    const subtypeLabel = (card) => {
      if (card.subtype === 'document') return 'ДОКУМЕНТ';
      if (card.subtype === 'location') return 'ЛОКАЦИЯ';
      if (card.kind === 'suspect') return 'ПОДОЗРЕВАЕМЫЙ';
      return 'ВЕЩДОК';
    };

    if (isArrest) {
      this.el.btnArrest.disabled = !hasSelection;
      if (hasSelection) {
        const card = state.puzzle.cards[state.selectedCell];
        this.el.selectedLabel.innerHTML = `
          <span class="selected-mini-icon">${getCharacterIcon(card.id, '')}</span>
          <span class="selected-kicker">ПОДОЗРЕВАЕМЫЙ</span>
          <strong>${card.name}</strong>
          <span class="coord-chip">${card.row + 1}-${card.col + 1}</span>
        `;
        if (this.el.selectedDesc) {
          this.el.selectedDesc.hidden = !card.desc;
          this.el.selectedDesc.textContent = card.desc || '';
        }
      } else {
        this.el.selectedLabel.innerHTML = `<span class="selected-prompt">Выбери Главаря среди подсвеченных подозреваемых</span>`;
        if (this.el.selectedDesc) this.el.selectedDesc.hidden = true;
      }
      return;
    }

    this.el.btnClean.disabled = !hasSelection;
    this.el.btnEvidence.disabled = !hasSelection;

    if (hasSelection) {
      const card = state.puzzle.cards[state.selectedCell];
      this.el.selectedLabel.innerHTML = `
        <span class="selected-mini-icon">${getCharacterIcon(card.id, '')}</span>
        <span class="selected-kicker">${subtypeLabel(card)}</span>
        <strong>${card.name}</strong>
        <span class="coord-chip">${card.row + 1}-${card.col + 1}</span>
      `;
      if (this.el.selectedDesc) {
        this.el.selectedDesc.hidden = !card.desc;
        this.el.selectedDesc.textContent = card.desc || '';
      }
    } else {
      this.el.selectedLabel.innerHTML = `<span class="selected-prompt">Выбери закрытую карточку для проверки</span>`;
      if (this.el.selectedDesc) this.el.selectedDesc.hidden = true;
    }
  }

  renderBottomBar(state) {
    if (this.el.btnHint && this.el.btnHintText && this.el.btnHintIcon) {
      const freeCharges = state.insightCharges + (state.profile.insightTokens || 0);
      const adLeft = state.getRemainingAdHints();
      const hasFree = freeCharges > 0;
      const exhausted = !hasFree && adLeft <= 0;

      this.el.btnHint.classList.toggle('is-insight-ready', hasFree);
      this.el.btnHint.classList.toggle('is-exhausted', exhausted);
      this.el.btnHintIcon.innerHTML = getUiIcon(hasFree ? 'insight' : 'magnifier');

      if (hasFree) {
        this.el.btnHintText.textContent = `Интуиция (${freeCharges})`;
      } else if (adLeft > 0) {
        this.el.btnHintText.textContent = `Лаб. ${adLeft}/${MAX_AD_HINTS}`;
      } else {
        this.el.btnHintText.textContent = `Лимит 0/${MAX_AD_HINTS}`;
      }
    }

    if (this.el.safeNotifyDot) {
      const safeAvailable =
        state.profile.safeCrackedCase !== state.todayCase ||
        state.profile.blitzClearedCase !== state.todayCase ||
        state.profile.crosswordSolvedCase !== state.todayCase;
      this.el.safeNotifyDot.hidden = !safeAvailable;
    }

    if (this.el.btnNight && this.el.btnNightText) {
      const isNight = state.mode === 'night';
      this.el.btnNight.classList.toggle('is-active', isNight);
      this.el.btnNightText.textContent = isNight ? 'Дело дня' : 'Ночь';
    }
  }

  stampCard(index) {
    const el = this.cardEls[index];
    if (!el) return;
    el.classList.remove('is-just-stamped');
    void el.offsetWidth;
    el.classList.add('is-just-stamped');
    setTimeout(() => el.classList.remove('is-just-stamped'), 700);
  }

  shakeCard(index) {
    const el = this.cardEls[index];
    if (!el) return;
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
    setTimeout(() => el.classList.remove('is-shaking'), 420);
  }

  getCardCenter(index) {
    const el = this.cardEls[index];
    if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }

  showToast(message) {
    if (!this.el.toast) return;
    this.el.toast.textContent = message;
    this.el.toast.classList.add('is-visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, 2600);
  }

  renderNextCountdown(ms) {
    if (!this.el.winNextCountdown) return;
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    this.el.winNextCountdown.textContent = `Новое дело дня через ${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  openWinModal(state) {
    const mm = state.puzzle.cards[state.puzzle.mastermindIndex];
    const reward = state.lastVictoryReward || { earnedXp: 100, earnedRating: 0, promoted: null, newMedals: [] };

    if (this.el.winCaseSubtitle) {
      this.el.winCaseSubtitle.textContent = state.puzzle.scenario.title.toUpperCase();
    }
    if (this.el.winCaseNum) {
      this.el.winCaseNum.textContent =
        state.mode === 'night'
          ? `НОЧНОЕ ДЕЛО #${state.caseNumber} РАСКРЫТО`
          : `ДЕЛО #${state.caseNumber} РАСКРЫТО`;
    }
    if (this.el.winCulpritArt) this.el.winCulpritArt.innerHTML = getCharacterIcon(mm.id, mm.name);
    if (this.el.winCulpritName) this.el.winCulpritName.textContent = mm.name;
    if (this.el.winCulpritRole) this.el.winCulpritRole.textContent = `Организатор ${state.puzzle.scenario.crime}`;
    if (this.el.winTime) this.el.winTime.textContent = state.formatTime();
    if (this.el.winRating) this.el.winRating.textContent = `+${reward.earnedRating || 0}`;
    if (this.el.winCombo) this.el.winCombo.textContent = `×${Math.max(1, state.maxCombo)}`;
    if (this.el.winXp) this.el.winXp.textContent = `+${reward.earnedXp}`;

    if (this.el.winPromoBanner) {
      const notices = [];
      if (reward.seasonCompletedNow) {
        notices.push(`Глава ${reward.seasonCompletedNow.completedSeason} закрыта! +${reward.seasonCompletedNow.bonusXp} XP, открыта Глава ${reward.seasonCompletedNow.nextSeason}`);
      }
      if (reward.duelWonNow) notices.push('Дуэль выиграна! +75 XP и +1 Интуиция');
      if (reward.shieldUsed) notices.push('Щит серии спас твой стрик!');
      if (reward.streakMilestoneReward) notices.push(reward.streakMilestoneReward);
      if (reward.promoted) notices.push(`Новое звание: ${reward.promoted.title}!`);
      if (reward.newMedals && reward.newMedals.length > 0) {
        const firstMedal = MEDALS_CATALOG.find((m) => m.id === reward.newMedals[0]);
        if (firstMedal) notices.push(`Медаль: «${firstMedal.title}»`);
      }
      if (notices.length > 0) {
        this.el.winPromoBanner.hidden = false;
        this.el.winPromoBanner.textContent = notices.join(' · ');
      } else {
        this.el.winPromoBanner.hidden = true;
      }
    }

    if (this.el.btnNextNightText) {
      this.el.btnNextNightText.textContent =
        state.mode === 'night'
          ? `Ночь #${state.profile.nightCaseNumber}`
          : 'Ночная смена';
    }

    if (this.el.winMinimap) {
      this.el.winMinimap.style.gridTemplateColumns = `repeat(${state.puzzle.cols || 4}, 1fr)`;
      this.el.winMinimap.innerHTML = state.puzzle.cards
        .map((c) => {
          const cls = c.isMastermind ? 'is-mastermind' : c.isEvidence ? 'is-evidence' : 'is-clean';
          return `<span class="minimap-cell ${cls}" title="${c.name}"></span>`;
        })
        .join('');
    }

    if (!this.el.winModal.open) this.el.winModal.showModal();
  }

  closeWinModal() {
    closeTopLayerDialog(this.el.winModal);
  }

  /* ==================== ЛИДЕРБОРД ==================== */
  openLeaderboardModal(tab = 'alltime') {
    this.setLeaderboardTab(tab);
    if (!this.el.leaderboardModal.open) {
      this.el.leaderboardModal.showModal();
    }
  }

  closeLeaderboardModal() {
    closeTopLayerDialog(this.el.leaderboardModal);
  }

  setLeaderboardTab(tab) {
    const isDaily = tab === 'daily';
    if (this.el.lbTabAlltime) {
      this.el.lbTabAlltime.classList.toggle('is-active', !isDaily);
      this.el.lbTabAlltime.setAttribute('aria-selected', String(!isDaily));
    }
    if (this.el.lbTabDaily) {
      this.el.lbTabDaily.classList.toggle('is-active', isDaily);
      this.el.lbTabDaily.setAttribute('aria-selected', String(isDaily));
    }
    if (this.el.lbFormulaNote) {
      this.el.lbFormulaNote.textContent = isDaily
        ? 'Спидран сегодняшнего дела: здесь решает только скорость, точность и режим Хардкор!'
        : 'Ветераны с 1-го дня копят базу (+100/день + серия), но быстрое решение даёт до +210 очков и позволяет обогнать топ!';
    }
  }

  renderLeaderboard(entries, tab, selfId, formatTime) {
    if (!this.el.lbList) return;
    if (!entries || entries.length === 0) {
      this.el.lbList.innerHTML = `<div class="empty-note">Пока никто не раскрыл сегодняшнее дело. Стань первым!</div>`;
      return;
    }

    this.el.lbList.innerHTML = entries
      .map((entry, idx) => {
        const pos = idx + 1;
        const isSelf = entry.isSelf || entry.userId === selfId;
        const frameId = entry.frame || 'brass';
        const frameMeta = FRAMES_CATALOG.find((f) => f.id === frameId) || FRAMES_CATALOG[0];
        const scoreVal = tab === 'daily' ? entry.todayRating : entry.rating;
        const subMeta =
          tab === 'daily'
            ? `${entry.todayTimeSec != null ? formatTime(entry.todayTimeSec) : '--:--'} · ${entry.rankTitle || 'Сыщик'}`
            : `Серия ${entry.streak || 0} дн. · ${entry.rankTitle || 'Сыщик'}${entry.tag ? ` · ${entry.tag}` : ''}`;

        const posHtml =
          pos === 1
            ? `<span class="lb-rank-medal is-gold" aria-label="1 место">${getUiIcon('crown')}</span>`
            : pos === 2
              ? `<span class="lb-rank-medal is-silver" aria-label="2 место">2</span>`
              : pos === 3
                ? `<span class="lb-rank-medal is-bronze" aria-label="3 место">3</span>`
                : `<span class="lb-pos tabular-nums">#${pos}</span>`;

        return `
          <div class="lb-row frame-${frameId} ${isSelf ? 'is-self' : ''} ${pos <= 3 ? `is-top-${pos}` : ''}" style="--row-i:${idx}">
            ${posHtml}
            <div class="lb-info">
              <div class="lb-name-row">
                <span class="lb-name">${entry.name}</span>
                <span class="lb-frame-badge">${frameMeta.badgeLabel}</span>
              </div>
              <span class="lb-meta">${subMeta}</span>
            </div>
            <div class="lb-score tabular-nums">
              <strong>${scoreVal}</strong>
              <span>очк.</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ==================== МИНИ-ИГРЫ: «ВЗЛОМ СЕЙФА» + «БЛИЦ-ДОПРОС» + «КРОССВОРД ДНЯ» ==================== */
  setMiniGameTab(tab = 'safe') {
    const isSafe = tab === 'safe';
    const isBlitz = tab === 'blitz';
    const isCw = tab === 'crossword';
    if (this.el.miniTabSafe) this.el.miniTabSafe.classList.toggle('is-active', isSafe);
    if (this.el.miniTabBlitz) this.el.miniTabBlitz.classList.toggle('is-active', isBlitz);
    if (this.el.miniTabCrossword) this.el.miniTabCrossword.classList.toggle('is-active', isCw);
    if (this.el.miniPanelSafe) this.el.miniPanelSafe.hidden = !isSafe;
    if (this.el.miniPanelBlitz) this.el.miniPanelBlitz.hidden = !isBlitz;
    if (this.el.miniPanelCrossword) this.el.miniPanelCrossword.hidden = !isCw;
  }

  renderCrosswordModal(cwGame, { onSelectCell, onInputChar, onBackspace, completedFlash = null }) {
    if (!cwGame || !this.el.cwGrid) return;
    const { data, userGrid, cursor } = cwGame;
    const activeWord = cwGame.getActiveWord();
    const prog = cwGame.getProgress();
    const cellWordStatuses = cwGame.getCellWordStatuses();

    if (this.el.cwProgress) {
      this.el.cwProgress.textContent = cwGame.solved
        ? `РАЗГАДАН! СЛОВ: ${prog.wordCount}`
        : `СЛОВ: ${prog.wordCount} · БУКВ: ${prog.filled}/${prog.total}`;
    }
    if (this.el.cwClueBadge && activeWord) {
      const diffTag = activeWord.diff === 3 ? 'СЛОЖНЫЙ' : activeWord.diff === 2 ? 'СРЕДНИЙ' : 'ЛЁГКИЙ';
      this.el.cwClueBadge.textContent = `${activeWord.number} ${activeWord.dir === 'H' ? 'ПО ГОРИЗОНТАЛИ' : 'ПО ВЕРТИКАЛИ'} · ${diffTag}`;
    }
    if (this.el.cwClueText && activeWord) {
      this.el.cwClueText.textContent = activeWord.clue;
    }
    if (this.el.btnCwHint) {
      this.el.btnCwHint.disabled = cwGame.solved;
    }

    const activeSet = new Set();
    if (activeWord) {
      const dr = activeWord.dir === 'V' ? 1 : 0;
      const dc = activeWord.dir === 'H' ? 1 : 0;
      for (let i = 0; i < activeWord.word.length; i++) {
        activeSet.add(`${activeWord.row + dr * i},${activeWord.col + dc * i}`);
      }
    }

    this.el.cwGrid.style.gridTemplateColumns = `repeat(${data.cols}, minmax(0, 1fr))`;
    this.el.cwGrid.style.setProperty('--cw-cols', String(data.cols));
    let html = '';
    for (let r = 0; r < data.rows; r++) {
      for (let c = 0; c < data.cols; c++) {
        const sol = data.solution[r][c];
        if (!sol) {
          html += `<span class="cw-cell is-void" aria-hidden="true"></span>`;
          continue;
        }
        const key = `${r},${c}`;
        const num = data.cellNumbers[key];
        const val = userGrid[r][c] || '';
        const isCur = cursor.row === r && cursor.col === c;
        const isWord = activeSet.has(key);
        const wStatus = cwGame.solved ? 'correct' : cellWordStatuses.get(key) || '';
        const isFlashOk = completedFlash && completedFlash.status === 'correct' && completedFlash.coords.has(key);
        const isFlashErr = completedFlash && completedFlash.status === 'wrong' && completedFlash.coords.has(key);
        html += `
          <button type="button" class="cw-cell ${isCur ? 'is-cursor' : ''} ${isWord ? 'is-active-word' : ''} ${wStatus === 'correct' ? 'is-word-correct' : ''} ${wStatus === 'wrong' ? 'is-word-wrong' : ''} ${isFlashOk ? 'is-flash-ok' : ''} ${isFlashErr ? 'is-flash-err' : ''}" data-r="${r}" data-c="${c}">
            ${num ? `<span class="cw-num">${num}</span>` : ''}
            <span class="cw-letter">${val}</span>
          </button>
        `;
      }
    }
    this.el.cwGrid.innerHTML = html;

    this.el.cwGrid.querySelectorAll('.cw-cell:not(.is-void)').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectCell(Number(btn.dataset.r), Number(btn.dataset.c));
        if (this.el.cwNativeInput) {
          this.el.cwNativeInput.value = '';
          this.el.cwNativeInput.focus({ preventScroll: true });
        }
      });
    });
  }

  renderBlitzModal(blitzGame, state) {
    const clearedToday = state.profile.blitzClearedCase === state.todayCase;
    if (this.el.blitzTimer) {
      this.el.blitzTimer.textContent = `00:${String(blitzGame.timeLeft).padStart(2, '0')}`;
      this.el.blitzTimer.classList.toggle('is-urgent', blitzGame.status === 'playing' && blitzGame.timeLeft <= 8);
    }
    if (this.el.blitzProgress) {
      this.el.blitzProgress.textContent = clearedToday
        ? 'ДОПРОС ПРОЙДЕН СЕГОДНЯ'
        : `ВОПРОС: ${Math.min(blitzGame.index + 1, blitzGame.questions.length)}/${blitzGame.questions.length} · ВЕРНО: ${blitzGame.correct}`;
    }
    if (this.el.blitzQuestion) {
      if (clearedToday) {
        this.el.blitzQuestion.textContent = 'Сегодняшний блиц-допрос успешно завершён! Возвращайся завтра за новым жетоном Интуиции.';
      } else if (blitzGame.status === 'idle') {
        this.el.blitzQuestion.textContent = 'Нажми «Начать допрос», чтобы запустить 30-секундный таймер и проверить 5 показаний!';
      } else if (blitzGame.status === 'playing') {
        const q = blitzGame.questions[blitzGame.index];
        this.el.blitzQuestion.textContent = q ? q.prompt : '';
      } else if (blitzGame.status === 'won') {
        this.el.blitzQuestion.textContent = `Блестяще! ${blitzGame.correct}/5 верных выводов. Награда зачислена!`;
      } else {
        this.el.blitzQuestion.textContent = `Допрос провален (${blitzGame.correct}/5). Нужны минимум 4 верных ответа — попробуй ещё раз!`;
      }
    }
    if (this.el.btnBlitzStart) {
      this.el.btnBlitzStart.hidden = clearedToday || blitzGame.status === 'playing';
      const span = this.el.btnBlitzStart.querySelector('span:last-child');
      if (span) span.textContent = blitzGame.status === 'lost' ? 'Повторить допрос (30 сек)' : 'Начать допрос (30 сек)';
    }
    if (this.el.blitzAnswerRow) {
      this.el.blitzAnswerRow.hidden = clearedToday || blitzGame.status !== 'playing';
    }
  }

  openSafeModal(safeGame, state, onDialStep) {
    this.renderSafeModal(safeGame, state, onDialStep);
    if (!this.el.safeModal.open) {
      this.el.safeModal.showModal();
    }
  }

  closeSafeModal() {
    closeTopLayerDialog(this.el.safeModal);
  }

  renderSafeModal(safeGame, state, onDialStep) {
    const alreadyCracked = state.profile.safeCrackedCase === state.todayCase;
    const adUsedToday = state.profile.safeAdUsedCase === state.todayCase;
    const left = SAFE_MAX_ATTEMPTS - safeGame.attempts.length;
    const solvedSlots = safeGame.getSolvedSlots();
    const digitStatuses = safeGame.getDigitStatuses();

    if (this.el.safeAttemptsLabel) {
      this.el.safeAttemptsLabel.textContent = alreadyCracked
        ? 'СЕЙФ ВЗЛОМАН СЕГОДНЯ'
        : `ПОПЫТОК: ${left}/${SAFE_MAX_ATTEMPTS}`;
    }

    if (this.el.safeDials) {
      const displayDigits = alreadyCracked ? safeGame.secret : safeGame.dial;
      this.el.safeDials.innerHTML = displayDigits
        .map((digit, idx) => {
          const isSolved = !alreadyCracked && solvedSlots[idx] !== null && solvedSlots[idx] === digit;
          const isFocused = !alreadyCracked && safeGame.status === 'playing' && this._activeSafeSlot === idx;
          const disabled = alreadyCracked || safeGame.status !== 'playing';
          return `
            <div class="safe-dial ${alreadyCracked ? 'is-unlocked' : ''} ${isSolved ? 'is-solved' : ''} ${isFocused ? 'is-focused' : ''}" data-slot="${idx}">
              <button type="button" class="dial-btn" data-slot="${idx}" data-delta="1" ${disabled ? 'disabled' : ''} aria-label="Увеличить цифру ${idx + 1}">▲</button>
              <span class="dial-digit tabular-nums">${digit}</span>
              <button type="button" class="dial-btn" data-slot="${idx}" data-delta="-1" ${disabled ? 'disabled' : ''} aria-label="Уменьшить цифру ${idx + 1}">▼</button>
              ${solvedSlots[idx] !== null && !alreadyCracked ? `<span class="dial-lock-tag tabular-nums">✓${solvedSlots[idx]}</span>` : ''}
            </div>
          `;
        })
        .join('');

      this.el.safeDials.querySelectorAll('.safe-dial').forEach((dialEl) => {
        dialEl.addEventListener('click', () => {
          if (alreadyCracked || safeGame.status !== 'playing') return;
          this._activeSafeSlot = Number(dialEl.dataset.slot);
          this.el.safeDials.querySelectorAll('.safe-dial').forEach((d) =>
            d.classList.toggle('is-focused', Number(d.dataset.slot) === this._activeSafeSlot)
          );
        });
      });

      this.el.safeDials.querySelectorAll('.dial-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const slot = Number(btn.dataset.slot);
          this._activeSafeSlot = slot;
          onDialStep(slot, Number(btn.dataset.delta));
        });
      });
    }

    if (this.el.safeDigitTracker) {
      this.el.safeDigitTracker.innerHTML = Array.from({ length: 10 }, (_, d) => {
        const st = alreadyCracked ? (safeGame.secret.includes(d) ? 'exact' : 'absent') : digitStatuses[d];
        const disabled = alreadyCracked || safeGame.status !== 'playing';
        return `<button type="button" class="safe-key is-${st} tabular-nums" data-digit="${d}" ${disabled ? 'disabled' : ''}>${d}</button>`;
      }).join('');

      this.el.safeDigitTracker.querySelectorAll('.safe-key').forEach((keyBtn) => {
        keyBtn.addEventListener('click', () => {
          if (alreadyCracked || safeGame.status !== 'playing') return;
          const digit = Number(keyBtn.dataset.digit);
          const slot = this._activeSafeSlot;
          const delta = (digit - safeGame.dial[slot] + 10) % 10;
          if (delta !== 0) {
            onDialStep(slot, delta);
          }
          // Автоматически переходим к следующей незакреплённой ячейке
          const nextSlot = (slot + 1) % 4;
          this._activeSafeSlot = nextSlot;
          this.el.safeDials?.querySelectorAll('.safe-dial').forEach((d) =>
            d.classList.toggle('is-focused', Number(d.dataset.slot) === this._activeSafeSlot)
          );
        });
      });
    }

    if (this.el.safeHistory) {
      if (safeGame.attempts.length === 0) {
        this.el.safeHistory.innerHTML = alreadyCracked
          ? `<div class="safe-empty is-won">Тайник дела #${state.todayCase} уже открыт! Возвращайся завтра за новым жетоном Интуиции.</div>`
          : `<div class="safe-empty">
               <div>Выставь 4 разные цифры (стрелками или кнопками 0–9) и нажми «Проверить шифр»</div>
             </div>`;
      } else {
        this.el.safeHistory.innerHTML = safeGame.attempts
          .slice()
          .reverse()
          .map((att, revIdx) => {
            const num = safeGame.attempts.length - revIdx;
            const marks = att.marks || att.guess.map(() => 'absent');
            const chips = att.guess.map((digit, idx) => {
              const cls = marks[idx] === 'exact'
                ? 'is-exact'
                : marks[idx] === 'misplaced'
                  ? 'is-misplaced'
                  : 'is-absent';
              return `<span class="safe-digit-chip ${cls} tabular-nums">${digit}</span>`;
            }).join('');
            return `
              <div class="safe-attempt-row">
                <span class="safe-attempt-num tabular-nums">#${num}</span>
                <span class="safe-attempt-chips">${chips}</span>
                <span class="safe-attempt-summary tabular-nums">${att.exact}✓ ${att.misplaced}⇄</span>
              </div>
            `;
          })
          .join('');
      }
    }

    if (this.el.btnSafeSubmit) {
      this.el.btnSafeSubmit.hidden = alreadyCracked || safeGame.status !== 'playing';
    }
    if (this.el.btnSafeRetryAd) {
      this.el.btnSafeRetryAd.hidden = alreadyCracked || safeGame.status !== 'lost' || adUsedToday;
    }
  }

  /* ==================== АТЕЛЬЕ И ЛАВКА STARS ==================== */
  openShopModal(tab, state, monetizationStatus, handlers) {
    this.renderShop(tab, state, monetizationStatus, handlers);
    if (!this.el.shopModal.open) {
      this.el.shopModal.showModal();
    }
  }

  closeShopModal() {
    closeTopLayerDialog(this.el.shopModal);
  }

  renderShop(tab, state, monetizationStatus, { onSelectTheme, onSelectThread, onSelectStamp, onSelectFrame, onBuyPack }) {
    [
      [this.el.shopTabThemes, 'themes'],
      [this.el.shopTabThreads, 'threads'],
      [this.el.shopTabFrames, 'frames'],
      [this.el.shopTabPacks, 'packs'],
    ].forEach(([btn, key]) => {
      if (btn) btn.classList.toggle('is-active', tab === key);
    });

    const container = this.el.shopContent;
    if (!container) return;
    container.innerHTML = '';

    if (tab === 'themes') {
      THEMES_CATALOG.forEach((theme, idx) => {
        const owned = state.profile.ownedThemes.includes(theme.id);
        const active = state.profile.theme === theme.id;
        const card = document.createElement('div');
        card.className = `shop-item shop-theme-card shop-theme-${theme.id} ${active ? 'is-equipped' : ''}`;
        card.style.setProperty('--row-i', String(idx));
        card.innerHTML = `
          <div class="shop-swatch" style="background-image:url('${theme.previewBg}'); border-color:${theme.accent}"></div>
          <div class="shop-item-info">
            <strong class="shop-item-title">${theme.name}</strong>
            <span class="shop-item-desc">${theme.desc}</span>
          </div>
          <button type="button" class="btn-3d ${active ? 'btn-ghost' : owned ? 'btn-clean' : 'btn-amber'} btn-compact">
            ${active ? 'АКТИВНО' : owned ? 'ВЫБРАТЬ' : `${theme.priceStars} ★`}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => onSelectTheme(theme));
        container.appendChild(card);
      });
    } else if (tab === 'threads') {
      THREADS_CATALOG.forEach((th, idx) => {
        const owned = (state.profile.ownedThreads || ['classic']).includes(th.id);
        const active = (state.profile.threadStyle || 'classic') === th.id;
        const card = document.createElement('div');
        card.className = `shop-item ${active ? 'is-equipped' : ''}`;
        card.style.setProperty('--row-i', String(idx));
        card.innerHTML = `
          <div class="shop-thread-swatch" style="--t-col:${th.color}; --t-hi:${th.highlight}"></div>
          <div class="shop-item-info">
            <strong class="shop-item-title">${th.name}</strong>
            <span class="shop-item-desc">${th.desc}</span>
          </div>
          <button type="button" class="btn-3d ${active ? 'btn-ghost' : owned ? 'btn-clean' : 'btn-amber'} btn-compact">
            ${active ? 'АКТИВНО' : owned ? 'ВЫБРАТЬ' : `${th.priceStars} ★`}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => onSelectThread(th));
        container.appendChild(card);
      });

      const divider = document.createElement('div');
      divider.className = 'shop-subhead';
      divider.textContent = 'ШТАМПЫ НА КАРТОЧКАХ';
      container.appendChild(divider);

      STAMPS_CATALOG.forEach((st, idx) => {
        const owned = (state.profile.ownedStamps || ['classic']).includes(st.id);
        const active = (state.profile.stampStyle || 'classic') === st.id;
        const card = document.createElement('div');
        card.className = `shop-item ${active ? 'is-equipped' : ''}`;
        card.style.setProperty('--row-i', String(idx + 4));
        card.innerHTML = `
          <span class="shop-stamp-preview stamp-preview-${st.id}">УЛИКА</span>
          <div class="shop-item-info">
            <strong class="shop-item-title">${st.name}</strong>
            <span class="shop-item-desc">${st.desc}</span>
          </div>
          <button type="button" class="btn-3d ${active ? 'btn-ghost' : owned ? 'btn-clean' : 'btn-amber'} btn-compact">
            ${active ? 'АКТИВНО' : owned ? 'ВЫБРАТЬ' : `${st.priceStars} ★`}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => onSelectStamp(st));
        container.appendChild(card);
      });
    } else if (tab === 'frames') {
      FRAMES_CATALOG.forEach((frame, idx) => {
        const owned = state.profile.ownedFrames.includes(frame.id);
        const active = state.profile.profileFrame === frame.id;
        const lockedByRef = frame.unlockByReferrals && !owned;
        const card = document.createElement('div');
        card.className = `shop-item frame-preview-card frame-${frame.id} ${active ? 'is-equipped' : ''}`;
        card.style.setProperty('--row-i', String(idx));
        const waxHtml =
          frame.id === 'crimson_wax'
            ? `<img class="frame-wax-mini" src="assets/wax-seal-red.png" alt="" aria-hidden="true">`
            : '';
        card.innerHTML = `
          <div class="shop-item-info">
            <div class="lb-name-row">
              <strong class="shop-item-title">${frame.name}</strong>
              <span class="lb-frame-badge">${frame.badgeLabel}</span>
            </div>
            <span class="shop-item-desc">${frame.desc}</span>
          </div>
          ${waxHtml}
          <button type="button" class="btn-3d ${active ? 'btn-ghost' : owned ? 'btn-clean' : 'btn-amber'} btn-compact" ${lockedByRef ? 'disabled' : ''}>
            ${active ? 'НАДЕТО' : owned ? 'НАДЕТЬ' : lockedByRef ? `${state.profile.referralsCount}/${frame.unlockByReferrals} др.` : `${frame.priceStars} ★`}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => onSelectFrame(frame));
        container.appendChild(card);
      });
    } else {
      const packs = [
        {
          id: 'pack_shields',
          icon: 'shield',
          title: 'Щит серии ×2 + Интуиция ×2',
          desc: 'Защити серию при пропуске дня и получи 2 бесплатные подсказки без рекламы.',
          priceStars: 25,
          owned: false,
        },
        {
          id: 'pack_forensic',
          icon: 'magnifier',
          title: 'Набор криминалиста',
          desc: '3 Жетона Интуиции + 3 Отмычки эксперта для мгновенного прохождения полевых мини-игр.',
          priceStars: 35,
          owned: false,
        },
        {
          id: 'pack_archive',
          icon: 'archive',
          title: 'Полный Архив дел навсегда',
          desc: 'Доступ ко всем прошлым делам, чтобы догнать лидеров в рейтинге.',
          priceStars: 50,
          owned: state.profile.archiveUnlocked || state.profile.vipUnlocked,
        },
        {
          id: 'pack_night_watch',
          icon: 'moon',
          title: 'Набор «Ночной дозор»',
          desc: 'Тема «Полуночный архив» + Нить «Фосфорный шифр» + 2 Щита + 3 Интуиции.',
          priceStars: 90,
          owned: state.profile.ownedThemes.includes('midnight') && (state.profile.ownedThreads || []).includes('cyan_cipher'),
        },
        {
          id: 'pack_vip',
          icon: 'crown',
          title: 'VIP-пакет «Комиссар»',
          desc: 'Тема «Золотой нуар» + Рамка «Золотая печать» + Архив навсегда + 3 Щита серии.',
          priceStars: 150,
          owned: state.profile.vipUnlocked,
        },
        {
          id: 'pack_season_pass',
          icon: 'sparkles',
          title: 'Пропуск «Сезон Синдиката»',
          desc: 'Нить «Золотой шёлк» + Штамп «Золотое тиснение» + Архив + 5 Интуиции + 3 Щита!',
          priceStars: 199,
          owned: Boolean(state.profile.seasonPass),
        },
        {
          id: 'pack_coffee',
          icon: 'star',
          title: 'Кофе для сыщика (Донат)',
          desc: 'Поддержать развитие игры + 2 Жетона Интуиции в благодарность.',
          priceStars: 50,
          owned: false,
        },
      ];
      packs.forEach((pack, idx) => {
        const card = document.createElement('div');
        card.className = `shop-item shop-pack-item ${pack.owned ? 'is-equipped' : ''}`;
        card.style.setProperty('--row-i', String(idx));
        card.innerHTML = `
          <div class="shop-pack-emblem" aria-hidden="true">${getUiIcon(pack.icon)}</div>
          <div class="shop-item-info">
            <strong class="shop-item-title">${pack.title}</strong>
            <span class="shop-item-desc">${pack.desc}</span>
          </div>
          <button type="button" class="btn-3d ${pack.owned ? 'btn-ghost' : 'btn-amber'} btn-compact" ${pack.owned ? 'disabled' : ''}>
            ${pack.owned ? 'КУПЛЕНО' : `${pack.priceStars} ★`}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => onBuyPack(pack));
        container.appendChild(card);
      });
    }

    if (this.el.shopStatusNote) {
      this.el.shopStatusNote.textContent = monetizationStatus.starsConfigured
        ? 'Оплата осуществляется через Telegram Stars (XTR).'
        : 'Оплата Telegram Stars доступна при открытии игры через Telegram-бота.';
    }
  }

  /* ==================== КАРЬЕРА ==================== */
  openCareerModal(state) {
    const rank = getRankInfo(state.profile.xp);
    if (this.el.careerTitle) this.el.careerTitle.textContent = rank.current.title.toUpperCase();
    if (this.el.careerXpLabel) this.el.careerXpLabel.textContent = `${state.profile.xp} XP`;
    if (this.el.careerNextRank) {
      this.el.careerNextRank.textContent = rank.next
        ? `До «${rank.next.title}»: ${rank.next.minXp - state.profile.xp} XP`
        : 'Максимальное звание';
    }
    if (this.el.careerXpFill) this.el.careerXpFill.style.width = `${rank.progressPct}%`;
    if (this.el.careerRating) this.el.careerRating.textContent = String(state.profile.rating || 0);
    if (this.el.careerStreak) this.el.careerStreak.textContent = String(state.profile.streak || 0);
    if (this.el.careerTokens) this.el.careerTokens.textContent = String(state.profile.insightTokens || 0);
    if (this.el.careerShields) this.el.careerShields.textContent = String(state.profile.streakShields || 0);
    if (this.el.careerMinigames) this.el.careerMinigames.textContent = String(state.profile.cardMinigamesWon || 0);
    if (this.el.careerStarsBal) {
      this.el.careerStarsBal.textContent = `${Number(state.profile.starsBalance || 0).toFixed(1)} ★`;
    }
    if (this.el.btnWithdrawGift) {
      const bal = Number(state.profile.starsBalance || 0);
      this.el.btnWithdrawGift.textContent = bal >= 15 ? 'Вывести подарок' : 'Вывести (от 15 ★)';
    }
    if (this.el.careerRefsCount) this.el.careerRefsCount.textContent = String(state.profile.referralsCount || 0);
    if (this.el.careerRefsList) {
      const details = state.profile.referralDetails || [];
      if (details.length > 0) {
        this.el.careerRefsList.hidden = false;
        this.el.careerRefsList.innerHTML = details
          .map((d) => {
            const pctCases = Math.min(100, Math.round((d.casesSolved / (d.reqCases || 3)) * 100));
            const pctAds = Math.min(100, Math.round((d.adsWatched / (d.reqAds || 3)) * 100));
            const totalPct = d.qualified ? 100 : Math.round((pctCases + pctAds) / 2);
            return `
              <div class="ref-detail-row ${d.qualified ? 'is-qualified' : ''}">
                <div class="ref-detail-head">
                  <strong>${d.name}</strong>
                  <span class="ref-detail-earn tabular-nums">${d.qualified ? `+${Number(d.starsEarned || 0).toFixed(2)} ★` : 'Квалификация'}</span>
                </div>
                <div class="ref-detail-meta tabular-nums">
                  Дел: ${d.casesSolved}/${d.reqCases || 3} · Реклам: ${d.adsWatched}/${d.reqAds || 3}
                </div>
                <div class="ref-detail-bar"><span style="width:${totalPct}%"></span></div>
              </div>
            `;
          })
          .join('');
      } else {
        this.el.careerRefsList.hidden = true;
      }
    }
    if (this.el.careerBonusCard && this.el.careerBonusDesc) {
      const bl = state.profile.pendingBonusLink;
      if (bl && bl.expiresAt > Date.now()) {
        this.el.careerBonusCard.hidden = false;
        this.el.careerBonusDesc.textContent = `Доступна секретная ссылка на мини-игру с ×3 наградой! Лимит активаций: ${bl.maxActivations}.`;
      } else {
        this.el.careerBonusCard.hidden = true;
      }
    }

    if (this.el.btnToggleNotify) {
      const on = Boolean(state.profile.notificationsEnabled);
      this.el.btnToggleNotify.classList.toggle('is-on', on);
      this.el.btnToggleNotify.textContent = on ? 'ВКЛ' : 'ВЫКЛ';
      this.el.btnToggleNotify.setAttribute('aria-pressed', String(on));
    }

    if (this.el.careerMedals) {
      const unlocked = new Set(state.profile.medals || []);
      // Скрытые медали показываются в списке ТОЛЬКО после того, как игрок их нашёл!
      const visibleMedals = MEDALS_CATALOG.filter((m) => !m.secret || unlocked.has(m.id));
      this.el.careerMedals.innerHTML = visibleMedals.map((m) => {
        const isOn = unlocked.has(m.id);
        return `
          <div class="medal-item ${isOn ? 'is-unlocked' : ''} ${m.secret ? 'is-secret-medal' : ''}">
            <span class="medal-icon">${getUiIcon(m.secret ? 'sparkles' : 'medal')}</span>
            <span class="medal-info">
              <span class="medal-title">${m.title}${m.secret ? ' · СЕКРЕТ' : ''}</span>
              <span class="medal-desc">${m.desc}</span>
            </span>
          </div>
        `;
      }).join('');
    }

    if (!this.el.careerModal.open) this.el.careerModal.showModal();
  }

  closeCareerModal() {
    closeTopLayerDialog(this.el.careerModal);
  }

  openLoseModal(state) {
    if (this.el.loseRevealed) {
      this.el.loseRevealed.textContent = `${state.revealed.size}/${state.getTotalTargetCells()}`;
    }
    if (this.el.loseTime) {
      this.el.loseTime.textContent = state.formatTime();
    }
    const revivesLeft = state.getRemainingAdRevives();
    if (this.el.btnRestoreLife) {
      this.el.btnRestoreLife.disabled = revivesLeft <= 0;
    }
    if (this.el.btnRestoreLifeText) {
      this.el.btnRestoreLifeText.textContent =
        revivesLeft > 0
          ? `Восстановить жетон (${revivesLeft}/1)`
          : 'Лимит восстановления исчерпан';
    }
    if (this.el.btnRestartText) {
      const nextLives = Math.max(1, (state.baseMaxLives || 3) - (state.retryCount + 1));
      this.el.btnRestartText.textContent =
        state.retryCount === 0
          ? `Повторить бесплатно (${nextLives} ж.)`
          : `Повторить за рекламу (${nextLives} ж.)`;
    }
    if (!this.el.loseModal.open) this.el.loseModal.showModal();
  }

  closeLoseModal() {
    closeTopLayerDialog(this.el.loseModal);
  }

  openArchiveModal(state, { tab = 'campaign', onSelectCase, onSelectCampaign }) {
    const isCampaign = tab === 'campaign';
    if (this.el.archTabCampaign) this.el.archTabCampaign.classList.toggle('is-active', isCampaign);
    if (this.el.archTabDaily) this.el.archTabDaily.classList.toggle('is-active', !isCampaign);

    const listEl = this.el.archiveList;
    listEl.innerHTML = '';

    const archiveUnlocked = state.profile.archiveUnlocked || state.profile.vipUnlocked;

    if (isCampaign) {
      if (this.el.archiveUnlockBox) this.el.archiveUnlockBox.hidden = true;
      const season = state.getCurrentCampaignSeason();
      const cleared = new Set(state.profile.campaignSeasonCleared || []);

      const head = document.createElement('div');
      head.className = 'campaign-season-banner';
      head.innerHTML = `
        <div class="campaign-season-top">
          <strong>${season.title}</strong>
          <span class="campaign-season-pill">${season.kindLabel}</span>
        </div>
        <span class="campaign-season-sub">Награда главы: +${season.seasonBonusXp} XP, +${season.seasonBonusTokens} Инт., +1 Щит · Бесконечная кампания</span>
      `;
      listEl.appendChild(head);

      season.levels.forEach((lvl, idx) => {
        const isDone = cleared.has(lvl.id);
        const prevDone = idx === 0 || cleared.has(season.levels[idx - 1].id);
        const isUnlocked = prevDone || isDone;
        const isCurrent = state.mode === 'campaign' && state.caseNumber === lvl.id;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = `archive-item ${isCurrent ? 'is-current' : ''} ${!isUnlocked ? 'is-locked' : ''} ${isDone ? 'is-solved' : ''}`;
        const statusIcon = isDone ? getUiIcon('clean') : !isUnlocked ? getUiIcon('lock') : getUiIcon('flame');

        row.innerHTML = `
          <span class="archive-item-icon">${statusIcon}</span>
          <span class="archive-item-info">
            <span class="archive-item-title">${lvl.step}. ${lvl.title}</span>
            <span class="archive-item-meta">${lvl.subtitle} · +${lvl.rewardXp} XP${lvl.rewardTokens ? ` · +${lvl.rewardTokens} Инт.` : ''}</span>
          </span>
          <span class="archive-item-badge">${isCurrent ? 'ИДЁТ' : isDone ? 'ПРОЙДЕНО' : !isUnlocked ? 'ЗАКРЫТО' : 'ИГРАТЬ'}</span>
        `;
        row.addEventListener('click', () => onSelectCampaign(lvl, !isUnlocked));
        listEl.appendChild(row);
      });
    } else {
      // Архив дней: показываем текущий день и ровно 10 предыдущих дней!
      const minCase = Math.max(1, state.todayCase - 10);
      let hasLockedDays = false;

      for (let num = state.todayCase; num >= minCase; num--) {
        const isToday = num === state.todayCase;
        const solved = state.profile.solvedCases[num];
        const isLocked = !isToday && !archiveUnlocked && !solved;
        if (isLocked) hasLockedDays = true;
        const isCurrent = state.mode === 'daily' && num === state.caseNumber;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = `archive-item ${isCurrent ? 'is-current' : ''} ${isLocked ? 'is-locked' : ''} ${solved ? 'is-solved' : ''}`;

        const statusIcon = solved ? getUiIcon('clean') : isLocked ? getUiIcon('lock') : getUiIcon('unlock');
        const metaText = solved
          ? `Раскрыто · ${state.formatTime(solved.timeSec)}${solved.difficulty === 'hard' ? ' · Хард' : ''}`
          : isToday
            ? 'Дело дня'
            : isLocked
              ? 'Закрыто'
              : 'Доступно';

        row.innerHTML = `
          <span class="archive-item-icon">${statusIcon}</span>
          <span class="archive-item-info">
            <span class="archive-item-title">ДЕЛО #${num}</span>
            <span class="archive-item-meta">${metaText}</span>
          </span>
          <span class="archive-item-badge">${isCurrent ? 'АКТИВНО' : isLocked ? '50 ★' : 'ОТКРЫТЬ'}</span>
        `;

        row.addEventListener('click', () => onSelectCase(num, isLocked));
        listEl.appendChild(row);
      }

      // Кнопка «Открыть архив» появляется ТОЛЬКО если есть закрытые прошлые дни (п. 19)!
      if (this.el.archiveUnlockBox) {
        this.el.archiveUnlockBox.hidden = !hasLockedDays;
      }
    }

    if (!this.el.archiveModal.open) this.el.archiveModal.showModal();
  }

  closeArchiveModal() {
    closeTopLayerDialog(this.el.archiveModal);
  }
}
