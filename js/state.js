// js/state.js
// Состояние игры: фиксированный расклад при переключении «Секретного протокола»,
// мульти-сессионное сохранение, поля 4×4 / 4×5 / 5×6, бесконечная процедурная Кампания,
// Кроссворд дня, рефералы, бонус-ссылки за 10 дней, дуэли и профиль.

import { tma } from './tma.js';
import { generatePuzzle, getTodayCaseNumber, generateCampaignSeason } from './puzzleEngine.js';

const PROFILE_KEY = 'profile_v3';
const SESSIONS_KEY = 'ulika_sessions_v4';
const PUZZLE_ENGINE_VERSION = 4;

export const MAX_LIVES = 3;
export const HARD_MAX_LIVES = 2;
export const MAX_AD_HINTS = 2;
export const MAX_AD_REVIVES = 1;
export const INSIGHT_STEP = 4;
export const MAX_INSIGHT_CHARGES = 2;

export const DETECTIVE_RANKS = [
  { id: 'intern', title: 'Стажёр', minXp: 0 },
  { id: 'sleuth', title: 'Сыщик', minXp: 150 },
  { id: 'investigator', title: 'Следователь', minXp: 400 },
  { id: 'inspector', title: 'Инспектор', minXp: 800 },
  { id: 'senior', title: 'Старший инспектор', minXp: 1400 },
  { id: 'commissioner', title: 'Комиссар', minXp: 2200 },
  { id: 'legend', title: 'Легенда сыска', minXp: 3500 },
];

export const MEDALS_CATALOG = [
  { id: 'first_arrest', title: 'Первый ордер', desc: 'Арестуй первого Главаря Синдиката' },
  { id: 'flawless', title: 'Безупречный след', desc: 'Раскрой дело без единой ошибки' },
  { id: 'combo_6', title: 'Цепной разум', desc: 'Собери серию Озарения ×6 подряд' },
  { id: 'speedrun', title: 'Молния дедукции', desc: 'Раскрой дело быстрее 90 секунд' },
  { id: 'hardcore_win', title: 'Секретный протокол', desc: 'Раскрой дело в режиме Хардкор' },
  { id: 'safe_cracker', title: 'Медвежатник', desc: 'Взломай ежедневный сейф Синдиката' },
  { id: 'forensic_expert', title: 'Полевой эксперт', desc: 'Пройди 5 криминалистических экспертиз' },
  { id: 'crossword_master', title: 'Эрудит сыска', desc: 'Разгадай Кроссворд дня целиком' },
  { id: 'syndicate_hunter', title: 'Гроза Синдиката', desc: 'Раскрой всего 10 дел' },
  // Скрытые достижения (не видны в списке, пока игрок сам не найдёт пасхалку!)
  { id: 'secret_eclipse', title: 'Хранитель затмения', desc: 'Нашёл тайный переход между Днём и Ночью', secret: true },
  { id: 'secret_archive_shadow', title: 'Тень Архива', desc: 'Вскрыл потайной замок в Удостоверении сыщика', secret: true },
  { id: 'secret_ether_ghost', title: 'Призрак эфира', desc: 'Перехватил скрытую волну через пульт звука', secret: true },
  { id: 'secret_night_owl', title: 'Ночная сова', desc: 'Раскрыл дело глухой ночью (с 00:00 до 04:00)', secret: true },
  { id: 'secret_precision_60', title: 'Холодный расчёт', desc: 'Хардкор быстрее 60 сек без ошибок и подсказок', secret: true },
  { id: 'secret_safe_1928', title: 'Архивист 1928', desc: 'Нашёл тайный год «1928» на кодовом замке сейфа', secret: true },
];

export const THEMES_CATALOG = [
  {
    id: 'default',
    name: 'Классический кабинет',
    desc: 'Тёмный орех, состаренный пергамент и античная латунь',
    priceStars: 0,
    previewBg: 'assets/wood-desk.jpg',
    accent: '#C89B46',
    chromeBg: '#160F0B',
  },
  {
    id: 'midnight',
    name: 'Полуночный архив',
    desc: 'Тёмно-синяя кожа, лунный свет и серебристая отделка',
    priceStars: 50,
    previewBg: 'assets/midnight-slate.jpg',
    accent: '#8AB4E8',
    chromeBg: '#0B1220',
  },
  {
    id: 'emerald',
    name: 'Изумрудный клуб',
    desc: 'Сукно закрытого салона, слоновая кость и латунь',
    priceStars: 75,
    previewBg: 'assets/emerald-felt.jpg',
    accent: '#49B882',
    chromeBg: '#0A1A14',
  },
  {
    id: 'crimson',
    name: 'Багровый экспресс',
    desc: 'Бархат Восточного экспресса и винтажное золото',
    priceStars: 75,
    previewBg: 'assets/crimson-velvet.jpg',
    accent: '#E05A5A',
    chromeBg: '#1C0A0D',
  },
  {
    id: 'gold',
    name: 'Золотой нуар',
    desc: 'Роскошный орех с позолотой + полный Архив дел в подарок',
    priceStars: 100,
    previewBg: 'assets/gold-noir.jpg',
    accent: '#F5C968',
    chromeBg: '#140E07',
    unlocksArchive: true,
  },
];

