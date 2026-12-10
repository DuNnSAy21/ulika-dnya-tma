// js/state.js
// Состояние игры, сюжетные режимы, Хардкор («Секретный протокол»), лимит рекламы (макс 2),
// сбалансированный рейтинг, кастомизация (темы и рамки), рефералы, дуэли и сохранение сессии.

import { tma } from './tma.js';
import { generatePuzzle, getTodayCaseNumber, CAMPAIGN_LEVELS } from './puzzleEngine.js';

const PROFILE_KEY = 'profile_v2';
const SESSION_KEY = 'active_session_v3';
const PUZZLE_ENGINE_VERSION = 3;

export const MAX_LIVES = 3;
export const HARD_MAX_LIVES = 2;
export const MAX_AD_HINTS = 2; // Строгий лимит: рекламу для подсказки можно использовать только 2 раза за дело
export const MAX_AD_REVIVES = 1;
export const INSIGHT_STEP = 4; // 4 верных вывода подряд = 1 бесплатная Вспышка Интуиции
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
  { id: 'duel_victor', title: 'Победитель дуэли', desc: 'Побей время друга по вызову' },
  { id: 'syndicate_hunter', title: 'Гроза Синдиката', desc: 'Раскрой всего 10 дел' },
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
  {
    id: 'brass',
    name: 'Латунная рамка',
    desc: 'Стандартный стиль детектива в таблице лидеров',
    priceStars: 0,
    badgeLabel: 'СЫЩИК',
  },
  {
    id: 'emerald_seal',
    name: 'Изумрудный штемпель',
    desc: 'Изумрудная окантовка и метка закрытого клуба в рейтинге',
    priceStars: 35,
    badgeLabel: 'КЛУБ',
  },
  {
    id: 'crimson_wax',
    name: 'Багровый сургуч',
    desc: 'Сургучный акцент и красная строчка в лидерборде',
    priceStars: 35,
    badgeLabel: 'ОРДЕР',
  },
  {
    id: 'gold_syndicate',
    name: 'Золотая печать',
    desc: 'Золотой блеск и корона Синдиката в таблице лидеров',
    priceStars: 40,
    badgeLabel: 'ЭЛИТА',
  },
  {
    id: 'silver_cipher',
    name: 'Серебро шифра',
    desc: 'Холодное платиновое сияние мастера криптографии',
    priceStars: 50,
    badgeLabel: 'ШИФР',
  },
  {
    id: 'agency_chief',
    name: 'Глава Агентства',
    desc: 'Эксклюзивная награда за 3 приглашённых напарников',
    priceStars: 0,
    unlockByReferrals: 3,
    badgeLabel: 'ШЕФ',
  },
];

export const THREADS_CATALOG = [
  {
    id: 'classic',
    name: 'Красная нить сыщика',
    desc: 'Классический витой алый шнур следственной доски',
    priceStars: 0,
    color: '#D4362F',
    highlight: '#FF9B8E',
  },
  {
    id: 'emerald_cord',
    name: 'Изумрудный шнур',
    desc: 'Плетёная нить закрытого салона с нефритовым отблеском',
    priceStars: 35,
    color: '#2FB972',
    highlight: '#A6F4CC',
  },
  {
    id: 'gold_silk',
    name: 'Золотой шёлк',
    desc: 'Роскошная витая нить из золотых волокон Синдиката',
    priceStars: 40,
    color: '#E5B248',
    highlight: '#FFF0B8',
  },
  {
    id: 'cyan_cipher',
    name: 'Фосфорный шифр',
    desc: 'Светящаяся цианотипическая нить криптоаналитика',
    priceStars: 45,
    color: '#52B4F5',
    highlight: '#D0EEFF',
  },
];

