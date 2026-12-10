// js/minigame.js
// Две ежедневные детективные мини-игры:
// 1) «Взлом сейфа Синдиката» — 4-значный латунный кодовый замок (5 попыток).
// 2) «Блиц-допрос» — 5 быстрых логических улик за 30 секунд (Истина / Ложь).

import { mulberry32 } from './puzzleEngine.js';

export const SAFE_MAX_ATTEMPTS = 6;
export const BLITZ_TOTAL_QUESTIONS = 5;
export const BLITZ_DURATION_SEC = 30;

export function generateDailySafeCode(caseNumber) {
  const rng = mulberry32(Math.imul(caseNumber, 7919) ^ 0x5AFE2026);
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits.slice(0, 4);
}

export class SafeCrackerGame {
  constructor(caseNumber) {
    this.reset(caseNumber);
  }

  reset(caseNumber) {
    this.caseNumber = caseNumber;
    this.secret = generateDailySafeCode(caseNumber);
    this.dial = [1, 2, 3, 4];
    this.attempts = [];
    this.status = 'playing'; // 'playing' | 'won' | 'lost'
  }

  stepDial(slotIdx, delta) {
    if (this.status !== 'playing') return;
    if (slotIdx < 0 || slotIdx > 3) return;
    this.dial[slotIdx] = (this.dial[slotIdx] + delta + 10) % 10;
  }

  submitGuess() {
    if (this.status !== 'playing') return null;
    if (new Set(this.dial).size < 4) {
      return { error: 'Все 4 цифры кода должны быть разными' };
    }
    const guess = this.dial.slice();
    const marks = Array(4).fill('absent');
    let exact = 0;
    let misplaced = 0;

    // Так как все 4 цифры и в секрете, и в попытке строго уникальны,
    // проверка каждой позиции полностью однозначна:
    // exact (зелёный) — цифра стоит на своём месте;
    // misplaced (жёлтый) — цифра есть в коде, но в другой ячейке;
    // absent (серый) — цифры нет в коде.
    for (let i = 0; i < 4; i++) {
      if (guess[i] === this.secret[i]) {
        marks[i] = 'exact';
        exact += 1;
      } else if (this.secret.includes(guess[i])) {
        marks[i] = 'misplaced';
        misplaced += 1;
      }
    }

    const record = { guess, exact, misplaced, marks };
    this.attempts.push(record);
    if (exact === 4) this.status = 'won';
    else if (this.attempts.length >= SAFE_MAX_ATTEMPTS) this.status = 'lost';
    return { record, status: this.status, attemptsLeft: SAFE_MAX_ATTEMPTS - this.attempts.length };
  }

  /**
   * Возвращает статус каждой цифры 0..9 по истории попыток:
   * 'exact' | 'misplaced' | 'absent' | 'unknown'
   */
  getDigitStatuses() {
    const map = {};
    for (let d = 0; d <= 9; d++) map[d] = 'unknown';
    for (const att of this.attempts) {
      const marks = att.marks || [];
      for (let i = 0; i < 4; i++) {
        const d = att.guess[i];
        const m = marks[i] || 'absent';
        if (m === 'exact') {
          map[d] = 'exact';
        } else if (m === 'misplaced' && map[d] !== 'exact') {
          map[d] = 'misplaced';
        } else if (m === 'absent' && map[d] === 'unknown') {
          map[d] = 'absent';
        }
      }
    }
    return map;
  }

  /**
   * Возвращает массив из 4 ячеек: подтверждённая (зелёная) цифра или null.
   */
  getSolvedSlots() {
    const solved = [null, null, null, null];
    for (const att of this.attempts) {
      const marks = att.marks || [];
      for (let i = 0; i < 4; i++) {
        if (marks[i] === 'exact') {
          solved[i] = att.guess[i];
        }
      }
    }
    return solved;
  }
}

const BLITZ_NAMES = ['Бармен', 'Вдова', 'Дипломат', 'Шулер', 'Инспектор', 'Банкир', 'Прима', 'Дворецкий', 'Авиатор', 'Профессор'];
const BLITZ_ITEMS = ['Сейф', 'Револьвер', 'Перстень', 'Флакон', 'Ключ', 'Письмо', 'Компас', 'Трубка'];