export const FRAMES_CATALOG = [
  { id: 'brass', name: 'Латунная рамка', desc: 'Стандартный стиль детектива в таблице лидеров', priceStars: 0, badgeLabel: 'СЫЩИК' },
  { id: 'emerald_seal', name: 'Изумрудный штемпель', desc: 'Изумрудная окантовка и метка закрытого клуба в рейтинге', priceStars: 35, badgeLabel: 'КЛУБ' },
  { id: 'crimson_wax', name: 'Багровый сургуч', desc: 'Сургучный акцент и красная строчка в лидерборде', priceStars: 35, badgeLabel: 'ОРДЕР' },
  { id: 'gold_syndicate', name: 'Золотая печать', desc: 'Золотой блеск и корона Синдиката в таблице лидеров', priceStars: 40, badgeLabel: 'ЭЛИТА' },
  { id: 'silver_cipher', name: 'Серебро шифра', desc: 'Холодное платиновое сияние мастера криптографии', priceStars: 50, badgeLabel: 'ШИФР' },
  { id: 'agency_chief', name: 'Глава Агентства', desc: 'Эксклюзивная награда за 3 приглашённых напарников', priceStars: 0, unlockByReferrals: 3, badgeLabel: 'ШЕФ' },
];

export const THREADS_CATALOG = [
  { id: 'classic', name: 'Красная нить сыщика', desc: 'Классический витой алый шнур следственной доски', priceStars: 0, color: '#D4362F', highlight: '#FF9B8E' },
  { id: 'emerald_cord', name: 'Изумрудный шнур', desc: 'Плетёная нить закрытого салона с нефритовым отблеском', priceStars: 35, color: '#2FB972', highlight: '#A6F4CC' },
  { id: 'gold_silk', name: 'Золотой шёлк', desc: 'Роскошная витая нить из золотых волокон Синдиката', priceStars: 40, color: '#E5B248', highlight: '#FFF0B8' },
  { id: 'cyan_cipher', name: 'Фосфорный шифр', desc: 'Светящаяся цианотипическая нить криптоаналитика', priceStars: 45, color: '#52B4F5', highlight: '#D0EEFF' },
];

export const STAMPS_CATALOG = [
  { id: 'classic', name: 'Классические чернила', desc: 'Винтажный резиновый штамп на пергаментной карточке', priceStars: 0 },
  { id: 'royal_wax', name: 'Королевский сургуч', desc: 'Глубокий объёмный оттиск с контрастной каймой', priceStars: 40 },
  { id: 'gold_foil', name: 'Золотое тиснение', desc: 'Премиальный оттиск золотой фольгой на каждой улике', priceStars: 45 },
];

export function getRankInfo(xp = 0) {
  let current = DETECTIVE_RANKS[0];
  let next = DETECTIVE_RANKS[1] || null;
  for (let i = 0; i < DETECTIVE_RANKS.length; i++) {
    if (xp >= DETECTIVE_RANKS[i].minXp) {
      current = DETECTIVE_RANKS[i];
      next = DETECTIVE_RANKS[i + 1] || null;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { current, next, progressPct };
}

export function computeCaseRating({ timeSec, mistakes, adHintsUsed, streak, difficulty = 'standard', totalCells = 16 }) {
  const baseLoyalty = 100;
  const streakBonus = Math.min(Math.max(0, streak), 14) * 5;
  const sizeScale = totalCells >= 30 ? 1.4 : totalCells >= 20 ? 1.18 : 1.0;
  const speedMastery = Math.round(150 * Math.exp(-Math.max(5, timeSec) / (110 * sizeScale)));
  const flawlessBonus = mistakes === 0 ? 40 : 0;
  const pureLogicBonus = adHintsUsed === 0 ? 20 : 0;
  const raw = (baseLoyalty + streakBonus + speedMastery + flawlessBonus + pureLogicBonus) * sizeScale;
  const mult = difficulty === 'hard' ? 1.4 : 1.0;
  return Math.round(raw * mult);
}

function hashStringToSalt(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'detective');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h & 0x7FFFFFFF) || 1337;
}