export const STAMPS_CATALOG = [
  {
    id: 'classic',
    name: 'Классические чернила',
    desc: 'Винтажный резиновый штамп на пергаментной карточке',
    priceStars: 0,
  },
  {
    id: 'royal_wax',
    name: 'Королевский сургуч',
    desc: 'Глубокий объёмный оттиск с контрастной каймой',
    priceStars: 40,
  },
  {
    id: 'gold_foil',
    name: 'Золотое тиснение',
    desc: 'Премиальный оттиск золотой фольгой на каждой улике',
    priceStars: 45,
  },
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

/**
 * Сбалансированная формула рейтинга:
 * - Ветераны с 1-го дня стабильно получают +100 базовых очков за каждое уникальное дело + бонус серии.
 * - Быстрый и точный детектив получает до +210 доп. очков за скорость/безошибочность/хардкор,
 *   поэтому может обогнать игроков с 1-го дня за счёт мастерства и скорости!
 */
export function computeCaseRating({ timeSec, mistakes, adHintsUsed, streak, difficulty = 'standard' }) {
  const baseLoyalty = 100;
  const streakBonus = Math.min(Math.max(0, streak), 14) * 5;
  const speedMastery = Math.round(150 * Math.exp(-Math.max(5, timeSec) / 110));
  const flawlessBonus = mistakes === 0 ? 40 : 0;
  const pureLogicBonus = adHintsUsed === 0 ? 20 : 0;
  const raw = baseLoyalty + streakBonus + speedMastery + flawlessBonus + pureLogicBonus;
  const mult = difficulty === 'hard' ? 1.4 : 1.0;
  return Math.round(raw * mult);
}

export function createInitialProfile() {
  return {
    streak: 0,
    lastSolvedCase: 0,
    solvedCases: {}, // { [caseNumber]: { timeSec, mistakes, mastermind, rating, difficulty } }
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
    campaignCleared: [],
    insightTokens: 1, // 1 стартовый жетон интуиции
    streakShields: 0,
    forensicPasses: 1, // 1 стартовая отмычка для карточной экспертизы
    cardMinigamesWon: 0,
    referralsCount: 0,
    referredBy: null,
    referralRewardClaimed: false,
    duelsWon: 0,
    safeCrackedCase: 0,
    safeAdUsedCase: 0,
    safeCracksTotal: 0,
    blitzClearedCase: 0,
    forensicTrialCase: 0,
    notificationsEnabled: true,
    muted: false,
    hapticsEnabled: true,
    particlesEnabled: true,
    playerSalt: Math.floor(Math.random() * 0x7FFFFFFF),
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
    this.expansionActive = false;
    this.timeLimitSec = 0;
    this.puzzle = null;
    this.revealed = new Set();
    this.selectedCell = null;
    this.inspectedCell = null;
    this.maxLives = MAX_LIVES;
    this.lives = MAX_LIVES;
    this.mistakes = 0;
    this.adHintsUsed = 0;
    this.adRevivesUsed = 0;
    this.elapsedSec = 0;
    this.status = 'playing'; // 'playing' | 'arrest' | 'won' | 'lost'
    this.statusMessage = null;
    this.statusTone = 'neutral';
    this.highlightedClues = new Set();

    // Комбо «Озарение» и Вспышка Интуиции
    this.combo = 0;
    this.maxCombo = 0;
    this.insightProgress = 0;
    this.insightCharges = 0;
    this.insightLink = null;

    // Активный вызов от друга (Дуэль)
    this.activeChallenge = null; // { caseNumber, targetTimeSec, challengerId, challengerName }

    // Результат последнего раскрытого дела
    this.lastVictoryReward = null;
  }

  refreshTodayCase() {
    const latest = getTodayCaseNumber();
    const changed = latest !== this.todayCase;
    this.todayCase = latest;
    return changed;
  }

  async loadProfile() {
    let saved = await tma.loadData(PROFILE_KEY, null);
    // Миграция с v1 профиля, если есть
    if (!saved) {
      const legacy = await tma.loadData('profile', null);
      if (legacy && typeof legacy === 'object') {
        saved = legacy;
      }
    }
    if (saved && typeof saved === 'object') {
      const base = createInitialProfile();
      this.profile = {
        ...base,
        ...saved,
        solvedCases: { ...(saved.solvedCases || {}) },
        medals: Array.isArray(saved.medals) ? saved.medals.slice() : [],
        ownedThemes: Array.isArray(saved.ownedThemes) ? Array.from(new Set(['default', ...saved.ownedThemes])) : ['default'],
        ownedFrames: Array.isArray(saved.ownedFrames) ? Array.from(new Set(['brass', ...saved.ownedFrames])) : ['brass'],
        ownedThreads: Array.isArray(saved.ownedThreads) ? Array.from(new Set(['classic', ...saved.ownedThreads])) : ['classic'],
        ownedStamps: Array.isArray(saved.ownedStamps) ? Array.from(new Set(['classic', ...saved.ownedStamps])) : ['classic'],
        campaignCleared: Array.isArray(saved.campaignCleared) ? saved.campaignCleared.slice() : [],
      };
      if (this.profile.vipUnlocked && !this.profile.ownedThemes.includes('gold')) {
        this.profile.ownedThemes.push('gold');
      }
      if (this.profile.referralsCount >= 3 && !this.profile.ownedFrames.includes('agency_chief')) {
        this.profile.ownedFrames.push('agency_chief');
      }
    }
    return this.profile;
  }

  async saveProfile() {
    await tma.saveData(PROFILE_KEY, this.profile);
  }

  /**
   * Сохраняет текущую активную сессию дела, чтобы:
   * 1) не терялся прогресс при сворачивании Telegram Mini App;
   * 2) нельзя было обойти лимит 2 рекламных подсказок перезагрузкой страницы.
   */
  saveSession() {
    if (!this.puzzle) return;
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
      mistakes: this.mistakes,
      adHintsUsed: this.adHintsUsed,
      adRevivesUsed: this.adRevivesUsed,
      elapsedSec: this.elapsedSec,
      status: this.status,
      combo: this.combo,
      maxCombo: this.maxCombo,
      insightProgress: this.insightProgress,
      insightCharges: this.insightCharges,
      expansionActive: this.expansionActive,
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch {
      // noop
    }
  }

  loadSavedSession(caseNumber, mode, difficulty) {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (
        data &&
        data.puzzleVersion === PUZZLE_ENGINE_VERSION &&
        typeof data.variantSeed === 'number' &&
        data.caseNumber === caseNumber &&
        data.mode === mode &&
        data.difficulty === difficulty &&
        Array.isArray(data.revealed) &&
        data.revealed.length >= 1 &&
        data.status !== 'won'
      ) {
        return data;
      }
    } catch {
      // noop
    }
    return null;
  }

  clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // noop
    }
  }

  startCase(caseNumber, mode = 'daily', difficulty = this.difficulty, { resumeIfSaved = true, campaignLevel = null } = {}) {
    this.mode = mode;
    this.campaignLevel = campaignLevel || (mode === 'campaign' ? CAMPAIGN_LEVELS.find((l) => l.id === caseNumber) : null);
    const resolvedDiff = this.campaignLevel ? this.campaignLevel.difficulty : difficulty;
    this.difficulty = resolvedDiff;
    this.caseNumber = caseNumber;

    const saved = resumeIfSaved ? this.loadSavedSession(caseNumber, mode, resolvedDiff) : null;
    const isDuel = Boolean(this.activeChallenge && this.activeChallenge.caseNumber === caseNumber);

    // Если это продолжение сохранённой сессии — берём её seed.
    // Если это дуэль с другом — фиксированный seed 0, чтобы у обоих была одинаковая доска.
    // При рестарте после проигрыша или новой игре — генерируем уникальный seed,
    // чтобы игрок НЕ играл по уже известным карточкам и у разных игроков были разные расклады!
    if (saved && typeof saved.variantSeed === 'number') {
      this.variantSeed = saved.variantSeed;
    } else if (isDuel) {
      this.variantSeed = 0;
    } else {
      const salt = this.profile.playerSalt || Math.floor(Math.random() * 0x7FFFFFFF);
      this.variantSeed = (salt ^ Math.floor(Math.random() * 0x7FFFFFFF) ^ (Date.now() & 0xFFFFF)) >>> 0;
    }

    const genOpts = { variantSeed: this.variantSeed };
    if (this.campaignLevel) {
      genOpts.expand = this.campaignLevel.expand;
      genOpts.customScenario = {
        title: this.campaignLevel.title,
        brief: this.campaignLevel.subtitle,
        crime: `операции «${this.campaignLevel.title}»`,
      };
    }

    this.puzzle = generatePuzzle(caseNumber, mode, resolvedDiff, genOpts);
    this.maxLives = this.campaignLevel ? this.campaignLevel.maxLives : resolvedDiff === 'hard' ? HARD_MAX_LIVES : MAX_LIVES;
    this.timeLimitSec = this.campaignLevel ? this.campaignLevel.timeLimitSec || 0 : 0;

    const validSaved =
      saved &&
      Array.isArray(saved.revealed) &&
      saved.revealed.includes(this.puzzle.startCell);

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
      this.expansionActive = Boolean(saved.expansionActive && this.puzzle.hasExpansion);
    } else {
      this.revealed = new Set([this.puzzle.startCell]);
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
      this.expansionActive = false;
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
    return this.expansionActive ? this.puzzle.cards.length : 16;
  }

  getRemainingAdHints() {
    return Math.max(0, MAX_AD_HINTS - this.adHintsUsed);
  }

  getRemainingAdRevives() {
    return Math.max(0, MAX_AD_REVIVES - this.adRevivesUsed);
  }

  registerCorrectDeduction() {
    this.combo += 1;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }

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
    if (this.status === 'arrest' || this.status === 'won') {
      return traits;
    }
    const rev = this.revealed.size;
    let count = 0;
    if (rev >= 4) count = 1;
    if (rev >= 9) count = 2;
    if (rev >= 13) count = traits.length;
    return traits.slice(0, Math.min(count, traits.length));
  }

  recordVictory() {
    this.status = 'won';
    this.clearSession();
    const prevRank = getRankInfo(this.profile.xp).current;

    const baseXp = this.difficulty === 'hard' ? 140 : 100;
    const flawlessBonus = this.mistakes === 0 ? 50 : 0;
    const speedBonus = this.elapsedSec <= 120 ? 30 : 0;
    const comboBonus = Math.min(50, this.maxCombo * 5);
    let earnedXp = baseXp + flawlessBonus + speedBonus + comboBonus;
    let earnedRating = 0;
    let shieldUsed = false;
    let streakMilestoneReward = null;
    let duelWonNow = false;

    let isFirstTimeDaily = false;
    if (this.mode === 'daily') {
      const prevSolved = this.profile.solvedCases[this.caseNumber];
      const caseRating = computeCaseRating({
        timeSec: this.elapsedSec,
        mistakes: this.mistakes,
        adHintsUsed: this.adHintsUsed,
        streak: this.profile.streak + 1,
        difficulty: this.difficulty,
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
            // Автоматическое срабатывание Щита серии при пропуске 1 дня!
            this.profile.streakShields -= 1;
            this.profile.streak += 1;
            shieldUsed = true;
          } else if (gap > 1) {
            // Исправленный баг: при пропуске дней серия сбрасывается до 1
            this.profile.streak = 1;
          }
          this.profile.lastSolvedCase = this.todayCase;

          // Награды за 3-й и 7-й день серии (удержание!)
          if (this.profile.streak > 0 && this.profile.streak % 7 === 0) {
            this.profile.streakShields += 1;
            this.profile.insightTokens += 2;
            streakMilestoneReward = 'Серия 7 дней: +1 Щит серии и +2 Жетона Интуиции!';
          } else if (this.profile.streak === 3) {
            this.profile.insightTokens += 1;
            streakMilestoneReward = 'Серия 3 дня: +1 Жетон Интуиции!';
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
        };
      } else {
        // Повторное прохождение: если побили свой рейтинг/время — доначисляем разницу!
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
          };
        }
      }
    } else if (this.mode === 'campaign' && this.campaignLevel) {
      const lvl = this.campaignLevel;
      const firstClear = !this.profile.campaignCleared.includes(lvl.id);
      if (firstClear) {
        this.profile.campaignCleared.push(lvl.id);
        earnedXp = lvl.rewardXp || earnedXp;
        if (lvl.rewardTokens) this.profile.insightTokens = (this.profile.insightTokens || 0) + lvl.rewardTokens;
        if (lvl.rewardShields) this.profile.streakShields = (this.profile.streakShields || 0) + lvl.rewardShields;
        earnedRating = Math.round(computeCaseRating({
          timeSec: this.elapsedSec,
          mistakes: this.mistakes,
          adHintsUsed: this.adHintsUsed,
          streak: 0,
          difficulty: this.difficulty,
        }) * 0.5);
        this.profile.rating += earnedRating;
      } else {
        earnedXp = Math.round(earnedXp * 0.25);
      }
    } else {
      this.profile.nightSolved += 1;
      this.profile.nightCaseNumber += 1;
      // Ночная смена: особый ночной бонус ×1.25 к опыту и +30% к базе рейтинга!
      earnedXp = Math.round(earnedXp * 1.25);
      earnedRating = Math.round(computeCaseRating({
        timeSec: this.elapsedSec,
        mistakes: this.mistakes,
        adHintsUsed: this.adHintsUsed,
        streak: 0,
        difficulty: this.difficulty,
      }) * 0.30);
      this.profile.rating += earnedRating;
    }

    // Проверка победы в Дуэли (Вызов другу)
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

    if (this.mode === 'night' || isFirstTimeDaily) {
      this.profile.totalSolved += 1;
      if (this.mistakes === 0) this.profile.perfectCases += 1;
      if (this.difficulty === 'hard') this.profile.hardSolved += 1;
    }

    this.profile.xp += earnedXp;

    // Проверка новых медалей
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
    if (duelWonNow) grantMedal('duel_victor');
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
    for (let r = 0; r < 4; r++) {
      let line = '';
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const card = this.puzzle.cards[idx];
        if (card.isMastermind) line += '◆ ';
        else line += card.isEvidence ? '■ ' : '□ ';
      }
      rows.push(line.trim());
    }
    const mmName = this.puzzle.cards[this.puzzle.mastermindIndex].name;
    const rank = getRankInfo(this.profile.xp).current.title;
    const prefix = this.mode === 'night' ? `НОЧНОЕ ДЕЖУРСТВО #${this.caseNumber}` : `ДЕЛО #${this.caseNumber}`;
    const diffTag = this.difficulty === 'hard' ? ' [ХАРДКОР]' : '';

    return [
      `УЛИКА ДНЯ — ${prefix}${diffTag}`,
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