function buildBlitzQuestion(rng) {
  const n1 = BLITZ_NAMES[Math.floor(rng() * BLITZ_NAMES.length)];
  const n2 = BLITZ_ITEMS[Math.floor(rng() * BLITZ_ITEMS.length)];
  const kind = Math.floor(rng() * 4);

  if (kind === 0) {
    const aEv = rng() > 0.5;
    const same = rng() > 0.5;
    const claimedEv = rng() > 0.5;
    const actualEv = same ? aEv : !aEv;
    return {
      prompt: `«${n1}» — ${aEv ? 'УЛИКА' : 'ЧИСТ'}. У «${n1}» и «${n2}» ${same ? 'одинаковый' : 'разный'} статус. Верно ли, что «${n2}» — ${claimedEv ? 'УЛИКА' : 'ЧИСТ'}?`,
      answer: actualEv === claimedEv,
    };
  }
  if (kind === 1) {
    const rowTotal = 1 + Math.floor(rng() * 3); // 1..3
    const found = Math.floor(rng() * (rowTotal + 1));
    const remCells = 4 - (found + 1); // 1 cell already known clean
    const remEv = rowTotal - found;
    const claimZero = rng() > 0.5;
    if (claimZero) {
      return {
        prompt: `В ряду из 4 карт ровно ${rowTotal} улик(и). Уже открыты ${found} улик(и) и 1 чистая. Среди оставшихся ${remCells} карт точно НЕТ улик?`,
        answer: remEv === 0,
      };
    }
    return {
      prompt: `В ряду ровно ${rowTotal} улик(и). Открыто ${found} улик(и). Значит среди закрытых карт ещё ровно ${remEv} улик(и)?`,
      answer: true,
    };
  }
  if (kind === 2) {
    const aEv = rng() > 0.5;
    const claimB = rng() > 0.5;
    // Импликация: Если A — улика, то B — улика.
    return {
      prompt: `Правило: «Если ${n1} — улика, то и ${n2} — улика». Известно, что ${n1} — ${aEv ? 'УЛИКА' : 'ЧИСТ'}. Следует ли отсюда со 100% гарантией, что ${n2} — ${claimB ? 'УЛИКА' : 'ЧИСТ'}?`,
      answer: aEv && claimB,
    };
  }
  const cnt = 1 + Math.floor(rng() * 3);
  const evenClaim = rng() > 0.5;
  const isEven = cnt % 2 === 0;
  return {
    prompt: `В секторе 2×2 найдено ${cnt} улик(и), а всего их там чётное число. Значит в секторе ещё осталась хотя бы 1 скрытая улика?`,
    answer: evenClaim ? !isEven : !isEven,
  };
}

export class BlitzInterrogationGame {
  constructor(caseNumber) {
    this.reset(caseNumber);
  }

  reset(caseNumber) {
    this.caseNumber = caseNumber;
    const rng = mulberry32(Math.imul(caseNumber, 1337) ^ 0xB1172);
    this.questions = Array.from({ length: BLITZ_TOTAL_QUESTIONS }, () => buildBlitzQuestion(rng));
    this.index = 0;
    this.correct = 0;
    this.timeLeft = BLITZ_DURATION_SEC;
    this.status = 'idle'; // 'idle' | 'playing' | 'won' | 'lost'
  }

  start() {
    this.index = 0;
    this.correct = 0;
    this.timeLeft = BLITZ_DURATION_SEC;
    this.status = 'playing';
  }

  tick() {
    if (this.status !== 'playing') return this.status;
    this.timeLeft = Math.max(0, this.timeLeft - 1);
    if (this.timeLeft <= 0) {
      this.status = this.correct >= 4 ? 'won' : 'lost';
    }
    return this.status;
  }

  answer(userBool) {
    if (this.status !== 'playing') return null;
    const q = this.questions[this.index];
    const isCorrect = q.answer === userBool;
    if (isCorrect) this.correct += 1;
    this.index += 1;
    if (this.index >= this.questions.length) {
      this.status = this.correct >= 4 ? 'won' : 'lost';
    }
    return { isCorrect, status: this.status, correct: this.correct, total: this.questions.length };
  }
}