export function createInitialProfile() {
  const user = tma.getUser();
  return {
    streak: 0,
    lastSolvedCase: 0,
    solvedCases: {},
    nightCaseNumber: 1,
    nightSolved: 0,
    xp: 0,
    rating: 0,
    totalSolved: 0,
    perfectCases: 0,
    hardSolved: 0,
    medals: [],
    archiveUnlocked: false,
    vipUnlocked: false,
    theme: 'default',
    ownedThemes: ['default'],
    profileFrame: 'brass',
    ownedFrames: ['brass'],
    threadStyle: 'classic',
    ownedThreads: ['classic'],
    stampStyle: 'classic',
    ownedStamps: ['classic'],
    seasonPass: false,
    donorBadge: false,
    // Бесконечная процедурная Кампания
    campaignSeason: 1,
    campaignSeasonCleared: [],
    campaignTotalCleared: 0,
    insightTokens: 1,
    streakShields: 0,
    forensicPasses: 1,
    cardMinigamesWon: 0,
    referralsCount: 0,
    referralNames: [],
    referralDetails: [], // [{ userId, name, casesSolved, adsWatched, qualified, starsEarned }]
    referredBy: null,
    starsBalance: 0, // Баланс заработанных Звёзд (может быть дробным, например 0.5 ★)
    adsWatchedTotal: 0,
    completedTasks: [], // ID выполненных заданий в профиле
    secretsFound: [], // ID найденных одноразовых пасхалок
    withdrawRequests: [],
    duelsWon: 0,
    safeCrackedCase: 0,
    safeAdUsedCase: 0,
    safeCracksTotal: 0,
    blitzClearedCase: 0,
    crosswordSolvedCase: 0,
    crosswordTotal: 0,
    notificationsEnabled: true,
    refNotificationsEnabled: true, // Отдельный тумблер полного мута уведомлений о рефералах
    muted: false,
    hapticsEnabled: true,
    particlesEnabled: true,
    lastVisitAt: Date.now(),
    pendingBonusLink: null, // { token, gameType, url, maxActivations, expiresAt }
    bonusLinksClaimed: [],
    playerSalt: hashStringToSalt(user.id),
  };
}

export class GameState {
  constructor() {
    this.todayCase = getTodayCaseNumber();
    this.profile = createInitialProfile();

    this.mode = 'daily'; // 'daily' | 'night' | 'campaign'
    this.difficulty = 'standard'; // 'standard' | 'hard'
    this.caseNumber = this.todayCase;
    this.variantSeed = 0;
    this.campaignLevel = null;
    this.timeLimitSec = 0;
    this.puzzle = null;
    this.revealed = new Set();
    this.selectedCell = null;
    this.inspectedCell = null;
    this.baseMaxLives = MAX_LIVES;
    this.maxLives = MAX_LIVES;
    this.lives = MAX_LIVES;
    this.retryCount = 0; // 0 = первая игра, 1 = 1-й повтор (бесплатный, −1 жизнь), 2+ = за рекламу (−2 жизни)
    this.mistakes = 0;
    this.adHintsUsed = 0;
    this.adRevivesUsed = 0;
    this.elapsedSec = 0;
    this.status = 'playing'; // 'playing' | 'arrest' | 'won' | 'lost'
    this.statusMessage = null;
    this.statusTone = 'neutral';
    this.highlightedClues = new Set();

    this.combo = 0;
    this.maxCombo = 0;
    this.insightProgress = 0;
    this.insightCharges = 0;
    this.insightLink = null;

    this.activeChallenge = null;
    this.lastVictoryReward = null;
    this.cardMinigamesTriggered = 0;
    this.returningAfterBreakDays = 0;
  }

  refreshTodayCase() {
    const latest = getTodayCaseNumber();
    const changed = latest !== this.todayCase;
    this.todayCase = latest;
    return changed;
  }

  getCurrentCampaignSeason() {
    return generateCampaignSeason(this.profile.campaignSeason || 1, this.profile.playerSalt || 1337);
  }

