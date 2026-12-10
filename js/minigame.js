// js/minigame.js
// Ежедневные испытания:
// 1) «Взлом сейфа Синдиката» — 4-значный латунный замок (6 попыток, сохраняется при перезагрузке!).
// 2) «Блиц-допрос» — 5 логических улик за 30 секунд (Истина / Ложь, исправлена логика и грамматика).

import { mulberry32 } from './puzzleEngine.js';

export const SAFE_MAX_ATTEMPTS = 5;
export const BLITZ_TOTAL_QUESTIONS = 5;
export const BLITZ_DURATION_SEC = 30;
const SAFE_STORAGE_PREFIX = 'ulika_safe_v2_';

function pluralClue(n) {
  if (n === 1) return 'улика';
  if (n >= 2 && n <= 4) return 'улики';
  return 'улик';
}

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
    this.reset(caseNumber, { restoreSaved: true });
  }

  reset(caseNumber, { restoreSaved = false } = {}) {
    this.caseNumber = caseNumber;
    this.secret = generateDailySafeCode(caseNumber);
    this.dial = [1, 2, 3, 4];
    this.attempts = [];
    this.status = 'playing';

    if (restoreSaved) {
      try {
        const raw = localStorage.getItem(SAFE_STORAGE_PREFIX + caseNumber);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved && Array.isArray(saved.attempts) && Array.isArray(saved.dial)) {
            this.attempts = saved.attempts;
            this.dial = saved.dial.slice(0, 4);
            this.status = saved.status || 'playing';
          }
        }
      } catch {
        // noop
      }
    } else {
      this._save();
    }
  }

  _save() {
    try {
      localStorage.setItem(
        SAFE_STORAGE_PREFIX + this.caseNumber,
        JSON.stringify({
          attempts: this.attempts,
          dial: this.dial,
          status: this.status,
        })
      );
    } catch {
      // noop
    }
  }

  stepDial(slotIdx, delta) {
    if (this.status !== 'playing') return;
    if (slotIdx < 0 || slotIdx > 3) return;
    this.dial[slotIdx] = (this.dial[slotIdx] + delta + 10) % 10;
    this._save();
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
    this._save();
    return { record, status: this.status, attemptsLeft: SAFE_MAX_ATTEMPTS - this.attempts.length };
  }

  getDigitStatuses() {
    const map = {};
    for (let d = 0; d <= 9; d++) map[d] = 'unknown';
    for (const att of this.attempts) {
      const marks = att.marks || [];
      for (let i = 0; i < 4; i++) {
        const d = att.guess[i];
        const m = marks[i] || 'absent';
        if (m === 'exact') map[d] = 'exact';
        else if (m === 'misplaced' && map[d] !== 'exact') map[d] = 'misplaced';
        else if (m === 'absent' && map[d] === 'unknown') map[d] = 'absent';
      }
    }
    return map;
  }

  getSolvedSlots() {
    const solved = [null, null, null, null];
    for (const att of this.attempts) {
      const marks = att.marks || [];
      for (let i = 0; i < 4; i++) {
        if (marks[i] === 'exact') solved[i] = att.guess[i];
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
    const total = 1 + Math.floor(rng() * 3); // 1..3
    const found = Math.floor(rng() * (total + 1));
    const remEv = total - found;
    const claimZero = rng() > 0.5;
    if (claimZero) {
      return {
        prompt: `В деле на 4 карты ровно ${total} ${pluralClue(total)}. Уже найдено ${found} ${pluralClue(found)} и 1 чистая карта. Верно ли, что среди закрытых карт больше НЕТ улик?`,
        answer: remEv === 0,
      };
    }
    const fakeRem = rng() > 0.5 ? remEv : (remEv + 1);
    return {
      prompt: `В группе из 4 карт ровно ${total} ${pluralClue(total)}. Уже раскрыто ${found} ${pluralClue(found)}. Верно ли, что среди закрытых осталось ровно ${fakeRem} ${pluralClue(fakeRem)}?`,
      answer: fakeRem === remEv,
    };
  }
  if (kind === 2) {
    const aEv = rng() > 0.5;
    const claimB = rng() > 0.5;
    return {
      prompt: `Правило: «Если ${n1} — улика, то и ${n2} — улика». Известно, что ${n1} — ${aEv ? 'УЛИКА' : 'ЧИСТ'}. Следует ли отсюда со 100% гарантией, что ${n2} — ${claimB ? 'УЛИКА' : 'ЧИСТ'}?`,
      answer: aEv && claimB,
    };
  }
  const cnt = 1 + Math.floor(rng() * 3); // 1, 2, 3
  const isEven = cnt % 2 === 0;
  const claimMore = rng() > 0.5;
  return {
    prompt: claimMore
      ? `В секторе 2×2 найдено ${cnt} ${pluralClue(cnt)}, а всего их там чётное число. Верно ли, что в секторе ещё точно осталась хотя бы 1 скрытая улика?`
      : `В секторе 2×2 найдено ${cnt} ${pluralClue(cnt)}, а всего их там нечётное число. Верно ли, что в секторе ещё точно осталась хотя бы 1 скрытая улика?`,
    answer: claimMore ? !isEven : isEven,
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
    this.status = 'idle';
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
