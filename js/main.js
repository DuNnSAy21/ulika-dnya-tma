// js/main.js
// Точка входа: дедукция, строгий лимит рекламы (2 подсказки), Хардкор-режим,
// Таблица лидеров, Дуэли, Рефералы, Мини-игра «Взлом сейфа» и Ателье за Telegram Stars.

import { tma } from './tma.js';
import { audio } from './audio.js';
import { NoirCanvas } from './art.js';
import { monetization } from './monetization.js';
import { social } from './social.js';
import { SafeCrackerGame, BlitzInterrogationGame } from './minigame.js';
import { CrosswordGame } from './crossword.js';
import { shouldTriggerCardMinigame, launchCardMinigame } from './cardMinigames.js';
import { getDeducibleCells, getHintCell, getMsUntilNextCase, pickReserveCharacter } from './puzzleEngine.js';
import { GameState, MAX_AD_HINTS, THEMES_CATALOG } from './state.js';
import { GameUI } from './ui.js';

class UlikaDnyaApp {
  constructor() {
    this.state = new GameState();
    this.ui = new GameUI();
    this.canvas = new NoirCanvas(document.getElementById('noir-canvas'));
    this.safeGame = new SafeCrackerGame(this.state.todayCase);
    this.blitzGame = new BlitzInterrogationGame(this.state.todayCase);
    this.crosswordGame = new CrosswordGame(this.state.todayCase);
    this.blitzTimerId = null;
    this.timerId = null;
    this.highlightTimer = null;
    this.busy = false;
    this.currentLbTab = 'alltime';
    this.currentShopTab = 'themes';
    this.currentMiniTab = 'safe';
    this.currentArchiveTab = 'campaign';
    this.closingSoonNotified = false;
    // Счётчики скрытых пасхалок
    this._nightToggleStreak = 0;
    this._careerTitleTaps = 0;
    this._soundToggleTaps = 0;
  }