  async loadProfile() {
    let saved = await tma.loadData(PROFILE_KEY, null);
    if (!saved) {
      const legacy = await tma.loadData('profile_v2', null) || await tma.loadData('profile', null);
      if (legacy && typeof legacy === 'object') saved = legacy;
    }
    if (saved && typeof saved === 'object') {
      const base = createInitialProfile();
      const prevVisit = Number(saved.lastVisitAt || Date.now());
      const daysAway = Math.floor((Date.now() - prevVisit) / 86400000);
      this.returningAfterBreakDays = daysAway >= 2 ? daysAway : 0;

      this.profile = {
        ...base,
        ...saved,
        solvedCases: { ...(saved.solvedCases || {}) },
        medals: Array.isArray(saved.medals) ? saved.medals.slice() : [],
        ownedThemes: Array.isArray(saved.ownedThemes) ? Array.from(new Set(['default', ...saved.ownedThemes])) : ['default'],
        ownedFrames: Array.isArray(saved.ownedFrames) ? Array.from(new Set(['brass', ...saved.ownedFrames])) : ['brass'],
        ownedThreads: Array.isArray(saved.ownedThreads) ? Array.from(new Set(['classic', ...saved.ownedThreads])) : ['classic'],
        ownedStamps: Array.isArray(saved.ownedStamps) ? Array.from(new Set(['classic', ...saved.ownedStamps])) : ['classic'],
        campaignSeasonCleared: Array.isArray(saved.campaignSeasonCleared) ? saved.campaignSeasonCleared.slice() : [],
        referralNames: Array.isArray(saved.referralNames) ? saved.referralNames.slice() : [],
        referralDetails: Array.isArray(saved.referralDetails) ? saved.referralDetails.slice() : [],
        completedTasks: Array.isArray(saved.completedTasks) ? saved.completedTasks.slice() : [],
        secretsFound: Array.isArray(saved.secretsFound) ? saved.secretsFound.slice() : [],
        withdrawRequests: Array.isArray(saved.withdrawRequests) ? saved.withdrawRequests.slice() : [],
        bonusLinksClaimed: Array.isArray(saved.bonusLinksClaimed) ? saved.bonusLinksClaimed.slice() : [],
        starsBalance: Number(saved.starsBalance || 0),
        adsWatchedTotal: Number(saved.adsWatchedTotal || 0),
        lastVisitAt: Date.now(),
      };
      if (this.profile.vipUnlocked && !this.profile.ownedThemes.includes('gold')) {
        this.profile.ownedThemes.push('gold');
      }
      if (this.profile.referralsCount >= 3 && !this.profile.ownedFrames.includes('agency_chief')) {
        this.profile.ownedFrames.push('agency_chief');
      }
    }
    // Для Telegram-аккаунта ВСЕГДА привязываем playerSalt к user.id,
    // чтобы на ПК и на телефоне одного аккаунта были 100% одинаковые карточки!
    const user = tma.getUser();
    if (user.isTelegram && user.id) {
      this.profile.playerSalt = hashStringToSalt(user.id);
    }
    return this.profile;
  }

  async saveProfile() {
    this.profile.lastVisitAt = Date.now();
    await tma.saveData(PROFILE_KEY, this.profile);
  }

  _getSessionMap() {
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') return obj;
      }
    } catch {
      // noop
    }
    return {};
  }

  _sessionKey(caseNumber, mode, difficulty) {
    return `${mode}_${caseNumber}_${difficulty}`;
  }

  getCurrentSessionPayload() {
    if (!this.puzzle) return null;
    const key = this._sessionKey(this.caseNumber, this.mode, this.difficulty);
    const payload = {
      puzzleVersion: PUZZLE_ENGINE_VERSION,
      caseNumber: this.caseNumber,
      variantSeed: this.variantSeed || 0,
      mode: this.mode,
      difficulty: this.difficulty,
      revealed: Array.from(this.revealed),
      inspectedCell: this.inspectedCell,
      lives: this.lives,
      maxLives: this.maxLives,
      baseMaxLives: this.baseMaxLives,
      retryCount: this.retryCount || 0,
      mistakes: this.mistakes,
      adHintsUsed: this.adHintsUsed,
      adRevivesUsed: this.adRevivesUsed,
      elapsedSec: this.elapsedSec,
      status: this.status,
      combo: this.combo,
      maxCombo: this.maxCombo,
      insightProgress: this.insightProgress,
      insightCharges: this.insightCharges,
      doneForensics: this.puzzle.cards.filter((c) => c.minigameDone).map((c) => c.index),
      forensicResults: this.puzzle.cards
        .filter((c) => c.forensicResult)
        .map((c) => ({ idx: c.index, verdict: c.forensicResult, hint: c.forensicHint || '' })),
      savedAt: Date.now(),
    };
    return { key, payload };
  }

  saveSession() {
    const entry = this.getCurrentSessionPayload();
    if (!entry) return;
    const map = this._getSessionMap();
    map[entry.key] = entry.payload;
    const keys = Object.keys(map);
    if (keys.length > 12) {
      keys
        .sort((a, b) => (map[a].savedAt || 0) - (map[b].savedAt || 0))
        .slice(0, keys.length - 12)
        .forEach((k) => delete map[k]);
    }
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(map));
    } catch {
      // noop
    }
  }

  mergeRemoteSessions(remoteSessions) {
    if (!remoteSessions || typeof remoteSessions !== 'object') return;
    const localMap = this._getSessionMap();
    let changed = false;

    for (const [key, remote] of Object.entries(remoteSessions)) {
      if (!remote || remote.puzzleVersion !== PUZZLE_ENGINE_VERSION || !Array.isArray(remote.revealed)) continue;
      const local = localMap[key];
      const remoteScore = (remote.revealed.length || 0) * 10000 + (remote.elapsedSec || 0);
      const localScore = local ? (local.revealed?.length || 0) * 10000 + (local.elapsedSec || 0) : -1;
      // Берём сессию с большим прогрессом или более свежую
      if (!local || remoteScore > localScore || (remote.savedAt || 0) > (local.savedAt || 0) + 3000) {
        localMap[key] = remote;
        changed = true;
      }
    }

    if (changed) {
      try {
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(localMap));
      } catch {
        // noop
      }
    }
  }

  loadSavedSession(caseNumber, mode, difficulty) {
    const map = this._getSessionMap();
    const data = map[this._sessionKey(caseNumber, mode, difficulty)];
    if (
      data &&
      data.puzzleVersion === PUZZLE_ENGINE_VERSION &&
      typeof data.variantSeed === 'number' &&
      Array.isArray(data.revealed) &&
      data.revealed.length >= 1 &&
      data.status !== 'won'
    ) {
      return data;
    }
    return null;
  }

  clearSession(caseNumber = this.caseNumber, mode = this.mode, difficulty = this.difficulty) {
    const map = this._getSessionMap();
    delete map[this._sessionKey(caseNumber, mode, difficulty)];
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(map));
    } catch {
      // noop
    }
  }

  /**
   * Детерминированный seed для конкретного игрока и дела (НЕ зависит от difficulty и Math.random!):
   * благодаря этому переключение «Секретного протокола» сохраняет те же карточки дела
   * и НЕ перетасовывает стол заново каждый раз!
   */
  _computeDeterministicVariantSeed(caseNumber, mode) {
    const isDuel = Boolean(this.activeChallenge && this.activeChallenge.caseNumber === caseNumber);
    if (isDuel) return 0;
    const salt = this.profile.playerSalt || 1337;
    const mCode = mode === 'night' ? 17 : mode === 'campaign' ? 31 : 7;
    return (Math.imul(salt, 2654435761) ^ Math.imul(caseNumber, 1597334677) ^ mCode) >>> 0;
  }

  startCase(caseNumber, mode = 'daily', difficulty = this.difficulty, { resumeIfSaved = true, campaignLevel = null, forceNewSeed = false, retryCount = null } = {}) {
    this.mode = mode;
    if (mode === 'campaign') {
      const season = this.getCurrentCampaignSeason();
      this.campaignLevel = campaignLevel || season.levels.find((l) => l.id === caseNumber) || season.levels[0];
    } else {
      this.campaignLevel = null;
    }

    const resolvedDiff = this.campaignLevel ? this.campaignLevel.difficulty : difficulty;
    this.difficulty = resolvedDiff;
    this.caseNumber = this.campaignLevel ? this.campaignLevel.id : caseNumber;

    const saved = resumeIfSaved ? this.loadSavedSession(this.caseNumber, mode, resolvedDiff) : null;
    this.retryCount = retryCount !== null ? retryCount : (saved?.retryCount || 0);

    if (saved && typeof saved.variantSeed === 'number' && retryCount === null) {
      this.variantSeed = saved.variantSeed;
    } else if (this.retryCount > 0) {
      // При каждом повторе после проигрыша генерируем СОВЕРШЕННО ДРУГОЙ расклад, чтобы нельзя было запомнить!
      const baseDet = this._computeDeterministicVariantSeed(this.caseNumber, mode);
      this.variantSeed = (baseDet ^ Math.imul(this.retryCount, 0x9E3779B9) ^ (Date.now() & 0xFFFF)) >>> 0;
    } else if (forceNewSeed && mode === 'night') {
      this.variantSeed = ((this.profile.playerSalt || 1337) ^ (Date.now() & 0xFFFFFF)) >>> 0;
    } else {
      this.variantSeed = this._computeDeterministicVariantSeed(this.caseNumber, mode);
    }

    const genOpts = {
      variantSeed: this.variantSeed,
      hiddenDifficultyBoost: this.retryCount, // Скрыто повышаем сложность при повторных попытках!
    };
    if (this.campaignLevel) {
      genOpts.gridSize = this.campaignLevel.gridSize;
      genOpts.customScenario = {
        title: this.campaignLevel.title,
        brief: this.campaignLevel.subtitle,
        crime: `операции «${this.campaignLevel.title}»`,
      };
    }

    this.puzzle = generatePuzzle(this.caseNumber, mode, resolvedDiff, genOpts);
    this.baseMaxLives = this.campaignLevel ? this.campaignLevel.maxLives : resolvedDiff === 'hard' ? HARD_MAX_LIVES : MAX_LIVES;
    // Каждый повтор после проигрыша навсегда убирает 1 жизнь в этом деле: 3 -> 2 -> 1!
    this.maxLives = Math.max(1, this.baseMaxLives - this.retryCount);
    this.timeLimitSec = this.campaignLevel ? this.campaignLevel.timeLimitSec || 0 : 0;

    const validSaved =
      saved &&
      Array.isArray(saved.revealed) &&
      this.puzzle.startCells.every((sc) => saved.revealed.includes(sc));

    if (validSaved) {
      this.revealed = new Set(saved.revealed);
      this.inspectedCell = saved.inspectedCell ?? this.puzzle.startCell;
      this.lives = Math.min(this.maxLives, Math.max(0, saved.lives));
      this.mistakes = saved.mistakes || 0;
      this.adHintsUsed = Math.min(MAX_AD_HINTS, saved.adHintsUsed || 0);
      this.adRevivesUsed = Math.min(MAX_AD_REVIVES, saved.adRevivesUsed || 0);
      this.elapsedSec = saved.elapsedSec || 0;
      this.status = saved.status || 'playing';
      this.combo = saved.combo || 0;
      this.maxCombo = saved.maxCombo || 0;
      this.insightProgress = saved.insightProgress || 0;
      this.insightCharges = saved.insightCharges || 0;
      if (Array.isArray(saved.doneForensics)) {
        for (const fIdx of saved.doneForensics) {
          if (this.puzzle.cards[fIdx]) this.puzzle.cards[fIdx].minigameDone = true;
        }
      }
      if (Array.isArray(saved.forensicResults)) {
        for (const fr of saved.forensicResults) {
          const c = this.puzzle.cards[fr.idx];
          if (c) {
            c.forensicResult = fr.verdict;
            c.forensicHint = fr.hint;
          }
        }
      }
    } else {
      this.revealed = new Set(this.puzzle.startCells);
      this.inspectedCell = this.puzzle.startCell;
      this.lives = this.maxLives;
      this.mistakes = 0;
      this.adHintsUsed = 0;
      this.adRevivesUsed = 0;
      this.elapsedSec = 0;
      this.status = 'playing';
      this.combo = 0;
      this.maxCombo = 0;
      this.insightProgress = 0;
      this.insightCharges = 0;
    }

    this.selectedCell = null;
    this.statusMessage = null;
    this.statusTone = 'neutral';
    this.highlightedClues = new Set();
    this.insightLink = null;
    this.lastVictoryReward = null;
    this.cardMinigamesTriggered = 0;
    this.saveSession();
  }

  getTotalTargetCells() {
    if (!this.puzzle) return 16;
    return this.puzzle.totalCells || this.puzzle.cards.length;
  }

  getRemainingAdHints() {
    return Math.max(0, MAX_AD_HINTS - this.adHintsUsed);
  }

  getRemainingAdRevives() {
    return Math.max(0, MAX_AD_REVIVES - this.adRevivesUsed);
  }

  registerCorrectDeduction() {
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    let gainedCharge = false;
    if (this.insightCharges < MAX_INSIGHT_CHARGES) {
      this.insightProgress += 1;
      if (this.insightProgress >= INSIGHT_STEP) {
        this.insightProgress = 0;
        this.insightCharges += 1;
        gainedCharge = true;
      }
    }
    return { gainedCharge, combo: this.combo };
  }

  resetCombo() {
    this.combo = 0;
    this.insightProgress = 0;
  }

  getUnlockedMastermindTraits() {
    if (!this.puzzle) return [];
    const traits = this.puzzle.mastermindTraits || [];
    if (this.status === 'arrest' || this.status === 'won') return traits;
    const rev = this.revealed.size;
    const total = this.getTotalTargetCells();
    let count = 0;
    if (rev >= Math.round(total * 0.25)) count = 1;
    if (rev >= Math.round(total * 0.55)) count = 2;
    if (rev >= Math.round(total * 0.80)) count = traits.length;
    return traits.slice(0, Math.min(count, traits.length));
  }

  recordVictory() {
    this.status = 'won';
    this.clearSession();
    const prevRank = getRankInfo(this.profile.xp).current;
    const totalCells = this.getTotalTargetCells();

    const baseXp = (this.difficulty === 'hard' ? 140 : 100) + (totalCells >= 30 ? 50 : totalCells >= 20 ? 25 : 0);
    const flawlessBonus = this.mistakes === 0 ? 50 : 0;
    const speedBonus = this.elapsedSec <= 120 ? 30 : 0;
    const comboBonus = Math.min(50, this.maxCombo * 5);
    let earnedXp = baseXp + flawlessBonus + speedBonus + comboBonus;
    let earnedRating = 0;
    let shieldUsed = false;
    let streakMilestoneReward = null;
    let duelWonNow = false;
    let seasonCompletedNow = null;

    let isFirstTimeDaily = false;
    if (this.mode === 'daily') {
      const prevSolved = this.profile.solvedCases[this.caseNumber];
      const caseRating = computeCaseRating({
        timeSec: this.elapsedSec,
        mistakes: this.mistakes,
        adHintsUsed: this.adHintsUsed,
        streak: this.profile.streak + 1,
        difficulty: this.difficulty,
        totalCells,
      });

      if (!prevSolved) {
        isFirstTimeDaily = true;
        if (this.caseNumber === this.todayCase) {
          const gap = this.todayCase - this.profile.lastSolvedCase;
          if (this.profile.lastSolvedCase === 0) {
            this.profile.streak = 1;
          } else if (gap === 1) {
            this.profile.streak += 1;
          } else if (gap === 2 && this.profile.streakShields > 0) {
            this.profile.streakShields -= 1;
            this.profile.streak += 1;
            shieldUsed = true;
          } else if (gap > 1) {
            this.profile.streak = 1;
          }
          this.profile.lastSolvedCase = this.todayCase;

          if (this.profile.streak > 0 && this.profile.streak % 7 === 0) {
            this.profile.streakShields += 1;
            this.profile.insightTokens += 2;
            this.profile.starsBalance = Number(((this.profile.starsBalance || 0) + 3.0).toFixed(2));
            streakMilestoneReward = 'Серия 7 дней: +3.0 ★, +1 Щит и +2 Интуиции!';
          } else if (this.profile.streak === 3) {
            this.profile.insightTokens += 1;
            this.profile.starsBalance = Number(((this.profile.starsBalance || 0) + 1.0).toFixed(2));
            streakMilestoneReward = 'Серия 3 дня: +1.0 ★ и +1 Жетон Интуиции!';
          }
        }

        earnedRating = caseRating;
        this.profile.rating += earnedRating;
        this.profile.solvedCases[this.caseNumber] = {
          timeSec: this.elapsedSec,
          mistakes: this.mistakes,
          mastermind: this.puzzle.cards[this.puzzle.mastermindIndex].name,
          rating: caseRating,
          difficulty: this.difficulty,
          gridSize: this.puzzle.gridSize,
        };
      } else {
        earnedXp = Math.round(earnedXp * 0.25);
        const prevRating = prevSolved.rating || 100;
        if (caseRating > prevRating) {
          earnedRating = caseRating - prevRating;
          this.profile.rating += earnedRating;
        }
        if (this.elapsedSec < prevSolved.timeSec || caseRating > prevRating) {
          this.profile.solvedCases[this.caseNumber] = {
            timeSec: Math.min(this.elapsedSec, prevSolved.timeSec),
            mistakes: Math.min(this.mistakes, prevSolved.mistakes),
            mastermind: this.puzzle.cards[this.puzzle.mastermindIndex].name,
            rating: Math.max(caseRating, prevRating),
            difficulty: this.difficulty === 'hard' ? 'hard' : prevSolved.difficulty,
            gridSize: this.puzzle.gridSize,
          };
        }
      }
    } else if (this.mode === 'campaign' && this.campaignLevel) {
      const lvl = this.campaignLevel;
      const season = this.getCurrentCampaignSeason();
      const firstClear = !this.profile.campaignSeasonCleared.includes(lvl.id);
      if (firstClear) {
        this.profile.campaignSeasonCleared.push(lvl.id);
        this.profile.campaignTotalCleared = (this.profile.campaignTotalCleared || 0) + 1;
        earnedXp = lvl.rewardXp || earnedXp;
        if (lvl.rewardTokens) this.profile.insightTokens += lvl.rewardTokens;
        if (lvl.rewardShields) this.profile.streakShields += lvl.rewardShields;
        earnedRating = Math.round(computeCaseRating({
          timeSec: this.elapsedSec,
          mistakes: this.mistakes,
          adHintsUsed: this.adHintsUsed,
          streak: 0,
          difficulty: this.difficulty,
          totalCells,
        }) * 0.5);
        this.profile.rating += earnedRating;

        // Проверяем завершение всей текущей главы кампании -> переход на следующий бесконечный сезон!
        const allCleared = season.levels.every((l) => this.profile.campaignSeasonCleared.includes(l.id));
        if (allCleared) {
          earnedXp += season.seasonBonusXp;
          this.profile.insightTokens += season.seasonBonusTokens;
          this.profile.streakShields += season.seasonBonusShields;
          seasonCompletedNow = {
            completedSeason: season.season,
            nextSeason: season.season + 1,
            bonusXp: season.seasonBonusXp,
            bonusTokens: season.seasonBonusTokens,
          };
          this.profile.campaignSeason = season.season + 1;
          this.profile.campaignSeasonCleared = [];
        }
      } else {
        earnedXp = Math.round(earnedXp * 0.25);
      }
    } else {
      this.profile.nightSolved += 1;
      this.profile.nightCaseNumber += 1;
      earnedXp = Math.round(earnedXp * 1.25);
      earnedRating = Math.round(computeCaseRating({
        timeSec: this.elapsedSec,
        mistakes: this.mistakes,
        adHintsUsed: this.adHintsUsed,
        streak: 0,
        difficulty: this.difficulty,
        totalCells,
      }) * 0.30);
      this.profile.rating += earnedRating;
    }

    if (
      this.activeChallenge &&
      this.activeChallenge.caseNumber === this.caseNumber &&
      this.elapsedSec < this.activeChallenge.targetTimeSec
    ) {
      duelWonNow = true;
      this.profile.duelsWon += 1;
      this.profile.insightTokens += 1;
      earnedXp += 75;
      this.activeChallenge = null;
    }

    if (this.mode === 'night' || isFirstTimeDaily || this.mode === 'campaign') {
      this.profile.totalSolved += 1;
      if (this.mistakes === 0) this.profile.perfectCases += 1;
      if (this.difficulty === 'hard') this.profile.hardSolved += 1;
      // Щедрое, но сбалансированное начисление Звёзд (70-75% рекламной выручки игрокам!)
      const earnedStars = this.mode === 'daily' && isFirstTimeDaily
        ? (this.difficulty === 'hard' ? 0.8 : 0.5)
        : 0.3;
      this.profile.starsBalance = Number(((this.profile.starsBalance || 0) + earnedStars).toFixed(2));
    }

    this.profile.xp += earnedXp;

    const newMedals = [];
    const grantMedal = (id) => {
      if (!this.profile.medals.includes(id)) {
        this.profile.medals.push(id);
        newMedals.push(id);
      }
    };

    grantMedal('first_arrest');
    if (this.mistakes === 0) grantMedal('flawless');
    if (this.maxCombo >= 6) grantMedal('combo_6');
    if (this.elapsedSec <= 90) grantMedal('speedrun');
    if (this.difficulty === 'hard') grantMedal('hardcore_win');
    if (this.profile.totalSolved >= 10) grantMedal('syndicate_hunter');

    const nextRank = getRankInfo(this.profile.xp).current;
    const promoted = nextRank.id !== prevRank.id ? nextRank : null;

    this.lastVictoryReward = {
      earnedXp,
      earnedRating,
      flawlessBonus,
      speedBonus,
      comboBonus,
      promoted,
      newMedals,
      shieldUsed,
      streakMilestoneReward,
      duelWonNow,
      seasonCompletedNow,
      isFirstTimeDaily,
    };

    this.saveProfile();
  }

  formatTime(sec = this.elapsedSec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  buildShareText() {
    const rows = [];
    const { cols, rows: rCount } = this.puzzle;
    for (let r = 0; r < rCount; r++) {
      let line = '';
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const card = this.puzzle.cards[idx];
        if (card.isMastermind) line += '◆ ';
        else line += card.isEvidence ? '■ ' : '□ ';
      }
      rows.push(line.trim());
    }
    const mmName = this.puzzle.cards[this.puzzle.mastermindIndex].name;
    const rank = getRankInfo(this.profile.xp).current.title;
    const prefix =
      this.mode === 'night'
        ? `НОЧНОЕ ДЕЖУРСТВО #${this.caseNumber}`
        : this.mode === 'campaign'
          ? `СПЕЦОПЕРАЦИЯ`
          : `ДЕЛО #${this.caseNumber}`;
    const diffTag = this.difficulty === 'hard' ? ' [СЕКРЕТНЫЙ ПРОТОКОЛ]' : '';

    return [
      `УЛИКА ДНЯ — ${prefix}${diffTag} (${cols}×${rCount})`,
      `«${this.puzzle.scenario.title}»`,
      `Арестован: ${mmName} | Звание: ${rank}`,
      `Время: ${this.formatTime()} | Серия: ×${this.maxCombo}`,
      '',
      ...rows,
      '',
      'Сможешь побить моё время чистой логикой?',
    ].join('\n');
  }

  buildChallengeLink() {
    const user = tma.getUser();
    const safeName = encodeURIComponent((user.firstName || 'Детектив').slice(0, 14));
    const param = `chal_${this.caseNumber}_${Math.max(1, this.elapsedSec)}_${user.id}_${safeName}`;
    return tma.buildStartAppUrl(param);
  }

  buildReferralLink() {
    const user = tma.getUser();
    return tma.buildStartAppUrl(`ref_${user.id}`);
  }
}