  async init() {
    tma.init();
    this.ui.setSplashProgress(25, 'Подключаем архив участка...');

    await Promise.all([
      this.state.loadProfile(),
      monetization.syncServerConfig(),
    ]);
    this.ui.setSplashProgress(55, 'Сверяем личное дело сыщика...');

    audio.setMuted(this.state.profile.muted);
    tma.setHapticsEnabled(this.state.profile.hapticsEnabled !== false);
    this.canvas.setParticlesEnabled(this.state.profile.particlesEnabled !== false);
    this.ui.renderSoundIcon(this.state.profile.muted);
    this.applyTheme(this.state.profile.theme);
    this.ui.applyCosmetics(this.state.profile.threadStyle, this.state.profile.stampStyle);

    this.bindEvents();

    // Синхронизация с сервером (сессии между ПК/телефоном, реальные рефералы, награды, бонус-ссылки)
    await this.syncFromServer();

    this.ui.setSplashProgress(82, 'Раскладываем улики на столе...');

    // Обработка deep-link параметров Telegram (реферал, дуэль или секретная бонус-ссылка)
    const startAction = tma.parseStartParam();
    let initialCase = this.state.todayCase;

    if (startAction?.type === 'referral') {
      if (this.state.profile.referredBy) {
        // Уже был приглашён ранее
      } else {
        const refRes = await social.registerReferral(startAction.referrerId);
        if (refRes?.verified) {
          this.state.profile.referredBy = startAction.referrerId;
          this.state.profile.xp += 100;
          this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 1;
          await this.state.saveProfile();
          setTimeout(() => {
            this.ui.showToast('Приглашение подтверждено! Бонус: +100 XP и +1 Жетон Интуиции');
          }, 900);
        } else if (refRes?.reason === 'already_referred_forever') {
          this.state.profile.referredBy = 'locked';
          await this.state.saveProfile();
          setTimeout(() => {
            this.ui.showToast('Этот аккаунт уже был приглашён ранее — повторно стать рефералом нельзя');
          }, 900);
        }
      }
    } else if (startAction?.type === 'challenge') {
      this.state.activeChallenge = startAction;
      initialCase = Math.max(1, Math.min(this.state.todayCase, startAction.caseNumber));
      setTimeout(() => {
        this.ui.showToast(`Вызов от ${startAction.challengerName}: побей ${this.state.formatTime(startAction.targetTimeSec)}!`);
      }, 900);
    } else if (startAction?.type === 'bonus_minigame') {
      setTimeout(() => this.handleClaimBonusLink(startAction.token, startAction.gameType), 900);
    }

    this.startCase(initialCase, 'daily', this.state.difficulty, { resumeIfSaved: !this.state.activeChallenge });

    // Плавное снятие сплеш-экрана после рендера и загрузки шрифтов
    this.ui.setSplashProgress(100, `Дело #${initialCase} готово!`);
    const waitFonts = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 450))]) : Promise.resolve();
    await waitFonts;
    setTimeout(() => {
      this.ui.dismissSplash();
      this._showContextualDispatch();
    }, 320);
  }

  async syncFromServer() {
    const syncRes = await social.syncProfile(this.state);
    if (!syncRes?.ok) return null;

    this.state.profile.referralsCount = syncRes.referralsCount ?? this.state.profile.referralsCount ?? 0;
    if (Array.isArray(syncRes.referralNames)) {
      this.state.profile.referralNames = syncRes.referralNames;
    }
    if (Array.isArray(syncRes.referralDetails)) {
      this.state.profile.referralDetails = syncRes.referralDetails;
    }
    if (syncRes.pendingStarsReward > 0) {
      this.state.profile.starsBalance = Number(
        ((this.state.profile.starsBalance || 0) + Number(syncRes.pendingStarsReward)).toFixed(2)
      );
      if (this.state.profile.refNotificationsEnabled !== false) {
        setTimeout(() => {
          this.ui.showToast(`Начислено +${Number(syncRes.pendingStarsReward).toFixed(2)} ★ (бонус / агентурная сеть)!`);
        }, 900);
      }
    }
    if (syncRes.referredBy && !this.state.profile.referredBy) {
      this.state.profile.referredBy = syncRes.referredBy;
    }
    if (syncRes.activeBonusLink) {
      this.state.profile.pendingBonusLink = syncRes.activeBonusLink;
    }
    if (syncRes.sessions) {
      this.state.mergeRemoteSessions(syncRes.sessions);
    }
    if (this.state.profile.referralsCount >= 3 && !this.state.profile.ownedFrames.includes('agency_chief')) {
      this.state.profile.ownedFrames.push('agency_chief');
    }
    if (syncRes.pendingRefRewards > 0) {
      const k = syncRes.pendingRefRewards;
      this.state.profile.xp += 150 * k;
      this.state.profile.streakShields += k;
      this.state.profile.insightTokens += 2 * k;
      if (this.state.profile.refNotificationsEnabled !== false) {
        setTimeout(() => {
          this.ui.showToast(`Прибыло напарников: +${k}! Награда: +${150 * k} XP, +${k} Щит, +${2 * k} Интуиции`);
        }, 600);
      }
    }
    await this.state.saveProfile();
    this.ui.renderBottomBar(this.state);
    return syncRes;
  }

  _pushSessionToServer(clear = false) {
    const entry = this.state.getCurrentSessionPayload();
    if (!entry) return;
    social.saveSession(entry.key, entry.payload, clear);
  }

  _showContextualDispatch() {
    if (this.state.returningAfterBreakDays >= 2) {
      this.ui.showToast(`С возвращением в участок! Тебя ждало новое Дело #${this.state.todayCase} и Кроссворд дня.`);
      return;
    }
    const msLeft = getMsUntilNextCase();
    if (msLeft > 0 && msLeft <= 3600 * 1000 && !this.state.profile.solvedCases[this.state.todayCase]) {
      this.closingSoonNotified = true;
      const mins = Math.max(1, Math.ceil(msLeft / 60000));
      this.ui.showToast(`Депеша: до смены Дела дня осталось ${mins} мин. Успей закрыть серию!`);
    }
  }

  applyTheme(themeId) {
    const themeMeta = THEMES_CATALOG.find((t) => t.id === themeId) || THEMES_CATALOG[0];
    this.state.profile.theme = themeMeta.id;
    this.ui.applyTheme(themeMeta.id);
    this.canvas.setTheme(themeMeta.id);
    tma.setThemeChrome(themeMeta.chromeBg);
  }

  startCase(caseNumber, mode = 'daily', difficulty = this.state.difficulty, opts = {}) {
    this.stopTimer();
    this.state.startCase(caseNumber, mode, difficulty, opts);
    this.ui.renderHeader(this.state);
    this.ui.buildBoard(this.state, (idx) => this.handleCardClick(idx));
    this.startTimer();

    // Если восстановленная сессия уже была в состоянии поражения — открываем окно поражения
    if (this.state.status === 'lost') {
      this.stopTimer();
      this.ui.openLoseModal(this.state);
    }
  }

  startTimer() {
    this.stopTimer();
    this.timerId = setInterval(() => {
      // Проверка смены дня в полночь (24ч) + депеша за 1 час до обновления
      if (this.state.refreshTodayCase()) {
        this.safeGame.reset(this.state.todayCase, { restoreSaved: true });
        this.blitzGame.reset(this.state.todayCase);
        this.crosswordGame.loadOrReset(this.state.todayCase);
        this.closingSoonNotified = false;
        this.ui.renderBottomBar(this.state);
        this.ui.showToast(`Депеша: на стол легло новое Дело дня #${this.state.todayCase}!`);
      } else if (
        !this.closingSoonNotified &&
        getMsUntilNextCase() <= 3600 * 1000 &&
        !this.state.profile.solvedCases[this.state.todayCase]
      ) {
        this.closingSoonNotified = true;
        this.ui.showToast(`Скоро обновление! До закрытия Дела #${this.state.todayCase} остался меньше часа.`);
      }
      if (this.ui.el.winModal?.open) {
        this.ui.renderNextCountdown(getMsUntilNextCase());
      }

      if (this.state.status !== 'playing' && this.state.status !== 'arrest') return;
      this.state.elapsedSec += 1;
      const timerDisplay = this.state.timeLimitSec > 0
        ? this.state.formatTime(Math.max(0, this.state.timeLimitSec - this.state.elapsedSec))
        : this.state.formatTime();
      this.ui.renderTimer(timerDisplay);

      if (this.state.timeLimitSec > 0 && this.state.elapsedSec >= this.state.timeLimitSec) {
        this.state.lives = 0;
        this.state.status = 'lost';
        this.state.saveSession();
        this.stopTimer();
        audio.playError();
        this.ui.showToast('Время операции истекло!');
        this.ui.openLoseModal(this.state);
        return;
      }

      if (this.state.elapsedSec % 5 === 0) {
        this.state.saveSession();
      }
      if (this.state.elapsedSec % 10 === 0) {
        this._pushSessionToServer(false);
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  bindEvents() {
    // Вердикт: ЧИСТ / УЛИКА / АРЕСТ
    this.ui.el.btnClean.addEventListener('click', () => this.handleDecision(false));
    this.ui.el.btnEvidence.addEventListener('click', () => this.handleDecision(true));
    this.ui.el.btnArrest.addEventListener('click', () => this.handleArrest());

    // Настройки кабинета
    this.ui.el.btnSettings?.addEventListener('click', () => {
      audio.playModalOpen();
      tma.haptic('select');
      this.ui.openSettingsModal(this.state);
    });

    this.ui.el.settingSound?.addEventListener('click', () => {
      const nextMuted = !audio.isMuted();
      audio.setMuted(nextMuted);
      this.state.profile.muted = nextMuted;
      this.ui.renderSoundIcon(nextMuted);
      this.ui.syncSettingsModal(this.state);
      if (!nextMuted) audio.playTypewriter();
      tma.haptic('select');
      this.state.saveProfile();

      // Скрытая пасхалка #3: 6 переключений звука подряд -> скрытый радиоперехват!
      this._soundToggleTaps += 1;
      if (this._soundToggleTaps >= 6 && !(this.state.profile.secretsFound || []).includes('secret_ether_ghost')) {
        this._soundToggleTaps = 0;
        this.ui.closeSettingsModal();
        this._triggerSecretEasterEgg({
          id: 'secret_ether_ghost',
          medalId: 'secret_ether_ghost',
          title: 'ПРИЗРАК ЭФИРА',
          gameType: 'radio_tap',
          xp: 150,
          stars: 1.5,
          tokens: 1,
        });
      }
    });

    this.ui.el.settingHaptics?.addEventListener('click', () => {
      const nextVal = this.state.profile.hapticsEnabled === false;
      this.state.profile.hapticsEnabled = nextVal;
      tma.setHapticsEnabled(nextVal);
      audio.playTypewriter();
      if (nextVal) tma.haptic('select');
      this.ui.syncSettingsModal(this.state);
      this.state.saveProfile();
    });

    this.ui.el.settingParticles?.addEventListener('click', () => {
      const nextVal = this.state.profile.particlesEnabled === false;
      this.state.profile.particlesEnabled = nextVal;
      this.canvas.setParticlesEnabled(nextVal);
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.syncSettingsModal(this.state);
      this.state.saveProfile();
    });

    this.ui.el.settingNotify?.addEventListener('click', async () => {
      audio.playTypewriter();
      tma.haptic('select');
      const nextVal = !this.state.profile.notificationsEnabled;
      this.state.profile.notificationsEnabled = nextVal;
      await this.state.saveProfile();
      await social.setNotifications(nextVal, this.state.profile.refNotificationsEnabled !== false);
      this.ui.syncSettingsModal(this.state);
      this.ui.showToast(
        nextVal ? 'Уведомления о новом деле дня включены' : 'Уведомления о новом деле отключены'
      );
    });

    this.ui.el.settingRefNotify?.addEventListener('click', async () => {
      audio.playTypewriter();
      tma.haptic('select');
      const nextVal = this.state.profile.refNotificationsEnabled === false;
      this.state.profile.refNotificationsEnabled = nextVal;
      await this.state.saveProfile();
      await social.setNotifications(Boolean(this.state.profile.notificationsEnabled), nextVal);
      this.ui.syncSettingsModal(this.state);
      this.ui.showToast(
        nextVal ? 'Уведомления о рефералах включены' : 'Полный мут уведомлений о рефералах включён'
      );
    });

    this.ui.el.settingHardcore?.addEventListener('click', () => {
      if (this.busy) return;
      audio.playTypewriter();
      tma.haptic('select');
      const nextDiff = this.state.difficulty === 'hard' ? 'standard' : 'hard';
      this.startCase(this.state.caseNumber, this.state.mode, nextDiff, { resumeIfSaved: true });
      this.ui.syncSettingsModal(this.state);
      this.ui.showToast(
        nextDiff === 'hard'
          ? 'Секретный протокол: сложнее улики, 2 жизни, +40% к рейтингу!'
          : 'Обычный режим расследования'
      );
    });

    this.ui.el.btnSettingsShop?.addEventListener('click', () => {
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.closeSettingsModal();
      this.openShop(this.currentShopTab);
    });

    this.ui.el.btnSettingsRestart?.addEventListener('click', () => {
      if (this.busy) return;
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.closeSettingsModal();
      this.startCase(this.state.caseNumber, this.state.mode, this.state.difficulty, { resumeIfSaved: false });
      this.ui.showToast('Расследование начато заново');
    });

    // Хардкор-режим («Секретный протокол») — карточки НЕ перетасовываются, прогресс сохраняется!
    this.ui.el.btnHardcore.addEventListener('click', () => {
      if (this.busy) return;
      audio.playTypewriter();
      tma.haptic('select');
      const nextDiff = this.state.difficulty === 'hard' ? 'standard' : 'hard';
      this.startCase(this.state.caseNumber, this.state.mode, nextDiff, { resumeIfSaved: true });
      this.ui.showToast(
        nextDiff === 'hard'
          ? 'Секретный протокол: сложнее улики, 2 жизни, +40% к рейтингу!'
          : 'Обычный режим расследования'
      );
    });

    // Сброс баннера дуэли
    this.ui.el.btnDuelCancel?.addEventListener('click', () => {
      this.state.activeChallenge = null;
      this.ui.renderDuelBanner(this.state);
    });

    // Лидерборд
    this.ui.el.btnLeaderboard.addEventListener('click', () => {
      audio.playModalOpen();
      tma.haptic('select');
      this.openLeaderboard(this.currentLbTab);
    });
    this.ui.el.lbTabAlltime.addEventListener('click', () => this.openLeaderboard('alltime'));
    this.ui.el.lbTabDaily.addEventListener('click', () => this.openLeaderboard('daily'));
    this.ui.el.btnLbCustomize.addEventListener('click', () => {
      audio.playTypewriter();
      this.ui.closeLeaderboardModal();
      this.openShop('frames');
    });
    this.ui.el.btnLbInvite.addEventListener('click', () => this.handleInviteFriend());

    // Карьера / Удостоверение (живое обновление рефералов, заданий и Звёзд с сервера!)
    const openCareer = async () => {
      audio.playModalOpen();
      tma.haptic('select');
      this.ui.openCareerModal(this.state);
      this._renderCareerTasks();
      const synced = await this.syncFromServer();
      if (synced && this.ui.el.careerModal?.open) {
        this.ui.openCareerModal(this.state);
        this._renderCareerTasks();
      }
    };
    this.ui.el.btnCareer.addEventListener('click', openCareer);
    this.ui.el.caseNum.addEventListener('click', openCareer);

    this.ui.el.btnCareerDaily.addEventListener('click', () => {
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.closeCareerModal();
      this.startCase(this.state.todayCase, 'daily');
      this.ui.showToast(`Открыто Дело дня #${this.state.todayCase}`);
    });
    this.ui.el.btnCareerNight.addEventListener('click', () => {
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.closeCareerModal();
      this.startCase(this.state.profile.nightCaseNumber, 'night');
      this.ui.showToast(`Ночная смена · Дело #${this.state.profile.nightCaseNumber}`);
    });

    // Скрытая пасхалка #2: 7 нажатий подряд на заголовок звания в Удостоверении -> потайной замок Архива!
    this.ui.el.careerTitle?.addEventListener('click', () => {
      this._careerTitleTaps += 1;
      tma.haptic('select');
      if (this._careerTitleTaps >= 7 && !(this.state.profile.secretsFound || []).includes('secret_archive_shadow')) {
        this._careerTitleTaps = 0;
        this.ui.closeCareerModal();
        this._triggerSecretEasterEgg({
          id: 'secret_archive_shadow',
          medalId: 'secret_archive_shadow',
          title: 'ТАЙНИК КОМИССАРА',
          gameType: 'lockpick_tumbler',
          xp: 150,
          stars: 1.5,
          shields: 1,
        });
      }
    });

    // Реферальная кнопка и секретная бонус-ссылка в Карьере
    this.ui.el.btnInviteFriend.addEventListener('click', () => this.handleInviteFriend());
    this.ui.el.btnShareBonusLink?.addEventListener('click', () => this.handleShareBonusLink());
    this.ui.el.btnWithdrawGift?.addEventListener('click', () => this.handleWithdrawGift());

    // Архив дел
    this.ui.el.btnArchive.addEventListener('click', () => {
      audio.playModalOpen();
      tma.haptic('select');
      this.openArchive();
    });

    // Нижняя панель: Подсказка / Сейф / Ночная смена / Ателье
    this.ui.el.btnHint.addEventListener('click', () => this.handleLabHint());
    this.ui.el.btnSafe.addEventListener('click', () => {
      audio.playModalOpen();
      this.openSafeMiniGame();
    });
    this.ui.el.btnNight.addEventListener('click', () => {
      if (this.busy) return;
      audio.playTypewriter();
      tma.haptic('select');
      if (this.state.mode === 'night') {
        this.startCase(this.state.todayCase, 'daily');
        this.ui.showToast(`Возврат к Делу дня #${this.state.todayCase}`);
      } else {
        this.startCase(this.state.profile.nightCaseNumber, 'night');
        this.ui.showToast(`Ночная смена · Дело #${this.state.profile.nightCaseNumber}`);
      }

      // Скрытая пасхалка #1: 10 переключений Ночь ↔ Дело дня -> одноразовая секретная игра «ШИФР ПОЛНОЧИ»!
      this._nightToggleStreak += 1;
      if (this._nightToggleStreak >= 10 && !(this.state.profile.secretsFound || []).includes('secret_eclipse')) {
        this._nightToggleStreak = 0;
        this._triggerSecretEasterEgg({
          id: 'secret_eclipse',
          medalId: 'secret_eclipse',
          title: 'ШИФР ПОЛНОЧИ',
          gameType: 'wiretap_cipher',
          xp: 200,
          stars: 2.0,
          tokens: 2,
        });
      }
    });
    this.ui.el.btnShop.addEventListener('click', () => {
      audio.playModalOpen();
      tma.haptic('select');
      this.openShop(this.currentShopTab);
    });

    // Вкладки Ателье
    this.ui.el.shopTabThemes.addEventListener('click', () => this.openShop('themes'));
    this.ui.el.shopTabThreads?.addEventListener('click', () => this.openShop('threads'));
    this.ui.el.shopTabFrames.addEventListener('click', () => this.openShop('frames'));
    this.ui.el.shopTabPacks.addEventListener('click', () => this.openShop('packs'));

    // Вкладки Архива и Кампании
    this.ui.el.archTabCampaign?.addEventListener('click', () => this.openArchive('campaign'));
    this.ui.el.archTabDaily?.addEventListener('click', () => this.openArchive('daily'));

    // Мини-игры: Сейф + Блиц-допрос + Кроссворд дня (нативная клавиатура ПК + телефона)
    this.ui.el.miniTabSafe?.addEventListener('click', () => this.switchMiniTab('safe'));
    this.ui.el.miniTabBlitz?.addEventListener('click', () => this.switchMiniTab('blitz'));
    this.ui.el.miniTabCrossword?.addEventListener('click', () => this.switchMiniTab('crossword'));
    this.ui.el.btnCwHint?.addEventListener('click', () => this.handleCrosswordHint());

    // Нативный ввод для телефона (iOS/Android) и ПК
    this.ui.el.cwNativeInput?.addEventListener('input', (e) => {
      const raw = String(e.target.value || '').trim();
      e.target.value = '';
      if (!raw) return;
      const lastChar = raw[raw.length - 1];
      if (/^[а-яА-ЯёЁ]$/.test(lastChar)) {
        this._onCrosswordInput(lastChar);
      }
    });
    this.ui.el.cwNativeInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        this._onCrosswordBackspace();
      }
    });

    // Закрытие мобильной клавиатуры по нажатию на любое пустое место внутри окна
    this.ui.el.safeModal?.addEventListener('click', (e) => {
      if (this.currentMiniTab !== 'crossword') return;
      if (!e.target.closest('.cw-cell:not(.is-void)') && e.target !== this.ui.el.cwNativeInput) {
        this.ui.el.cwNativeInput?.blur();
      }
    });

    // Ввод с физической клавиатуры на ПК, даже если скрытый input не в фокусе
    window.addEventListener('keydown', (e) => {
      if (!this.ui.el.safeModal?.open || this.currentMiniTab !== 'crossword') return;
      if (document.activeElement === this.ui.el.cwNativeInput) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        this._onCrosswordBackspace();
      } else if (/^[а-яА-ЯёЁ]$/.test(e.key)) {
        e.preventDefault();
        this._onCrosswordInput(e.key);
      }
    });
    this.ui.el.btnSafeSubmit.addEventListener('click', () => this.handleSafeSubmit());
    this.ui.el.btnSafeRetryAd.addEventListener('click', () => this.handleSafeRetryAd());
    this.ui.el.btnBlitzStart?.addEventListener('click', () => this.startBlitzGame());
    this.ui.el.btnBlitzTrue?.addEventListener('click', () => this.handleBlitzAnswer(true));
    this.ui.el.btnBlitzFalse?.addEventListener('click', () => this.handleBlitzAnswer(false));
    this.ui.el.safeModal?.addEventListener('close', () => this.stopBlitzTimer());

    // Окно победы
    this.ui.el.btnChallengeFriend.addEventListener('click', () => this.handleChallengeFriend());
    this.ui.el.btnNextNight.addEventListener('click', () => {
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.closeWinModal();
      this.startCase(this.state.profile.nightCaseNumber, 'night');
    });
    this.ui.el.btnShare.addEventListener('click', async () => {
      audio.playTypewriter();
      tma.haptic('select');
      const text = this.state.buildShareText();
      const res = await tma.shareResult(text);
      this.ui.showToast(
        res.method === 'clipboard'
          ? 'Отчёт скопирован в буфер обмена'
          : 'Открываем Telegram для отправки'
      );
    });

    // Окно поражения: 1-й повтор бесплатный (−1 жизнь), 2-й и далее — за рекламу (−1 жизнь каждый раз)!
    this.ui.el.btnRestoreLife.addEventListener('click', () => this.handleRestoreLife());
    this.ui.el.btnRestart.addEventListener('click', () => this.handleRetryAfterLose());

    // Архив
    this.ui.el.btnUnlockArchive.addEventListener('click', () => this.handleUnlockArchive());
  }

  handleCardClick(index) {
    if (this.busy) return;

    if (this.state.status === 'arrest') {
      const suspectSet = new Set(this.state.puzzle.suspectEvidenceIndices || []);
      if (!suspectSet.has(index)) {
        audio.playTypewriter();
        tma.haptic('select');
        this.ui.showToast('Главарь — один из подсвеченных подозреваемых-улик');
        return;
      }
      this.state.selectedCell = this.state.selectedCell === index ? null : index;
      this.state.statusMessage = null;
      this.state.statusTone = 'neutral';
      audio.playLighter();
      tma.haptic('select');
      this.ui.syncBoard(this.state);
      return;
    }

    if (this.state.status !== 'playing') return;

    if (this.state.revealed.has(index)) {
      this.state.inspectedCell = index;
      this.state.insightLink = null;
      this.state.statusMessage = null;
      this.state.statusTone = 'neutral';
      this.state.highlightedClues.clear();
      audio.playTypewriter();
      tma.haptic('select');
      this.ui.syncBoard(this.state);
      return;
    }

    const deducible = getDeducibleCells(this.state.revealed, this.state.puzzle);

    if (deducible.size > 0 && !deducible.has(index)) {
      audio.playError();
      tma.haptic('warning');
      this.ui.shakeCard(index);

      const clickedCard = this.state.puzzle?.cards?.[index];
      const inspClue = this.state.inspectedCell !== null ? this.state.puzzle?.clues?.[this.state.inspectedCell] : null;
      const isLinkedByThread = Boolean(inspClue && Array.isArray(inspClue.targets) && inspClue.targets.includes(index));

      const threadColorMap = {
        classic: 'красным нитям',
        emerald_cord: 'изумрудным нитям',
        gold_silk: 'золотым нитям',
        cyan_cipher: 'голубым нитям',
      };
      const threadPhrase = threadColorMap[this.state.profile.threadStyle || 'classic'] || 'нитям';

      this.state.selectedCell = null;
      this.state.statusMessage = isLinkedByThread && clickedCard
        ? `По «${clickedCard.name}» пока 2 варианта — сначала раскрой другую карточку по нитям`
        : `Недостаточно фактов — проверь карточки по ${threadPhrase} открытых улик`;
      this.state.statusTone = 'warning';
      this.state.highlightedClues = new Set(this.state.revealed);
      this.ui.syncBoard(this.state);

      clearTimeout(this.highlightTimer);
      this.highlightTimer = setTimeout(() => {
        this.state.highlightedClues.clear();
        this.ui.syncBoard(this.state);
      }, 1500);
      return;
    }

    const card = this.state.puzzle?.cards?.[index];
    if (card && shouldTriggerCardMinigame(card, this.state)) {
      this._triggerCardMinigame(index, card);
      return;
    }

    this.state.selectedCell = this.state.selectedCell === index ? null : index;
    // Если на этой карточке ранее пройдена экспертиза — показываем её сохранённую подсказку снова!
    if (this.state.selectedCell !== null && card?.forensicHint) {
      this.state.statusMessage = card.forensicHint;
      this.state.statusTone = 'success';
    } else {
      this.state.statusMessage = null;
      this.state.statusTone = 'neutral';
    }
    this.state.highlightedClues.clear();
    audio.playLighter();
    tma.haptic('select');
    this.ui.syncBoard(this.state);
  }

  _triggerCardMinigame(index, card, forceType = null) {
    this.state.cardMinigamesTriggered = (this.state.cardMinigamesTriggered || 0) + 1;
    const isEv = Boolean(card.isEvidence);

    // Ищем скрытую доп. подсказку от связанной карточки
    const clue = this.state.puzzle.clues[index];
    let linkedHint = null;
    if (clue && Array.isArray(clue.targets) && clue.targets.length > 0) {
      const targetIdx = clue.targets.find((t) => !this.state.revealed.has(t) && t !== index);
      if (targetIdx !== undefined) {
        const tCard = this.state.puzzle.cards[targetIdx];
        if (tCard) {
          linkedHint = `на полях упомянут «${tCard.name}» [${tCard.row + 1}-${tCard.col + 1}].`;
        }
      }
    }

    this.busy = true;
    launchCardMinigame({
      card,
      isEvidence: isEv,
      linkedHint,
      forensicPasses: this.state.profile.forensicPasses || 0,
      forceType,
      audio,
      haptic: (k) => tma.haptic(k),
      onUsePass: () => {
        this.state.profile.forensicPasses = Math.max(0, (this.state.profile.forensicPasses || 0) - 1);
        this.state.saveProfile();
      },
      onWin: (hintText) => {
        this.busy = false;
        card.minigameDone = true;
        card.forensicResult = isEv ? 'УЛИКА' : 'ЧИСТ';
        card.forensicHint = hintText;
        this.state.profile.cardMinigamesWon = (this.state.profile.cardMinigamesWon || 0) + 1;
        this.state.profile.xp = (this.state.profile.xp || 0) + 25;
        if (
          this.state.profile.cardMinigamesWon >= 5 &&
          !this.state.profile.medals.includes('forensic_expert')
        ) {
          this.state.profile.medals.push('forensic_expert');
          this.ui.showToast('Медаль «Полевой эксперт» получена! (+25 XP)');
        } else {
          this.ui.showToast('Экспертиза пройдена! +25 XP — выбери вердикт');
        }
        this.state.saveProfile();
        this.state.selectedCell = index;
        this.state.statusMessage = hintText;
        this.state.statusTone = 'success';
        this.state.saveSession();
        this._pushSessionToServer(false);
        const center = this.ui.getCardCenter(index);
        this.canvas.burst(center.x, center.y, '#EBC878', 22);
        this.ui.syncBoard(this.state);
      },
      onLose: (reason) => {
        this.busy = false;
        card.minigameDone = true;
        const cardEl = this.ui.cardEls[index];
        const center = this.ui.getCardCenter(index);
        this.canvas.burst(center.x, center.y, '#EF4444', 24);
        this.canvas.burst(center.x, center.y, '#F59E0B', 16);

        if (cardEl) {
          cardEl.classList.add('is-burning');
        }

        // Заменяем сгоревшую карточку новой резервной (сохраняя 100% логику дела!)
        setTimeout(() => {
          const usedIds = this.state.puzzle.cards.map((c) => c.id);
          const replacement = pickReserveCharacter(usedIds);
          const oldName = card.name;
          card.id = replacement.id;
          card.name = replacement.name;
          // Обновляем упоминания старого имени в текстах улик, чтобы логика оставалась кристальной
          for (const cl of this.state.puzzle.clues) {
            if (cl && typeof cl.text === 'string' && cl.text.includes(oldName)) {
              cl.text = cl.text.replaceAll(oldName, replacement.name);
            }
            if (cl && typeof cl.shortText === 'string' && cl.shortText.includes(oldName)) {
              cl.shortText = cl.shortText.replaceAll(oldName, replacement.name);
            }
          }
          this.ui.replaceCardVisual(index, card);
          this.ui.syncBoard(this.state);
        }, 580);

        this._applyLifeLoss(`${reason} Карточка заменена (-1 жетон репутации)`);
      },
    });
  }

  _applyLifeLoss(message) {
    this.state.lives = Math.max(0, this.state.lives - 1);
    this.state.mistakes += 1;
    this.state.resetCombo();
    this.state.saveSession();

    audio.playBadgeCrack();
    tma.haptic('error');
    this.ui.renderLives(this.state.lives, this.state.maxLives, {
      animateLoss: true,
      baseMaxLives: this.state.baseMaxLives,
    });
    const badgePos = this.ui.getLifeBadgeCenter(this.state.lives);
    this.canvas.burst(badgePos.x, badgePos.y, '#EF4444', 18);
    this.canvas.burst(badgePos.x, badgePos.y, '#EBC878', 10);

    this.state.selectedCell = null;
    this.state.statusMessage = message;
    this.state.statusTone = 'error';
    this.ui.showToast(message);
    this.ui.syncBoard(this.state);

    if (this.state.lives <= 0) {
      this.state.status = 'lost';
      this.state.saveSession();
      this.stopTimer();
      setTimeout(() => this.ui.openLoseModal(this.state), 480);
    }
  }

  handleDecision(guessIsEvidence) {
    if (this.busy || this.state.status !== 'playing') return;
    const idx = this.state.selectedCell;
    if (idx === null || this.state.revealed.has(idx)) return;

    const card = this.state.puzzle.cards[idx];
    const isCorrect = card.isEvidence === guessIsEvidence;

    if (isCorrect) {
      const { gainedCharge, combo } = this.state.registerCorrectDeduction();
      let msg = null;
      if (gainedCharge) {
        audio.playInsightReady();
        msg = 'Озарение накоплено! Доступна бесплатная Вспышка Интуиции';
      }
      this._revealCellSuccess(idx, msg, combo);
    } else {
      this.ui.shakeCard(idx);
      const center = this.ui.getCardCenter(idx);
      this.canvas.burst(center.x, center.y, '#EF4444', 12);
      this._applyLifeLoss(`Промах по «${card.name}» — перепроверь показания открытых карт`);
    }
  }

  _revealCellSuccess(idx, customMessage = null, combo = 1) {
    const card = this.state.puzzle.cards[idx];
    const prevTraitsCount = this.state.getUnlockedMastermindTraits().length;

    this.state.revealed.add(idx);
    this.state.selectedCell = null;
    this.state.inspectedCell = idx;
    this.state.insightLink = null;
    this.state.highlightedClues.clear();
    this.state.statusMessage = customMessage;
    this.state.statusTone = customMessage ? 'success' : 'neutral';

    audio.playCardFlip(combo);
    tma.haptic('success');
    this.ui.stampCard(idx);

    const center = this.ui.getCardCenter(idx);
    const burstColor = card.isEvidence ? '#EF4444' : '#10B981';
    this.canvas.burst(center.x, center.y, burstColor, 20);

    const totalTarget = this.state.getTotalTargetCells();
    const nextTraitsCount = this.state.getUnlockedMastermindTraits().length;
    if (nextTraitsCount > prevTraitsCount && this.state.revealed.size < totalTarget) {
      this.ui.showToast(`Найдена примета Главаря (${nextTraitsCount}/${this.state.puzzle.mastermindTraits.length})`);
    }

    if (this.state.revealed.size >= totalTarget) {
      this.state.status = 'arrest';
      this.state.selectedCell = null;
      this.state.statusMessage = null;
      this.state.statusTone = 'neutral';
      this.state.saveSession();
      this.ui.syncBoard(this.state);

      setTimeout(() => {
        audio.playArrestPhase();
        tma.haptic('impact');
        this.ui.showToast('Все улики собраны! Вычисли и арестуй Главаря');
      }, 260);
      return;
    }

    this.state.saveSession();
    this._pushSessionToServer(false);
    this.ui.syncBoard(this.state);
  }

  handleArrest() {
    if (this.busy || this.state.status !== 'arrest') return;
    const idx = this.state.selectedCell;
    if (idx === null) return;

    const card = this.state.puzzle.cards[idx];
    if (idx === this.state.puzzle.mastermindIndex) {
      this.stopTimer();
      this._pushSessionToServer(true);
      this.state.recordVictory();
      this.state.selectedCell = null;
      this.state.statusMessage = null;

      // Поведенческие скрытые достижения при победе!
      const hourNow = new Date().getHours();
      const secrets = this.state.profile.secretsFound || [];
      if (hourNow >= 0 && hourNow < 4 && !secrets.includes('secret_night_owl')) {
        secrets.push('secret_night_owl');
        this.state.profile.secretsFound = secrets;
        if (!this.state.profile.medals.includes('secret_night_owl')) this.state.profile.medals.push('secret_night_owl');
        this.state.profile.xp += 150;
        this.state.profile.starsBalance = Number(((this.state.profile.starsBalance || 0) + 1.5).toFixed(2));
        this.state.saveProfile();
        setTimeout(() => this.ui.showToast('Тайное достижение «Ночная сова»! +1.5 ★, +150 XP'), 1500);
      }
      if (
        this.state.difficulty === 'hard' &&
        this.state.elapsedSec <= 60 &&
        this.state.mistakes === 0 &&
        this.state.adHintsUsed === 0 &&
        !secrets.includes('secret_precision_60')
      ) {
        secrets.push('secret_precision_60');
        this.state.profile.secretsFound = secrets;
        if (!this.state.profile.medals.includes('secret_precision_60')) this.state.profile.medals.push('secret_precision_60');
        this.state.profile.xp += 250;
        this.state.profile.starsBalance = Number(((this.state.profile.starsBalance || 0) + 2.5).toFixed(2));
        this.state.saveProfile();
        setTimeout(() => this.ui.showToast('Тайное достижение «Холодный расчёт»! +2.5 ★, +250 XP'), 2100);
      }

      // Отправляем результат на сервер для таблицы лидеров и проверяем бонус-розыгрыш (10+ дней!)
      social.submitScore(this.state);
      const daysSolved = Object.keys(this.state.profile.solvedCases || {}).length;
      if (daysSolved >= 10 && this.state.mode === 'daily') {
        social.rollBonusLink(this.state).then((res) => {
          if (res?.granted && res.bonusLink) {
            this.state.profile.pendingBonusLink = res.bonusLink;
            this.state.saveProfile();
            setTimeout(() => {
              this.ui.showToast(`СЕКРЕТНЫЙ ВЫЗОВ! За ${daysSolved} дней тебе выпала ×3 бонус-ссылка в «Удостоверении»!`);
            }, 1600);
          }
        });
      }

      audio.playArrestStamp();
      tma.haptic('success');
      const center = this.ui.getCardCenter(idx);
      this.canvas.burst(center.x, center.y, '#F59E0B', 32);
      this.canvas.burst(center.x, center.y, '#C83630', 18);

      this.ui.syncBoard(this.state);
      this.ui.renderDuelBanner(this.state);

      setTimeout(() => {
        audio.playVictory();
        tma.haptic('success');
        this.canvas.celebrationShower();
        this.ui.renderNextCountdown(getMsUntilNextCase());
        this.ui.openWinModal(this.state);
      }, 560);
    } else {
      this.ui.shakeCard(idx);
      const center = this.ui.getCardCenter(idx);
      this.canvas.burst(center.x, center.y, '#EF4444', 14);
      this._applyLifeLoss(`«${card.name}» — лишь сообщник! Сверься с приметами Главаря.`);
    }
  }

  /**
   * Подсказка лаборатории:
   * 1) Сначала расходует бесплатную Вспышку Интуиции (за комбо Озарения) или постоянный Жетон Интуиции (из Сейфа/рефералов).
   * 2) Иначе — просмотр рекламы Adsgram, СТРОГО не более 2 раз за дело (MAX_AD_HINTS = 2)!
   */
  async handleLabHint() {
    if (this.busy) return;

    if (this.state.status === 'arrest') {
      this.ui.showToast('Сверь подсвеченных подозреваемых с приметами на бланке');
      return;
    }
    if (this.state.status !== 'playing') return;

    const hint = getHintCell(this.state.revealed, this.state.puzzle);
    if (!hint) return;

    // 1. Бесплатная Вспышка Интуиции (за комбо или из инвентаря Жетонов)
    if (this.state.insightCharges > 0 || (this.state.profile.insightTokens || 0) > 0) {
      if (this.state.insightCharges > 0) {
        this.state.insightCharges -= 1;
      } else {
        this.state.profile.insightTokens -= 1;
        this.state.saveProfile();
      }
      this.state.insightLink = { target: hint.index, sources: hint.contributingClues };
      this.state.selectedCell = hint.index;
      this.state.highlightedClues = new Set(hint.contributingClues);
      const card = this.state.puzzle.cards[hint.index];
      this.state.statusMessage = `Интуиция указала на «${card.name}» — золотые нити ведут от ключевых показаний`;
      this.state.statusTone = 'success';
      this.state.saveSession();

      audio.playInsightReady();
      tma.haptic('success');
      const center = this.ui.getCardCenter(hint.index);
      this.canvas.burst(center.x, center.y, '#F7D47A', 22);
      this.ui.syncBoard(this.state);
      return;
    }

    // 2. СТРОГИЙ ЛИМИТ: максимум 2 рекламные подсказки за дело!
    if (this.state.adHintsUsed >= MAX_AD_HINTS) {
      audio.playError();
      tma.haptic('warning');
      const limitMsg = `Лимит подсказок за рекламу исчерпан (${MAX_AD_HINTS}/${MAX_AD_HINTS}). Копи Озарение или взломай Сейф!`;
      this.state.statusMessage = limitMsg;
      this.state.statusTone = 'warning';
      this.ui.syncBoard(this.state);
      this.ui.showToast(limitMsg);
      return;
    }

    this.busy = true;
    audio.playTypewriter();
    tma.haptic('select');

    const adRes = await monetization.showRewardedAd(
      `Анализ улик в лаборатории (${this.state.adHintsUsed + 1}/${MAX_AD_HINTS})`
    );
    this.busy = false;

    if (!adRes.rewarded) {
      this.ui.showToast(adRes.message || 'Просмотр рекламы не завершён');
      return;
    }

    this.state.adHintsUsed += 1;
    this.state.profile.adsWatchedTotal = (this.state.profile.adsWatchedTotal || 0) + 1;
    this.state.saveProfile();
    this.state.saveSession();
    this.syncFromServer();

    const card = this.state.puzzle.cards[hint.index];
    const verdict = hint.isEvidence ? 'УЛИКА' : 'ЧИСТ';
    this._revealCellSuccess(
      hint.index,
      `Лаборатория (${this.state.adHintsUsed}/${MAX_AD_HINTS}) раскрыла «${card.name}» — ${verdict}`,
      Math.max(1, this.state.combo)
    );
  }

  async handleRestoreLife() {
    if (this.busy) return;
    if (this.state.getRemainingAdRevives() <= 0) {
      this.ui.showToast('В этом деле восстановление уже использовано');
      return;
    }

    this.busy = true;
    audio.playTypewriter();
    tma.haptic('select');

    const adRes = await monetization.showRewardedAd('Восстановление жетона репутации');
    this.busy = false;

    if (!adRes.rewarded) {
      this.ui.showToast(adRes.message || 'Просмотр рекламы не завершён');
      return;
    }

    this.state.adRevivesUsed += 1;
    this.state.profile.adsWatchedTotal = (this.state.profile.adsWatchedTotal || 0) + 1;
    this.state.saveProfile();
    this.state.lives = 1;
    if (this.state.timeLimitSec > 0 && this.state.elapsedSec >= this.state.timeLimitSec) {
      this.state.timeLimitSec += 45;
    }
    this.state.status = this.state.revealed.size >= this.state.getTotalTargetCells() ? 'arrest' : 'playing';
    this.state.statusMessage = 'Жетон репутации восстановлен — продолжи расследование';
    this.state.statusTone = 'success';
    this.state.saveSession();

    this.ui.closeLoseModal();
    this.ui.renderLives(this.state.lives, this.state.maxLives, { baseMaxLives: this.state.baseMaxLives });
    this.ui.syncBoard(this.state);
    this.startTimer();
    audio.playCardFlip(1);
    tma.haptic('success');
    this.syncFromServer();
  }

  async handleRetryAfterLose() {
    if (this.busy) return;
    const nextRetry = (this.state.retryCount || 0) + 1;

    // 1-й повтор бесплатный, 2-й и последующие — за просмотр рекламы!
    if (nextRetry >= 2) {
      this.busy = true;
      audio.playTypewriter();
      tma.haptic('select');
      const adRes = await monetization.showRewardedAd('Повторная попытка расследования');
      this.busy = false;
      if (!adRes.rewarded) {
        this.ui.showToast(adRes.message || 'Для повторной попытки нужно досмотреть рекламу');
        return;
      }
      this.state.profile.adsWatchedTotal = (this.state.profile.adsWatchedTotal || 0) + 1;
      this.state.saveProfile();
      this.syncFromServer();
    } else {
      audio.playTypewriter();
      tma.haptic('select');
    }

    this.ui.closeLoseModal();
    this.state._justRetried = true;
    this.startCase(this.state.caseNumber, this.state.mode, this.state.difficulty, {
      resumeIfSaved: false,
      retryCount: nextRetry,
    });
    this._pushSessionToServer(false);
  }

  _renderCareerTasks() {
    const slotEl = document.getElementById('adsgram-task-slot');
    if (slotEl && !slotEl.dataset.mounted && !tma.isMock && monetization.adsgramTaskBlockId) {
      slotEl.dataset.mounted = '1';
      slotEl.innerHTML = `<adsgram-task data-block-id="${monetization.adsgramTaskBlockId}" data-debug="false" class="adsgram-task-el"></adsgram-task>`;
      const taskWidget = slotEl.querySelector('adsgram-task');
      if (taskWidget) {
        taskWidget.addEventListener('reward', async () => {
          this.state.profile.starsBalance = Number(((this.state.profile.starsBalance || 0) + 0.5).toFixed(2));
          this.state.profile.adsWatchedTotal = (this.state.profile.adsWatchedTotal || 0) + 1;
          await this.state.saveProfile();
          this.syncFromServer();
          audio.playVictory();
          tma.haptic('success');
          this.ui.showToast('Партнёрское задание выполнено! +0.5 ★');
          this.ui.openCareerModal(this.state);
        });
      }
    }

    const listEl = this.ui.el.careerTasksList;
    if (!listEl) return;
    const done = new Set(this.state.profile.completedTasks || []);
      const tasks = [
      { id: 'task_tg_sub', title: 'Подписка на Telegram-канал', reward: 1.0, kind: 'tg' },
      { id: 'task_3_cases', title: `Раскрыть 3 дела (${Math.min(3, this.state.profile.totalSolved || 0)}/3)`, reward: 1.5, kind: 'cases', ready: (this.state.profile.totalSolved || 0) >= 3 },
      { id: 'task_5_ads', title: `Посмотреть 3 рекламы (${Math.min(3, this.state.profile.adsWatchedTotal || 0)}/3)`, reward: 1.0, kind: 'ads', ready: (this.state.profile.adsWatchedTotal || 0) >= 3 },
    ];

    listEl.innerHTML = tasks
      .map((t) => {
        const isDone = done.has(t.id);
        return `
          <div class="task-row ${isDone ? 'is-done' : ''}">
            <div class="task-info">
              <strong>${t.title}</strong>
              <span class="task-reward tabular-nums">+${t.reward.toFixed(1)} ★</span>
            </div>
            <button type="button" class="btn-3d ${isDone ? 'btn-ghost' : 'btn-amber'} btn-compact" data-task-id="${t.id}" ${isDone ? 'disabled' : ''}>
              ${isDone ? 'ГОТОВО' : 'ЗАБРАТЬ'}
            </button>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('button[data-task-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = tasks.find((t) => t.id === btn.dataset.taskId);
        if (task) this._handleClaimTask(task);
      });
    });
  }

  async _handleClaimTask(task) {
    if (this.busy) return;
    const done = this.state.profile.completedTasks || [];
    if (done.includes(task.id)) return;

    if (task.kind === 'cases' || task.kind === 'ads') {
      if (!task.ready) {
        this.ui.showToast('Условие задания ещё не выполнено!');
        return;
      }
    } else if (task.kind === 'tg') {
      const res = await social.checkTgSubscription();
      if (!res?.ok || !res.subscribed) {
        this.ui.showToast(res?.error || 'Сначала подпишись на Telegram-канал игры, затем нажми снова');
        return;
      }
    }

    this.state.profile.completedTasks.push(task.id);
    this.state.profile.starsBalance = Number(((this.state.profile.starsBalance || 0) + task.reward).toFixed(2));
    await this.state.saveProfile();
    this.syncFromServer();
    audio.playVictory();
    tma.haptic('success');
    this.ui.showToast(`Задание выполнено! +${task.reward.toFixed(1)} ★`);
    this.ui.openCareerModal(this.state);
    this._renderCareerTasks();
  }

  _triggerSecretEasterEgg({ id, medalId, title, gameType, xp = 150, stars = 1.5, tokens = 0, shields = 0 }) {
    if (this.busy) return;
    if (!Array.isArray(this.state.profile.secretsFound)) this.state.profile.secretsFound = [];
    if (this.state.profile.secretsFound.includes(id)) return;

    audio.playInsightReady();
    tma.haptic('impact');
    this.ui.showToast(`СЕКРЕТ НАЙДЕН: «${title}»! Одноразовое испытание открыто!`);
    this.busy = true;

    setTimeout(() => {
      launchCardMinigame({
        card: { id: 'dossier', name: title, kind: 'item' },
        isEvidence: true,
        forceType: gameType,
        standalone: true,
        audio,
        haptic: (k) => tma.haptic(k),
        onWin: () => {
          this.busy = false;
          if (!this.state.profile.secretsFound.includes(id)) {
            this.state.profile.secretsFound.push(id);
          }
          if (!this.state.profile.medals.includes(medalId)) {
            this.state.profile.medals.push(medalId);
          }
          this.state.profile.xp += xp;
          this.state.profile.starsBalance = Number(((this.state.profile.starsBalance || 0) + stars).toFixed(2));
          if (tokens) this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + tokens;
          if (shields) this.state.profile.streakShields = (this.state.profile.streakShields || 0) + shields;
          this.state.saveProfile();
          this.syncFromServer();
          this.ui.renderBottomBar(this.state);
          this.canvas.burst(window.innerWidth / 2, window.innerHeight * 0.45, '#F7D47A', 42);
          this.ui.showToast(`Тайное достижение открыто! +${stars} ★, +${xp} XP!`);
        },
        onLose: (reason) => {
          this.busy = false;
          this.ui.showToast(`${reason} Секрет снова затаился — попробуй найти его ещё раз!`);
        },
        onClose: () => {
          this.busy = false;
          this.ui.showToast('Секрет снова затаился — его можно найти ещё раз.');
        },
      });
    }, 320);
  }

  async handleWithdrawGift() {
    const bal = Number(this.state.profile.starsBalance || 0);
    if (bal < 15) {
      this.ui.showToast(`Минимум для вывода подарком Telegram — 15 ★ (у тебя ${bal.toFixed(1)} ★)`);
      return;
    }
    const cost = bal >= 50 ? 50 : bal >= 25 ? 25 : 15;
    const giftName = cost === 50 ? 'Подарок Telegram (50 ★)' : cost === 25 ? 'Роза / Подарок (25 ★)' : 'Мишка / Сердце (15 ★)';
    const res = await social.requestWithdraw(cost, giftName);
    if (res?.ok) {
      this.state.profile.starsBalance = Number(res.newBalance ?? Math.max(0, bal - cost));
      await this.state.saveProfile();
      this.ui.openCareerModal(this.state);
      audio.playVictory();
      tma.haptic('success');
      this.ui.showToast(`Заявка на «${giftName}» отправлена! Подарок придёт в Telegram.`);
    } else {
      this.ui.showToast(res?.error || 'Не удалось оформить заявку на вывод');
    }
  }

  /* ==================== ЛИДЕРБОРД ==================== */
  async openLeaderboard(tab = 'alltime') {
    this.currentLbTab = tab;
    this.ui.openLeaderboardModal(tab);
    const { entries, selfId } = await social.fetchLeaderboard(this.state, tab);
    this.ui.renderLeaderboard(entries, tab, selfId, (sec) => this.state.formatTime(sec));
  }

  /* ==================== МИНИ-ИГРЫ: «ВЗЛОМ СЕЙФА» + «БЛИЦ-ДОПРОС» + «КРОССВОРД ДНЯ» ==================== */
  openSafeMiniGame() {
    if (this.safeGame.caseNumber !== this.state.todayCase) {
      this.safeGame.reset(this.state.todayCase, { restoreSaved: true });
    }
    if (this.blitzGame.caseNumber !== this.state.todayCase) {
      this.blitzGame.reset(this.state.todayCase);
    }
    if (this.crosswordGame.caseNumber !== this.state.todayCase) {
      this.crosswordGame.loadOrReset(this.state.todayCase);
    }
    audio.playTypewriter();
    tma.haptic('select');
    this.ui.setMiniGameTab(this.currentMiniTab);
    this.ui.renderBlitzModal(this.blitzGame, this.state);
    this._renderCrossword();
    this.ui.openSafeModal(this.safeGame, this.state, (slot, delta) => {
      this._onSafeDial(slot, delta);
    });
  }

  switchMiniTab(tab) {
    this.currentMiniTab = tab;
    if (tab !== 'blitz') this.stopBlitzTimer();
    audio.playTypewriter();
    tma.haptic('select');
    this.ui.setMiniGameTab(tab);
    this.ui.renderBlitzModal(this.blitzGame, this.state);
    if (tab === 'crossword') this._renderCrossword();
  }

  _renderCrossword(completedFlash = null) {
    this.ui.renderCrosswordModal(this.crosswordGame, {
      completedFlash,
      onSelectCell: (r, c) => {
        this.crosswordGame.selectCell(r, c);
        audio.playTypewriter();
        tma.haptic('select');
        this._renderCrossword();
      },
      onInputChar: (ch) => this._onCrosswordInput(ch),
      onBackspace: () => this._onCrosswordBackspace(),
    });
  }

  _onCrosswordInput(ch) {
    const res = this.crosswordGame.inputLetter(ch);
    if (!res.changed) return;
    const comp = this.crosswordGame.getActiveWordCompletion();
    if (comp?.status === 'correct') {
      audio.playCardFlip(3);
      tma.haptic('success');
    } else if (comp?.status === 'wrong') {
      audio.playError();
      tma.haptic('warning');
    } else {
      audio.playTypewriter();
      tma.haptic('select');
    }
    if (res.solvedNow) {
      this._finishCrosswordWin();
    }
    this._renderCrossword(comp);
  }

  _onCrosswordBackspace() {
    this.crosswordGame.backspace();
    audio.playTypewriter();
    this._renderCrossword();
  }

  handleCrosswordHint() {
    const res = this.crosswordGame.revealHintCell();
    if (!res.ok) return;
    audio.playInsightReady();
    tma.haptic('success');
    if (res.solvedNow) this._finishCrosswordWin();
    this._renderCrossword();
  }

  _finishCrosswordWin() {
    const firstToday = this.state.profile.crosswordSolvedCase !== this.state.todayCase;
    if (firstToday) {
      this.state.profile.crosswordSolvedCase = this.state.todayCase;
      this.state.profile.crosswordTotal = (this.state.profile.crosswordTotal || 0) + 1;
      this.state.profile.xp += 120;
      this.state.profile.starsBalance = Number(((this.state.profile.starsBalance || 0) + 0.5).toFixed(2));
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 2;
      this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 1;
      if (!this.state.profile.medals.includes('crossword_master')) {
        this.state.profile.medals.push('crossword_master');
      }
      this.state.saveProfile();
      this.ui.renderBottomBar(this.state);
      audio.playVictory();
      tma.haptic('success');
      this.canvas.burst(window.innerWidth / 2, window.innerHeight * 0.45, '#F5C968', 36);
      this.ui.showToast('Кроссворд дня разгадан! +0.5 ★, +120 XP, +2 Интуиции и +1 Щит!');
    }
  }

  async handleClaimBonusLink(token, fallbackGameType) {
    const res = await social.claimBonusLink(token);
    if (!res?.ok) {
      this.ui.showToast(res?.error || 'Секретная ссылка недоступна');
      return;
    }
    const gameType = res.gameType || fallbackGameType;
    this.ui.showToast(`Секретный вызов принят! Осталось активаций: ${res.remaining}/${res.maxActivations}`);
    launchCardMinigame({
      card: { id: 'dossier', name: 'Секретный вызов ×3', kind: 'item' },
      isEvidence: true,
      forceType: gameType,
      standalone: true,
      audio,
      haptic: (k) => tma.haptic(k),
      onWin: () => {
        this.state.profile.cardMinigamesWon = (this.state.profile.cardMinigamesWon || 0) + 1;
        this.state.profile.xp += 150;
        this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 2;
        this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 1;
        this.state.saveProfile();
        this.ui.renderBottomBar(this.state);
        this.canvas.burst(window.innerWidth / 2, window.innerHeight * 0.45, '#F5C968', 40);
        this.ui.showToast('Секретный вызов пройден! ×3 Награда: +150 XP, +2 Интуиции, +1 Щит!');
      },
      onLose: (reason) => {
        this.ui.showToast(`${reason} Попытка секретного вызова завершена.`);
      },
    });
  }

  async handleShareBonusLink() {
    const bl = this.state.profile.pendingBonusLink;
    if (!bl || !bl.url) return;
    audio.playTypewriter();
    tma.haptic('select');
    const text = `Секретный вызов Синдиката в «УЛИКЕ ДНЯ»! Пройди спец-экспертизу с ×3 наградой (+150 XP, +2 Интуиции, +1 Щит). Лимит активаций ограничен (${bl.maxActivations})!`;
    const res = await tma.shareResult(text, bl.url);
    this.ui.showToast(res.method === 'clipboard' ? 'Бонус-ссылка скопирована!' : 'Отправляем бонус-ссылку в Telegram');
  }

  stopBlitzTimer() {
    if (this.blitzTimerId) {
      clearInterval(this.blitzTimerId);
      this.blitzTimerId = null;
    }
  }

  startBlitzGame() {
    if (this.state.profile.blitzClearedCase === this.state.todayCase) return;
    this.blitzGame.reset(this.state.todayCase);
    this.blitzGame.start();
    audio.playDialTick();
    tma.haptic('impact');
    this.ui.renderBlitzModal(this.blitzGame, this.state);

    this.stopBlitzTimer();
    this.blitzTimerId = setInterval(() => {
      const st = this.blitzGame.tick();
      this.ui.renderBlitzModal(this.blitzGame, this.state);
      if (st !== 'playing') {
        this.stopBlitzTimer();
        this._finishBlitzGame(st);
      }
    }, 1000);
  }

  handleBlitzAnswer(val) {
    const res = this.blitzGame.answer(val);
    if (!res) return;
    if (res.isCorrect) {
      audio.playCardFlip(res.correct);
      tma.haptic('success');
    } else {
      audio.playError();
      tma.haptic('error');
    }
    this.ui.renderBlitzModal(this.blitzGame, this.state);
    if (res.status !== 'playing') {
      this.stopBlitzTimer();
      this._finishBlitzGame(res.status);
    }
  }

  _finishBlitzGame(status) {
    if (status === 'won') {
      this.state.profile.blitzClearedCase = this.state.todayCase;
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 1;
      this.state.profile.xp += 45;
      let extra = '';
      if (this.blitzGame.correct === this.blitzGame.questions.length) {
        this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 1;
        extra = ' и +1 Щит серии (5/5)!';
      }
      this.state.saveProfile();
      this.ui.renderBottomBar(this.state);
      audio.playSafeUnlock();
      tma.haptic('success');
      this.canvas.burst(window.innerWidth / 2, window.innerHeight * 0.45, '#49B882', 28);
      this.ui.showToast(`Блиц пройден! +1 Жетон Интуиции, +45 XP${extra}`);
    } else {
      audio.playError();
      this.ui.showToast(`Набрано ${this.blitzGame.correct}/5 — попробуй ещё раз!`);
    }
    this.ui.renderBlitzModal(this.blitzGame, this.state);
  }

  _onSafeDial(slot, delta) {
    this.safeGame.stepDial(slot, delta);
    audio.playDialTick();
    tma.haptic('select');
    this.ui.renderSafeModal(this.safeGame, this.state, (s, d) => this._onSafeDial(s, d));
  }

  handleSafeSubmit() {
    // Скрытая детективная пасхалка #6: код «1928» (год событий игры на всех фото!) открывает двойное дно сейфа!
    if (
      this.safeGame.dial.join('') === '1928' &&
      !(this.state.profile.secretsFound || []).includes('secret_safe_1928')
    ) {
      this.ui.closeSafeModal();
      this._triggerSecretEasterEgg({
        id: 'secret_safe_1928',
        medalId: 'secret_safe_1928',
        title: 'СЕКРЕТ 1928 ГОДА',
        gameType: 'chemical_lab',
        xp: 200,
        stars: 2.0,
        shields: 1,
      });
      return;
    }

    const res = this.safeGame.submitGuess();
    if (!res) return;
    if (res.error) {
      audio.playError();
      tma.haptic('warning');
      this.ui.showToast(res.error);
      return;
    }

    if (res.status === 'won') {
      this.state.profile.safeCrackedCase = this.state.todayCase;
      this.state.profile.safeCracksTotal = (this.state.profile.safeCracksTotal || 0) + 1;
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 1;
      this.state.profile.xp += 50;

      let extraText = '';
      if (this.state.profile.safeCracksTotal % 3 === 0) {
        this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 1;
        extraText = ' и +1 Щит серии!';
      }
      if (!this.state.profile.medals.includes('safe_cracker')) {
        this.state.profile.medals.push('safe_cracker');
      }
      this.state.saveProfile();
      this.ui.renderBottomBar(this.state);

      audio.playSafeUnlock();
      tma.haptic('success');
      this.canvas.burst(window.innerWidth / 2, window.innerHeight * 0.45, '#F59E0B', 32);
      this.ui.showToast(`Сейф взломан! +1 Жетон Интуиции, +50 XP${extraText}`);
    } else if (res.status === 'lost') {
      audio.playError();
      tma.haptic('error');
      this.ui.showToast('Замок заклинило! Можно взять ещё попытку за рекламу.');
    } else {
      audio.playLighter();
      tma.haptic('select');
    }

    this.ui.renderSafeModal(this.safeGame, this.state, (s, d) => this._onSafeDial(s, d));
  }

  async handleSafeRetryAd() {
    if (this.busy) return;
    this.busy = true;
    const adRes = await monetization.showRewardedAd('Дополнительный набор отмычек для сейфа');
    this.busy = false;
    if (!adRes.rewarded) {
      this.ui.showToast(adRes.message || 'Просмотр рекламы не завершён');
      return;
    }
    this.state.profile.safeAdUsedCase = this.state.todayCase;
    this.state.profile.adsWatchedTotal = (this.state.profile.adsWatchedTotal || 0) + 1;
    this.state.saveProfile();
    this.syncFromServer();
    this.safeGame.reset(this.state.todayCase);
    audio.playDialTick();
    this.ui.showToast('Новые отмычки готовы — у тебя ещё 5 попыток!');
    this.ui.renderSafeModal(this.safeGame, this.state, (s, d) => this._onSafeDial(s, d));
  }

  /* ==================== АТЕЛЬЕ И МАГАЗИН STARS ==================== */
  openShop(tab = 'themes') {
    this.currentShopTab = tab;
    this.ui.openShopModal(tab, this.state, monetization.getStatus(), {
      onSelectTheme: (theme) => this.handleSelectOrBuyTheme(theme),
      onSelectThread: (thread) => this.handleSelectOrBuyThread(thread),
      onSelectStamp: (stamp) => this.handleSelectOrBuyStamp(stamp),
      onSelectFrame: (frame) => this.handleSelectOrBuyFrame(frame),
      onBuyPack: (pack) => this.handleBuyPack(pack),
    });
  }

  async handleSelectOrBuyThread(thread) {
    if (this.busy) return;
    audio.playTypewriter();
    tma.haptic('select');

    if ((this.state.profile.ownedThreads || ['classic']).includes(thread.id)) {
      this.state.profile.threadStyle = thread.id;
      this.ui.applyCosmetics(thread.id, this.state.profile.stampStyle);
      this.ui.renderThreads(this.state, true);
      this.state.saveProfile();
      this.openShop('threads');
      this.ui.showToast(`Стиль нитей: «${thread.name}»`);
      return;
    }

    this.busy = true;
    const res = await monetization.purchaseStars({
      itemId: `thread_${thread.id}`,
      title: `Нить «${thread.name}»`,
      description: thread.desc,
      stars: thread.priceStars,
    });
    this.busy = false;

    if (res.paid) {
      if (!Array.isArray(this.state.profile.ownedThreads)) this.state.profile.ownedThreads = ['classic'];
      this.state.profile.ownedThreads.push(thread.id);
      this.state.profile.threadStyle = thread.id;
      this.ui.applyCosmetics(thread.id, this.state.profile.stampStyle);
      this.ui.renderThreads(this.state, true);
      this.state.saveProfile();
      audio.playVictory();
      tma.haptic('success');
      this.openShop('threads');
      this.ui.showToast(`Открыта нить «${thread.name}»!`);
    }
  }

  async handleSelectOrBuyStamp(stamp) {
    if (this.busy) return;
    audio.playTypewriter();
    tma.haptic('select');

    if ((this.state.profile.ownedStamps || ['classic']).includes(stamp.id)) {
      this.state.profile.stampStyle = stamp.id;
      this.ui.applyCosmetics(this.state.profile.threadStyle, stamp.id);
      this.state.saveProfile();
      this.openShop('threads');
      this.ui.showToast(`Стиль штампа: «${stamp.name}»`);
      return;
    }

    this.busy = true;
    const res = await monetization.purchaseStars({
      itemId: `stamp_${stamp.id}`,
      title: `Штамп «${stamp.name}»`,
      description: stamp.desc,
      stars: stamp.priceStars,
    });
    this.busy = false;

    if (res.paid) {
      if (!Array.isArray(this.state.profile.ownedStamps)) this.state.profile.ownedStamps = ['classic'];
      this.state.profile.ownedStamps.push(stamp.id);
      this.state.profile.stampStyle = stamp.id;
      this.ui.applyCosmetics(this.state.profile.threadStyle, stamp.id);
      this.state.saveProfile();
      audio.playVictory();
      tma.haptic('success');
      this.openShop('threads');
      this.ui.showToast(`Открыт штамп «${stamp.name}»!`);
    }
  }

  async handleSelectOrBuyTheme(theme) {
    if (this.busy) return;
    audio.playTypewriter();
    tma.haptic('select');

    if (this.state.profile.ownedThemes.includes(theme.id)) {
      this.applyTheme(theme.id);
      this.state.saveProfile();
      this.openShop('themes');
      this.ui.showToast(`Стиль стола: «${theme.name}»`);
      return;
    }

    this.busy = true;
    const res = await monetization.purchaseStars({
      itemId: `theme_${theme.id}`,
      title: `Стиль «${theme.name}»`,
      description: theme.desc,
      stars: theme.priceStars,
    });
    this.busy = false;

    if (res.paid) {
      this.state.profile.ownedThemes.push(theme.id);
      if (theme.unlocksArchive) {
        this.state.profile.archiveUnlocked = true;
        this.state.profile.vipUnlocked = true;
      }
      this.applyTheme(theme.id);
      this.state.saveProfile();
      audio.playVictory();
      tma.haptic('success');
      this.canvas.burst(window.innerWidth / 2, window.innerHeight * 0.45, theme.accent, 28);
      this.openShop('themes');
      this.ui.showToast(`Открыт стиль «${theme.name}»!`);
    }
  }

  async handleSelectOrBuyFrame(frame) {
    if (this.busy) return;
    audio.playTypewriter();
    tma.haptic('select');

    if (this.state.profile.ownedFrames.includes(frame.id)) {
      this.state.profile.profileFrame = frame.id;
      this.state.saveProfile();
      social.submitScore(this.state);
      this.openShop('frames');
      this.ui.showToast(`Рамка профиля: «${frame.name}»`);
      return;
    }

    if (frame.unlockByReferrals) {
      this.ui.showToast(`Пригласи ${frame.unlockByReferrals} друзей, чтобы открыть эту рамку!`);
      return;
    }

    this.busy = true;
    const res = await monetization.purchaseStars({
      itemId: `frame_${frame.id}`,
      title: `Рамка «${frame.name}»`,
      description: frame.desc,
      stars: frame.priceStars,
    });
    this.busy = false;

    if (res.paid) {
      this.state.profile.ownedFrames.push(frame.id);
      this.state.profile.profileFrame = frame.id;
      this.state.saveProfile();
      social.submitScore(this.state);
      audio.playVictory();
      tma.haptic('success');
      this.openShop('frames');
      this.ui.showToast(`Надета рамка «${frame.name}»!`);
    }
  }

  async handleBuyPack(pack) {
    if (this.busy || pack.owned) return;
    this.busy = true;
    const res = await monetization.purchaseStars({
      itemId: pack.id,
      title: pack.title,
      description: pack.desc,
      stars: pack.priceStars,
    });
    this.busy = false;

    if (!res.paid) {
      if (res.message) this.ui.showToast(res.message);
      return;
    }

    if (pack.id === 'pack_shields') {
      this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 2;
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 2;
    } else if (pack.id === 'pack_forensic') {
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 3;
      this.state.profile.forensicPasses = (this.state.profile.forensicPasses || 0) + 3;
    } else if (pack.id === 'pack_archive') {
      this.state.profile.archiveUnlocked = true;
    } else if (pack.id === 'pack_night_watch') {
      if (!this.state.profile.ownedThemes.includes('midnight')) this.state.profile.ownedThemes.push('midnight');
      if (!Array.isArray(this.state.profile.ownedThreads)) this.state.profile.ownedThreads = ['classic'];
      if (!this.state.profile.ownedThreads.includes('cyan_cipher')) this.state.profile.ownedThreads.push('cyan_cipher');
      this.state.profile.threadStyle = 'cyan_cipher';
      this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 2;
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 3;
      this.applyTheme('midnight');
      this.ui.applyCosmetics('cyan_cipher', this.state.profile.stampStyle);
      this.ui.renderThreads(this.state, true);
    } else if (pack.id === 'pack_vip') {
      this.state.profile.vipUnlocked = true;
      this.state.profile.archiveUnlocked = true;
      if (!this.state.profile.ownedThemes.includes('gold')) this.state.profile.ownedThemes.push('gold');
      if (!this.state.profile.ownedFrames.includes('gold_syndicate')) this.state.profile.ownedFrames.push('gold_syndicate');
      this.state.profile.profileFrame = 'gold_syndicate';
      this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 3;
      this.applyTheme('gold');
    } else if (pack.id === 'pack_season_pass') {
      this.state.profile.seasonPass = true;
      this.state.profile.archiveUnlocked = true;
      if (!this.state.profile.ownedThreads.includes('gold_silk')) this.state.profile.ownedThreads.push('gold_silk');
      if (!this.state.profile.ownedStamps.includes('gold_foil')) this.state.profile.ownedStamps.push('gold_foil');
      this.state.profile.threadStyle = 'gold_silk';
      this.state.profile.stampStyle = 'gold_foil';
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 5;
      this.state.profile.streakShields = (this.state.profile.streakShields || 0) + 3;
      this.ui.applyCosmetics('gold_silk', 'gold_foil');
      this.ui.renderThreads(this.state, true);
    } else if (pack.id === 'pack_coffee') {
      this.state.profile.donorBadge = true;
      this.state.profile.insightTokens = (this.state.profile.insightTokens || 0) + 2;
    }

    this.state.saveProfile();
    this.ui.renderBottomBar(this.state);
    audio.playVictory();
    tma.haptic('success');
    this.openShop('packs');
    this.ui.showToast(`Набор «${pack.title}» активирован!`);
  }

  /* ==================== ВЫЗОВ ДРУГУ И РЕФЕРАЛЫ ==================== */
  async handleChallengeFriend() {
    audio.playTypewriter();
    tma.haptic('select');
    const url = this.state.buildChallengeLink();
    const text = `Я раскрыл Дело #${this.state.caseNumber} («${this.state.puzzle.scenario.title}») за ${this.state.formatTime()}! Сможешь побить моё время чистой логикой?`;
    const res = await tma.shareResult(text, url);
    this.ui.showToast(
      res.method === 'clipboard'
        ? 'Ссылка-вызов скопирована! Отправь её другу'
        : 'Отправляем вызов другу в Telegram'
    );
  }

  async handleInviteFriend() {
    audio.playTypewriter();
    tma.haptic('select');
    const url = this.state.buildReferralLink();
    const text = 'Присоединяйся к детективной игре «УЛИКА ДНЯ»! За старт по моей ссылке ты получишь +100 XP и бесплатный Жетон Интуиции.';
    const res = await tma.shareResult(text, url);
    this.ui.showToast(
      res.method === 'clipboard'
        ? 'Реферальная ссылка скопирована в буфер!'
        : 'Открываем Telegram для приглашения друга'
    );
  }

  openArchive(tab = this.currentArchiveTab) {
    this.currentArchiveTab = tab;
    this.ui.openArchiveModal(this.state, {
      tab,
      onSelectCase: (caseNum, isLocked) => {
        if (isLocked) {
          this.handleUnlockArchive(caseNum);
          return;
        }
        audio.playTypewriter();
        tma.haptic('select');
        this.ui.closeArchiveModal();
        this.startCase(caseNum, 'daily');
      },
      onSelectCampaign: (lvl, isLocked) => {
        if (isLocked) {
          audio.playError();
          tma.haptic('warning');
          this.ui.showToast(`Сначала пройди операцию #${lvl.id - 1}!`);
          return;
        }
        audio.playTypewriter();
        tma.haptic('select');
        this.ui.closeArchiveModal();
        this.startCase(lvl.id, 'campaign', lvl.difficulty, { resumeIfSaved: false, campaignLevel: lvl });
        this.ui.showToast(`Операция #${lvl.id}: «${lvl.title}»`);
      },
    });
  }

  async handleUnlockArchive(targetCaseAfterUnlock = null) {
    if (this.busy) return;
    this.busy = true;
    audio.playTypewriter();
    tma.haptic('select');

    const res = await monetization.purchaseStars({
      itemId: 'pack_archive',
      title: 'Архив дел',
      description: 'Разблокировать все предыдущие дела архива навсегда.',
      stars: 50,
    });
    this.busy = false;

    if (res.paid) {
      this.state.profile.archiveUnlocked = true;
      this.state.saveProfile();
      audio.playVictory();
      tma.haptic('success');
      this.ui.showToast('Архив дел разблокирован');
      if (targetCaseAfterUnlock) {
        this.ui.closeArchiveModal();
        this.startCase(targetCaseAfterUnlock, 'daily');
      } else {
        this.openArchive();
      }
    } else if (res.message) {
      this.ui.showToast(res.message);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new UlikaDnyaApp();
  app.init();
  window.__ulikaApp = app;
});
