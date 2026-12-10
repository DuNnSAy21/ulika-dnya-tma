// js/puzzleEngine.js
// Детерминированный генератор сюжетных дел (40 уникальных карточек, 360+ сюжетов,
// режим динамического расширения 4×4 -> 4×5 «Подкрепление Синдиката» и 100% логический решатель).

export const CHARACTERS = [
  // Оригинальные 16
  { id: 'bartender', name: 'Бармен', kind: 'suspect' },
  { id: 'courier', name: 'Курьер', kind: 'suspect' },
  { id: 'watch', name: 'Часы', kind: 'item' },
  { id: 'ticket', name: 'Билет', kind: 'item' },
  { id: 'archivist', name: 'Архивариус', kind: 'suspect' },
  { id: 'key', name: 'Ключ', kind: 'item' },
  { id: 'diplomat', name: 'Дипломат', kind: 'suspect' },
  { id: 'safe', name: 'Сейф', kind: 'item' },
  { id: 'letter', name: 'Письмо', kind: 'item' },
  { id: 'camera', name: 'Камера', kind: 'item' },
  { id: 'witness', name: 'Свидетель', kind: 'suspect' },
  { id: 'guard', name: 'Охранник', kind: 'suspect' },
  { id: 'doctor', name: 'Врач', kind: 'suspect' },
  { id: 'jeweler', name: 'Ювелир', kind: 'suspect' },
  { id: 'captain', name: 'Капитан', kind: 'suspect' },
  { id: 'diary', name: 'Дневник', kind: 'item' },
  // 48 новых студийных гравюрных карточек (всего 64 уникальные карты!)
  { id: 'widow', name: 'Вдова', kind: 'suspect' },
  { id: 'inspector', name: 'Инспектор', kind: 'suspect' },
  { id: 'diva', name: 'Прима', kind: 'suspect' },
  { id: 'butler', name: 'Дворецкий', kind: 'suspect' },
  { id: 'professor', name: 'Профессор', kind: 'suspect' },
  { id: 'gambler', name: 'Шулер', kind: 'suspect' },
  { id: 'reporter', name: 'Репортёр', kind: 'suspect' },
  { id: 'banker', name: 'Банкир', kind: 'suspect' },
  { id: 'aviator', name: 'Авиатор', kind: 'suspect' },
  { id: 'magician', name: 'Иллюзионист', kind: 'suspect' },
  { id: 'maestro', name: 'Маэстро', kind: 'suspect' },
  { id: 'baron', name: 'Барон', kind: 'suspect' },
  { id: 'chef', name: 'Шеф-повар', kind: 'suspect' },
  { id: 'helmsman', name: 'Штурман', kind: 'suspect' },
  { id: 'apothecary', name: 'Аптекарь', kind: 'suspect' },
  { id: 'tailor', name: 'Портной', kind: 'suspect' },
  { id: 'rider', name: 'Наездник', kind: 'suspect' },
  { id: 'judge', name: 'Судья', kind: 'suspect' },
  { id: 'boxer', name: 'Боксёр', kind: 'suspect' },
  { id: 'revolver', name: 'Револьвер', kind: 'item' },
  { id: 'poison', name: 'Яд', kind: 'item' },
  { id: 'loupe', name: 'Лупа', kind: 'item' },
  { id: 'compass', name: 'Компас', kind: 'item' },
  { id: 'pipe', name: 'Трубка', kind: 'item' },
  { id: 'candle', name: 'Свеча', kind: 'item' },
  { id: 'ring', name: 'Перстень', kind: 'item' },
  { id: 'hourglass', name: 'Песочные', kind: 'item' },
  { id: 'padlock', name: 'Замок', kind: 'item' },
  { id: 'pen', name: 'Перо', kind: 'item' },
  { id: 'knight', name: 'Конь', kind: 'item' },
  { id: 'phone', name: 'Телефон', kind: 'item' },
  { id: 'perfume', name: 'Флакон', kind: 'item' },
  { id: 'scroll', name: 'Карта', kind: 'item' },
  { id: 'typewriter', name: 'Машинка', kind: 'item' },
  { id: 'violin', name: 'Скрипка', kind: 'item' },
  { id: 'flask', name: 'Фляга', kind: 'item' },
  { id: 'mirror', name: 'Зеркало', kind: 'item' },
  { id: 'lantern', name: 'Фонарь', kind: 'item' },
  { id: 'handcuffs', name: 'Наручники', kind: 'item' },
  { id: 'teacup', name: 'Чашка', kind: 'item' },
  { id: 'sextant', name: 'Секстант', kind: 'item' },
  { id: 'decanter', name: 'Графин', kind: 'item' },
  { id: 'spyglass', name: 'Труба', kind: 'item' },
  { id: 'cigarbox', name: 'Сигары', kind: 'item' },
  { id: 'locket', name: 'Медальон', kind: 'item' },
  { id: 'filmreel', name: 'Плёнка', kind: 'item' },
  { id: 'scales', name: 'Весы', kind: 'item' },
  { id: 'waxstamp', name: 'Печать', kind: 'item' },
];

// 32 авторских сюжетных дела + процедурный генератор 324 комбинаций = 356+ уникальных текстов!
const SIGNATURE_SCENARIOS = [
  { title: 'Ограбление в Гранд-Отеле', brief: 'Из номера люкс исчезла шкатулка с рубинами. Вычисли сговор и арестуй организатора.', crime: 'ограбления в Гранд-Отеле' },
  { title: 'Тайна Восточного экспресса', brief: 'В полночь в вагоне-ресторане пропал секретный пакет. Найди все улики и Главаря.', crime: 'кражи в Восточном экспрессе' },
  { title: 'Заговор в Адмиралтействе', brief: 'Чертежи нового крейсера вынесены из сейфа. Распутай нить предателей.', crime: 'заговора в Адмиралтействе' },
  { title: 'Кража в Ювелирном доме', brief: 'Сигнализация молчала, а витрина пуста. В деле замешан свой человек.', crime: 'кражи в Ювелирном доме' },
  { title: 'Исчезновение в Архиве', brief: 'Из закрытого фонда пропали компрометирующие досье. Найди заказчика.', crime: 'подлога в Городском архиве' },
  { title: 'Тени в Оперном театре', brief: 'После премьеры пропал дирижёрский кейс с облигациями. Раскрой ячейку Синдиката.', crime: 'аферы в Оперном театре' },
  { title: 'Шантаж в Посольстве', brief: 'Кто-то передал шифрограммы конкурентам. Проверь алиби каждого на доске.', crime: 'шантажа в Посольстве' },
  { title: 'Ночной рейс в Порту', brief: 'Контрабандный груз прошёл мимо таможни. Установи всех сообщников и Главаря.', crime: 'контрабанды в Старом порту' },
  { title: 'Дело «Чёрного аукциона»', brief: 'Подлинник картины подменили копией за час до торгов. Выйди на след организатора.', crime: 'подмены на Чёрном аукционе' },
  { title: 'Сигнал с Маяка', brief: 'В бурю пропал курьер с банковскими ключами. Собери улики в единую цепь.', crime: 'исчезновения на Северном маяке' },
  { title: 'Шифр Биржевого клуба', brief: 'За минуту до звонка утекли закрытые котировки. Найди крота среди завсегдатаев.', crime: 'инсайдерской аферы в Биржевом клубе' },
  { title: 'Полночь в Кабинете редкостей', brief: 'Из опечатанной витрины исчез антикварный хронометр. Вычисли заказчика.', crime: 'кражи в Кабинете редкостей' },
  { title: 'Алиби в Джаз-клубе', brief: 'Во время соло саксофона вскрыли сейф управляющего. Проверь показания свидетелей.', crime: 'взлома в Джаз-клубе' },
  { title: 'Письмо из Монте-Карло', brief: 'Фальшивые векселя наводнили столицу. Отследи цепочку до самого верха.', crime: 'подделки векселей' },
  { title: 'Туман на Старом вокзале', brief: 'Дипломатический чемодан исчез между перронами. Сопоставь все факты.', crime: 'похищения на Старом вокзале' },
  { title: 'Тайна Зелёного салона', brief: 'После закрытой партии пропала расписка на особняк. Кто ведёт двойную игру?', crime: 'шулерства в Зелёном салоне' },
  { title: 'Секрет Часовой башни', brief: 'В механизме курантов нашли тайник Синдиката. Раскрой всю ячейку.', crime: 'заговора у Часовой башни' },
  { title: 'Выстрел на Набережной', brief: 'Ночной свидетель исчез до утра. Восстанови картину по обрывкам улик.', crime: 'инцидента на Набережной' },
  { title: 'Дело о Янтарной печати', brief: 'Подлинную печать губернатора подменили восковой копией. Найди кукловода.', crime: 'подлога Янтарной печати' },
  { title: 'Последний паром', brief: 'На борту ночного парома исчезли судовые книги. Проверь каждого пассажира.', crime: 'саботажа на Последнем пароме' },
  { title: 'Ключ от Ячейки №13', brief: 'Банковская ячейка пуста, но замок не тронут. В деле замешан инсайдер.', crime: 'ограбления ячейки №13' },
  { title: 'Эхо в Консерватории', brief: 'Пропала партитура с вшитым микрофильмом. Выйди на связного.', crime: 'шпионажа в Консерватории' },
  { title: 'Красный конверт', brief: 'В редакцию прислали шифр с угрозой. Установи, кто стоит за Синдикатом.', crime: 'шантажа с Красным конвертом' },
  { title: 'Операция «Золотой трамвай»', brief: 'Инкассаторский вагон свернул в тупик. Раскрой схему дерзкого налёта.', crime: 'налёта на «Золотой трамвай»' },
  { title: 'Ложа №7 в Цирке', brief: 'Во время антракта исчезли бриллианты мецената. Проверь каждого за кулисами.', crime: 'кражи в Ложе №7' },
  { title: 'Чёрная пешка в Клубе', brief: 'После шахматного турнира пропал зашифрованный блокнот. Вычисли агента.', crime: 'кражи в Шахматном клубе' },
  { title: 'Призрак в Библиотеке', brief: 'Из редкого фолианта вырезали страницу с кодом. Кто брал книгу последним?', crime: 'подлога в Библиотеке' },
  { title: 'Ужин в Зимнем саду', brief: 'В бокале дипломата нашли следы снотворного. Распутай клубок мотивов.', crime: 'отравления в Зимнем саду' },
  { title: 'Телеграмма из Женевы', brief: 'Перехвачена депеша о тайной сделке. Найди того, кто слил маршрут.', crime: 'утечки телеграммы из Женевы' },
  { title: 'Затмение в Обсерватории', brief: 'Пока все смотрели в телескоп, из кабинета вынесли шифровальную книгу.', crime: 'кражи в Обсерватории' },
  { title: 'Сделка на Ипподроме', brief: 'Фаворит сошёл с дистанции за минуту до старта. Вскрой подпольный тотализатор.', crime: 'сговора на Ипподроме' },
  { title: 'Фальшивый портрет в Галерее', brief: 'Реставратор заметил свежий лак на шедевре XVIII века. Найди организатора подмены.', crime: 'подмены в Картинной галерее' },
];

const CRIME_HEADS = [
  { noun: 'Шантаж', gen: 'шантажа', verb: 'Компромат готовят к публикации до рассвета.' },
  { noun: 'Подлог', gen: 'подлога', verb: 'Подлинные бумаги подменили искусной фальшивкой.' },
  { noun: 'Исчезновение', gen: 'исчезновения', verb: 'Ключевой свидетель пропал за час до допроса.' },
  { noun: 'Сговор', gen: 'сговора', verb: 'Ячейка Синдиката назначила тайную встречу.' },
  { noun: 'Утечка', gen: 'утечки', verb: 'Секретный шифр ушёл по закрытому каналу.' },
  { noun: 'Кража', gen: 'кражи', verb: 'Охрана ничего не слышала, но тайник пуст.' },
  { noun: 'Засада', gen: 'засады', verb: 'Курьер с пакетом попал в ловушку на маршруте.' },
  { noun: 'Афера', gen: 'аферы', verb: 'Крупная сумма исчезла со счетов за одну ночь.' },
  { noun: 'Саботаж', gen: 'саботажа', verb: 'Кто-то вывел из строя замки и сигнализацию.' },
  { noun: 'Подмена', gen: 'подмены', verb: 'Оригинал исчез прямо под носом у экспертов.' },
  { noun: 'Перехват', gen: 'перехвата', verb: 'Секретная почта вскрыта и переснята на плёнку.' },
  { noun: 'Заговор', gen: 'заговора', verb: 'Нити ведут к влиятельной фигуре в городе.' },
  { noun: 'След', gen: 'преступления', verb: 'На месте оставлены лишь обрывки улик и пепел.' },
  { noun: 'Тайна', gen: 'тайного сговора', verb: 'Никто не признаётся, но алиби рассыпаются.' },
  { noun: 'Взлом', gen: 'взлома', verb: 'Бронированный сейф открыли без единой царапины.' },
  { noun: 'Шифр', gen: 'шпионажа', verb: 'Среди гостей скрывается связной Синдиката.' },
  { noun: 'Двойная игра', gen: 'двойной игры', verb: 'Один из подозреваемых работает на обе стороны.' },
  { noun: 'Ложный след', gen: 'инсценировки', verb: 'Преступник подбросил фальшивые улики, чтобы сбить следствие.' },
];

const CRIME_PLACES = [
  'в Типографии', 'на Старом пирсе', 'в Зеркальном зале', 'в Ночном экспрессе',
  'в Дипломатическом клубе', 'на Антикварном рынке', 'в Особняке на холме', 'в Закрытом ломбарде',
  'в Телеграфной конторе', 'на Палубе лайнера', 'в Частной клинике', 'в Подземном хранилище',
  'в Гримерной театра', 'в Кабинете нотариуса', 'на Верхней террасе', 'в Старом трамвайном депо',
  'в Таможенном складе', 'в Зимнем павильоне',
];

export function buildScenario(caseNumber, mode = 'daily', seedOffset = 0) {
  const idx = Math.abs(caseNumber + seedOffset + (mode === 'night' ? 19 : mode === 'campaign' ? 41 : 0));
  if (idx < SIGNATURE_SCENARIOS.length) {
    return SIGNATURE_SCENARIOS[idx];
  }
  const comboIdx = idx - SIGNATURE_SCENARIOS.length;
  const head = CRIME_HEADS[(comboIdx * 7 + 3) % CRIME_HEADS.length];
  const place = CRIME_PLACES[(comboIdx * 5 + Math.floor(comboIdx / CRIME_HEADS.length)) % CRIME_PLACES.length];
  return {
    title: `${head.noun} ${place}`,
    brief: `${head.verb} Проверь показания и вычисли Главаря.`,
    crime: `${head.gen} ${place}`,
  };
}

// 10 сюжетных уровней Кампании Синдиката (доп. уровни с модификаторами!)
export const CAMPAIGN_LEVELS = [
  { id: 1, title: 'Дебют в Гранд-Отеле', subtitle: 'Классика 4×4', difficulty: 'standard', expand: false, maxLives: 3, timeLimitSec: 0, rewardXp: 120, rewardTokens: 0 },
  { id: 2, title: 'Пятый вагон экспресса', subtitle: 'Расширение 4×5', difficulty: 'standard', expand: true, maxLives: 3, timeLimitSec: 0, rewardXp: 160, rewardTokens: 1 },
  { id: 3, title: 'Без права на ошибку', subtitle: '1 жизнь · 4×4', difficulty: 'standard', expand: false, maxLives: 1, timeLimitSec: 0, rewardXp: 180, rewardTokens: 1 },
  { id: 4, title: 'Туман в Адмиралтействе', subtitle: 'Хардкор 4×4', difficulty: 'hard', expand: false, maxLives: 2, timeLimitSec: 0, rewardXp: 200, rewardTokens: 1 },
  { id: 5, title: 'Осада Посольства', subtitle: 'Расширение 4×5 + Хардкор', difficulty: 'hard', expand: true, maxLives: 2, timeLimitSec: 0, rewardXp: 240, rewardTokens: 1 },
  { id: 6, title: 'Блиц на Бирже', subtitle: 'Таймер 150 сек · 4×4', difficulty: 'standard', expand: false, maxLives: 3, timeLimitSec: 150, rewardXp: 220, rewardTokens: 1 },
  { id: 7, title: 'Тайник в Порту', subtitle: 'Расширение 4×5 · 2 жизни', difficulty: 'standard', expand: true, maxLives: 2, timeLimitSec: 0, rewardXp: 230, rewardTokens: 1 },
  { id: 8, title: 'Двойное дно Архива', subtitle: 'Хардкор + 180 сек', difficulty: 'hard', expand: false, maxLives: 2, timeLimitSec: 180, rewardXp: 260, rewardTokens: 2 },
  { id: 9, title: 'Ночной перехват', subtitle: '4×5 + Хардкор + 210 сек', difficulty: 'hard', expand: true, maxLives: 2, timeLimitSec: 210, rewardXp: 300, rewardTokens: 2 },
  { id: 10, title: 'Трон Синдиката', subtitle: 'Финал 4×5 · Хардкор', difficulty: 'hard', expand: true, maxLives: 2, timeLimitSec: 0, rewardXp: 400, rewardTokens: 3, rewardShields: 1 },
];

const BASE_CELLS = 16;
const GRID_COLS = 4;
const ALL_MASKS_COUNT = 1 << BASE_CELLS; // 65536

const ROW_MASKS = [0x000F, 0x00F0, 0x0F00, 0xF000];
const COL_MASKS = [0x1111, 0x2222, 0x4444, 0x8888];
const CORNERS_MASK = (1 << 0) | (1 << 3) | (1 << 12) | (1 << 15);
const CENTER_MASK = (1 << 5) | (1 << 6) | (1 << 9) | (1 << 10);
const PERIMETER_MASK = 0xFFFF ^ CENTER_MASK;
const TOP_HALF_MASK = 0x00FF;
const BOTTOM_HALF_MASK = 0xFF00;
const LEFT_HALF_MASK = 0x3333;
const RIGHT_HALF_MASK = 0xCCCC;
const MAIN_DIAG_MASK = (1 << 0) | (1 << 5) | (1 << 10) | (1 << 15);
const ANTI_DIAG_MASK = (1 << 3) | (1 << 6) | (1 << 9) | (1 << 12);

const KNIGHT_MOVES = Array.from({ length: BASE_CELLS }, (_, idx) => {
  const r = Math.floor(idx / GRID_COLS);
  const c = idx % GRID_COLS;
  let mask = 0;
  for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
      mask |= 1 << (nr * 4 + nc);
    }
  }
  return mask;
});

export function pickReserveCharacter(usedIds = []) {
  const used = new Set(usedIds);
  const pool = CHARACTERS.filter((c) => !used.has(c.id));
  if (pool.length === 0) return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
  return pool[Math.floor(Math.random() * pool.length)];
}

const QUADRANTS = [
  { id: 'tl', label: 'левом верхнем секторе', short: 'Сектор ↖', mask: (1 << 0) | (1 << 1) | (1 << 4) | (1 << 5) },
  { id: 'tr', label: 'правом верхнем секторе', short: 'Сектор ↗', mask: (1 << 2) | (1 << 3) | (1 << 6) | (1 << 7) },
  { id: 'bl', label: 'левом нижнем секторе', short: 'Сектор ↙', mask: (1 << 8) | (1 << 9) | (1 << 12) | (1 << 13) },
  { id: 'br', label: 'правом нижнем секторе', short: 'Сектор ↘', mask: (1 << 10) | (1 << 11) | (1 << 14) | (1 << 15) },
];

const NEIGHBORS_8 = Array.from({ length: BASE_CELLS }, (_, idx) => {
  const r = Math.floor(idx / GRID_COLS);
  const c = idx % GRID_COLS;
  let mask = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
        mask |= 1 << (nr * 4 + nc);
      }
    }
  }
  return mask;
});

const NEIGHBORS_4 = Array.from({ length: BASE_CELLS }, (_, idx) => {
  const r = Math.floor(idx / GRID_COLS);
  const c = idx % GRID_COLS;
  let mask = 0;
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
      mask |= 1 << (nr * 4 + nc);
    }
  }
  return mask;
});

const POPCOUNT = new Uint8Array(ALL_MASKS_COUNT);
for (let i = 1; i < ALL_MASKS_COUNT; i++) {
  POPCOUNT[i] = POPCOUNT[i >> 1] + (i & 1);
}

function maskToIndices(mask, count = BASE_CELLS) {
  const res = [];
  for (let i = 0; i < count; i++) {
    if ((mask >> i) & 1) res.push(i);
  }
  return res;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodayCaseNumber(date = new Date()) {
  const startUtc = Date.UTC(2026, 11, 1);
  const currentUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor((currentUtc - startUtc) / 86400000);
  return Math.max(1, diffDays + 1);
}

export function getMsUntilNextCase(now = new Date()) {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

function shuffleWithRng(arr, rng) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pluralClue(n) {
  if (n === 1) return 'улика';
  if (n >= 2 && n <= 4) return 'улики';
  return 'улик';
}

function getBit(mask, idx) {
  return ((mask >> idx) & 1) === 1;
}

function computeForcedFromMasks(masks, bitCount = BASE_CELLS) {
  if (masks.length === 0) return { allOnes: 0, allZeros: 0 };
  const full = (1 << bitCount) - 1;
  let allOnes = full;
  let allZeros = full;
  for (let i = 0; i < masks.length; i++) {
    const m = masks[i];
    allOnes &= m;
    allZeros &= (~m) & full;
  }
  return { allOnes, allZeros };
}

function pickText(rng, variants) {
  return variants[Math.floor(rng() * variants.length)];
}

function buildCandidateClues(ownerIdx, solutionMask, cards, rng, isHard = false) {
  const r = Math.floor(ownerIdx / GRID_COLS);
  const c = ownerIdx % GRID_COLS;
  const candidates = [];

  // 1. Геометрические зоны (углы, центр 2x2, периметр, диагонали)
  {
    const cornerCnt = POPCOUNT[solutionMask & CORNERS_MASK];
    candidates.push({
      type: 'corners',
      owner: ownerIdx,
      targets: [0, 3, 12, 15].filter((i) => i !== ownerIdx),
      text: pickText(rng, cornerCnt === 0 ? [
        'Все четыре угла стола абсолютно чисты — ни одной зацепки',
        'По углам следственной схемы нет ни единой улики',
        'Крайние угловые досье полностью вне подозрений',
      ] : [
        `По углам стола спрятано ровно ${cornerCnt} ${pluralClue(cornerCnt)}`,
        `В четырёх угловых досье скрывается ${cornerCnt} ${pluralClue(cornerCnt)}`,
        `Среди четырёх угловых карточек ровно ${cornerCnt} ведут к делу`,
        `Углы доски хранят ровно ${cornerCnt} ${pluralClue(cornerCnt)}`,
      ]),
      shortText: `Углы: ${cornerCnt}`,
      test: (m) => POPCOUNT[m & CORNERS_MASK] === cornerCnt,
      weight: isHard ? 1.38 : 1.12,
    });

    const centerCnt = POPCOUNT[solutionMask & CENTER_MASK];
    candidates.push({
      type: 'center2x2',
      owner: ownerIdx,
      targets: [5, 6, 9, 10].filter((i) => i !== ownerIdx),
      text: pickText(rng, centerCnt === 0 ? [
        'В самом центре схемы (квадрат 2×2) улик нет',
        'Сердцевина стола — все 4 центральные карты чисты',
        'Центральный квадрат 2×2 оказался ложным следом: 0 улик',
      ] : [
        `В центральном квадрате 2×2 спрятано ${centerCnt} ${pluralClue(centerCnt)}`,
        `Среди 4 центральных досье найдено ровно ${centerCnt} ${pluralClue(centerCnt)}`,
        `В сердцевине следственной доски (2×2) — ${centerCnt} ${pluralClue(centerCnt)}`,
        `Четыре центральные клетки скрывают ${centerCnt} ${pluralClue(centerCnt)}`,
      ]),
      shortText: `Центр: ${centerCnt}`,
      test: (m) => POPCOUNT[m & CENTER_MASK] === centerCnt,
      weight: isHard ? 1.38 : 1.12,
    });

    const perimCnt = POPCOUNT[solutionMask & PERIMETER_MASK];
    candidates.push({
      type: 'perimeter',
      owner: ownerIdx,
      targets: maskToIndices(PERIMETER_MASK).filter((i) => i !== ownerIdx),
      text: pickText(rng, [
        `Вдоль внешнего края стола (12 клеток) ровно ${perimCnt} ${pluralClue(perimCnt)}`,
        `По периметру следственной доски рассредоточено ${perimCnt} ${pluralClue(perimCnt)}`,
        `На крайних позициях схемы (без центра 2×2) — ровно ${perimCnt} ${pluralClue(perimCnt)}`,
      ]),
      shortText: `Край: ${perimCnt}`,
      test: (m) => POPCOUNT[m & PERIMETER_MASK] === perimCnt,
      weight: isHard ? 1.34 : 1.02,
    });

    const mainDiagCnt = POPCOUNT[solutionMask & MAIN_DIAG_MASK];
    candidates.push({
      type: 'diag_main',
      owner: ownerIdx,
      targets: [0, 5, 10, 15].filter((i) => i !== ownerIdx),
      text: pickText(rng, [
        `На главной диагонали (↘) ровно ${mainDiagCnt} ${pluralClue(mainDiagCnt)}`,
        `По линии от [1-1] до [4-4] тянется ${mainDiagCnt} ${pluralClue(mainDiagCnt)}`,
        `Диагональный срез (↘) даёт ровно ${mainDiagCnt} ${pluralClue(mainDiagCnt)}`,
        `От левого верхнего к правому нижнему углу: ${mainDiagCnt} ${pluralClue(mainDiagCnt)}`,
      ]),
      shortText: `Диаг.↘: ${mainDiagCnt}`,
      test: (m) => POPCOUNT[m & MAIN_DIAG_MASK] === mainDiagCnt,
      weight: isHard ? 1.4 : 1.08,
    });

    const antiDiagCnt = POPCOUNT[solutionMask & ANTI_DIAG_MASK];
    candidates.push({
      type: 'diag_anti',
      owner: ownerIdx,
      targets: [3, 6, 9, 12].filter((i) => i !== ownerIdx),
      text: pickText(rng, [
        `На обратной диагонали (↙) ровно ${antiDiagCnt} ${pluralClue(antiDiagCnt)}`,
        `По линии от [1-4] до [4-1] отмечено ${antiDiagCnt} ${pluralClue(antiDiagCnt)}`,
        `Косой срез доски (↙) содержит ${antiDiagCnt} ${pluralClue(antiDiagCnt)}`,
        `От правого верхнего к левому нижнему углу: ${antiDiagCnt} ${pluralClue(antiDiagCnt)}`,
      ]),
      shortText: `Диаг.↙: ${antiDiagCnt}`,
      test: (m) => POPCOUNT[m & ANTI_DIAG_MASK] === antiDiagCnt,
      weight: isHard ? 1.4 : 1.08,
    });
  }

  // 2. Сравнение половин стола (редко — минимальный вес, чтобы не наскучить)
  {
    const topC = POPCOUNT[solutionMask & TOP_HALF_MASK];
    const botC = POPCOUNT[solutionMask & BOTTOM_HALF_MASK];
    const tbTargets = Array.from({ length: BASE_CELLS }, (_, i) => i).filter((i) => i !== ownerIdx);
    if (topC === botC) {
      candidates.push({
        type: 'halves_tb',
        owner: ownerIdx,
        targets: tbTargets,
        text: 'Синдикат разделил силы поровну между верхней и нижней половинами стола',
        shortText: 'Верх = Низ',
        test: (m) => POPCOUNT[m & TOP_HALF_MASK] === POPCOUNT[m & BOTTOM_HALF_MASK],
        weight: 0.45,
      });
    } else {
      const topMore = topC > botC;
      candidates.push({
        type: 'halves_tb',
        owner: ownerIdx,
        targets: tbTargets,
        text: topMore
          ? 'Основной очаг заговора — наверху: в верхних двух рядах больше улик, чем в нижних'
          : 'След уходит на дно: в нижних двух рядах больше улик, чем в верхних',
        shortText: topMore ? 'Верх > Низ' : 'Низ > Верх',
        test: (m) => topMore
          ? POPCOUNT[m & TOP_HALF_MASK] > POPCOUNT[m & BOTTOM_HALF_MASK]
          : POPCOUNT[m & BOTTOM_HALF_MASK] > POPCOUNT[m & TOP_HALF_MASK],
        weight: 0.4,
      });
    }
  }

  // 2.5. Сюжетные ролевые улики: только ПОДОЗРЕВАЕМЫЕ или только ВЕЩДОКИ рядом / в ряду!
  {
    const n8Indices = maskToIndices(NEIGHBORS_8[ownerIdx]);
    const suspNeighbors = n8Indices.filter((i) => cards[i].kind === 'suspect');
    const itemNeighbors = n8Indices.filter((i) => cards[i].kind === 'item');

    if (suspNeighbors.length >= 2) {
      let sMask = 0;
      for (const i of suspNeighbors) sMask |= 1 << i;
      const cnt = POPCOUNT[solutionMask & sMask];
      candidates.push({
        type: 'suspects_around',
        owner: ownerIdx,
        targets: suspNeighbors,
        text: pickText(rng, cnt === 0 ? [
          'Я присмотрелся к лицам вокруг себя — все соседние подозреваемые чисты',
          'Ни один из людей рядом со мной не замешан в этом деле',
        ] : [
          `Среди подозреваемых вокруг меня (в радиусе клетки) замешано ровно ${cnt} из ${suspNeighbors.length}`,
          `Из людей, стоящих рядом со мной на схеме, виновны ровно ${cnt}`,
          `Подозреваемые вокруг моей позиции: к Синдикату причастно ровно ${cnt}`,
        ]),
        shortText: `Люди рядом: ${cnt}`,
        test: (m) => POPCOUNT[m & sMask] === cnt,
        weight: isHard ? 1.72 : 1.58,
      });
    }

    if (itemNeighbors.length >= 2) {
      let iMask = 0;
      for (const i of itemNeighbors) iMask |= 1 << i;
      const cnt = POPCOUNT[solutionMask & iMask];
      candidates.push({
        type: 'items_around',
        owner: ownerIdx,
        targets: itemNeighbors,
        text: pickText(rng, cnt === 0 ? [
          'Все вещдоки вокруг меня оказались пустышками — ни одной настоящей улики',
          'Предметы, лежащие рядом со мной, полностью чисты',
        ] : [
          `Среди вещдоков вокруг меня ровно ${cnt} ${pluralClue(cnt)} ведёт к Главарю`,
          `Из предметов, окружающих меня на столе, настоящих улик — ровно ${cnt}`,
          `Вещдоки рядом со мной: к делу относится ровно ${cnt} из ${itemNeighbors.length}`,
        ]),
        shortText: `Вещи рядом: ${cnt}`,
        test: (m) => POPCOUNT[m & iMask] === cnt,
        weight: isHard ? 1.72 : 1.58,
      });
    }
  }

  // 3. 8 соседей вокруг
  {
    const nMask = NEIGHBORS_8[ownerIdx];
    const cnt = POPCOUNT[solutionMask & nMask];
    candidates.push({
      type: 'neighbors8',
      owner: ownerIdx,
      targets: maskToIndices(nMask),
      text: pickText(rng, cnt === 0 ? [
        'Вокруг меня нет ни одной улики — всё окружение чисто',
        'Ни одна из соседних со мной карточек не причастна к делу',
        'Моё ближайшее окружение (включая диагонали) полностью невиновно',
      ] : [
        `Вокруг меня (включая диагонали) ровно ${cnt} ${pluralClue(cnt)}`,
        `В радиусе одной клетки от меня спрятано ${cnt} ${pluralClue(cnt)}`,
        `Среди всех моих соседей по доске ровно ${cnt} ${pluralClue(cnt)}`,
        `Смежные со мной клетки (до 8 шт.) скрывают ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Вокруг: ${cnt}`,
      test: (m) => POPCOUNT[m & nMask] === cnt,
      weight: isHard ? 1.38 : 1.26,
    });
  }

  // 4. 4 прямых соседа (крест)
  {
    const oMask = NEIGHBORS_4[ownerIdx];
    const cnt = POPCOUNT[solutionMask & oMask];
    candidates.push({
      type: 'neighbors4',
      owner: ownerIdx,
      targets: maskToIndices(oMask),
      text: pickText(rng, cnt === 0 ? [
        'Среди прямых соседей (сверху, снизу, по бокам) улик нет',
        'По горизонтали и вертикали вплотную ко мне — чисто',
        'Ни один прямой сосед по кресту не связан с Синдикатом',
      ] : [
        `Среди моих прямых соседей ровно ${cnt} ${pluralClue(cnt)}`,
        `Вплотную по вертикали и горизонтали рядом со мной — ${cnt} ${pluralClue(cnt)}`,
        `Крест прямых соседей вокруг меня даёт ${cnt} ${pluralClue(cnt)}`,
        `По сторонам света (↑↓←→) от меня скрывается ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Рядом: ${cnt}`,
      test: (m) => POPCOUNT[m & oMask] === cnt,
      weight: isHard ? 1.28 : 1.18,
    });
  }

  // 5. Ход конём (шахматная «Г» от этой карточки!)
  {
    const kMask = KNIGHT_MOVES[ownerIdx];
    const cnt = POPCOUNT[solutionMask & kMask];
    const kTargets = maskToIndices(kMask);
    candidates.push({
      type: 'knight_moves',
      owner: ownerIdx,
      targets: kTargets,
      text: pickText(rng, cnt === 0 ? [
        'На расстоянии хода конём («Г») от меня нет ни одной улики',
        'Все карточки в шахматном ходе конём от меня абсолютно чисты',
      ] : [
        `На расстоянии хода конём («Г») от меня ровно ${cnt} ${pluralClue(cnt)}`,
        `Если шагнуть от меня буквой «Г», найдёшь ровно ${cnt} ${pluralClue(cnt)}`,
        `Среди клеток в ходе конём от моей позиции — ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Конь: ${cnt}`,
      test: (m) => POPCOUNT[m & kMask] === cnt,
      weight: isHard ? 1.44 : 1.14,
    });
  }

  // 6. Ряды + чётность (сниженный вес, чтобы не заваливать стол скучными рядами)
  for (let row = 0; row < 4; row++) {
    const rMask = ROW_MASKS[row];
    const cnt = POPCOUNT[solutionMask & rMask];
    const isOwn = row === r;
    candidates.push({
      type: 'row_count',
      owner: ownerIdx,
      targets: maskToIndices(rMask).filter((i) => i !== ownerIdx),
      text: isOwn
        ? `На моей горизонтали (ряд ${row + 1}) затаилось ровно ${cnt} ${pluralClue(cnt)}`
        : `В ${row + 1}-м ряду схемы спрятано ровно ${cnt} ${pluralClue(cnt)}`,
      shortText: `Ряд ${row + 1}: ${cnt}`,
      test: (m) => POPCOUNT[m & rMask] === cnt,
      weight: isOwn ? 0.52 : 0.34,
    });

    const isEven = cnt % 2 === 0;
    candidates.push({
      type: 'row_parity',
      owner: ownerIdx,
      targets: maskToIndices(rMask).filter((i) => i !== ownerIdx),
      text: `В ряду ${row + 1} число улик ${isEven ? 'чётное (0, 2 или 4)' : 'нечётное (1 или 3)'}`,
      shortText: `Ряд ${row + 1}: ${isEven ? 'чёт' : 'нечёт'}`,
      test: (m) => (POPCOUNT[m & rMask] % 2 === 0) === isEven,
      weight: isHard ? 0.56 : 0.38,
    });
  }

  // 7. Столбцы + чётность (сниженный вес)
  for (let col = 0; col < 4; col++) {
    const cMask = COL_MASKS[col];
    const cnt = POPCOUNT[solutionMask & cMask];
    const isOwn = col === c;
    candidates.push({
      type: 'col_count',
      owner: ownerIdx,
      targets: maskToIndices(cMask).filter((i) => i !== ownerIdx),
      text: isOwn
        ? `Вдоль моей вертикали (ст. ${col + 1}) скрывается ровно ${cnt} ${pluralClue(cnt)}`
        : `В ${col + 1}-м столбце доски найдено ровно ${cnt} ${pluralClue(cnt)}`,
      shortText: `Ст. ${col + 1}: ${cnt}`,
      test: (m) => POPCOUNT[m & cMask] === cnt,
      weight: isOwn ? 0.52 : 0.34,
    });

    const isEven = cnt % 2 === 0;
    candidates.push({
      type: 'col_parity',
      owner: ownerIdx,
      targets: maskToIndices(cMask).filter((i) => i !== ownerIdx),
      text: `В столбце ${col + 1} число улик ${isEven ? 'чётное (0, 2 или 4)' : 'нечётное (1 или 3)'}`,
      shortText: `Ст. ${col + 1}: ${isEven ? 'чёт' : 'нечёт'}`,
      test: (m) => (POPCOUNT[m & cMask] % 2 === 0) === isEven,
      weight: isHard ? 0.56 : 0.38,
    });
  }

  // 8. Квадранты 2×2
  for (const q of QUADRANTS) {
    const cnt = POPCOUNT[solutionMask & q.mask];
    candidates.push({
      type: 'quadrant_count',
      owner: ownerIdx,
      targets: maskToIndices(q.mask).filter((i) => i !== ownerIdx),
      text: pickText(rng, cnt === 0 ? [
        `В ${q.label} (квадрат 2×2) ни одной улики`,
        `Весь блок 2×2 в ${q.label} абсолютно чист`,
      ] : [
        `В ${q.label} (2×2) спрятано ровно ${cnt} ${pluralClue(cnt)}`,
        `Квадрант 2×2 в ${q.label} хранит ${cnt} ${pluralClue(cnt)}`,
        `На участке 2×2 в ${q.label} зафиксировано ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `${q.short}: ${cnt}`,
      test: (m) => POPCOUNT[m & q.mask] === cnt,
      weight: isHard ? 1.4 : 1.12,
    });
  }

  // 9. Прямые соседи (статус и совпадение статуса)
  for (const { dr, dc, label } of [
    { dr: 0, dc: -1, label: 'слева' },
    { dr: 0, dc: 1, label: 'справа' },
    { dr: -1, dc: 0, label: 'сверху' },
    { dr: 1, dc: 0, label: 'снизу' },
  ]) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
      const nIdx = nr * 4 + nc;
      const nVal = getBit(solutionMask, nIdx);
      const oVal = getBit(solutionMask, ownerIdx);
      const same = nVal === oVal;

      candidates.push({
        type: 'direct_neighbor',
        owner: ownerIdx,
        targets: [nIdx],
        text: pickText(rng, [
          `Мой сосед ${label} («${cards[nIdx].name}») — точно ${nVal ? 'Улика' : 'Чист'}`,
          `Проверка показала: карточка ${label} («${cards[nIdx].name}») — ${nVal ? 'Улика' : 'Чист'}`,
          `След ${label} от меня ведёт к «${cards[nIdx].name}»: статус — ${nVal ? 'Улика' : 'Чист'}`,
        ]),
        shortText: `${label}: ${nVal ? 'Улика' : 'Чист'}`,
        test: (m) => getBit(m, nIdx) === nVal,
        weight: isHard ? 0.18 : 0.48,
      });

      candidates.push({
        type: 'same_as_neighbor',
        owner: ownerIdx,
        targets: [nIdx],
        text: pickText(rng, same ? [
          `Я и сосед ${label} («${cards[nIdx].name}») — заодно (один статус)`,
          `У меня и карточки ${label} («${cards[nIdx].name}») одинаковая роль в деле`,
          `Сосед ${label} («${cards[nIdx].name}») разделяет мой статус`,
        ] : [
          `У меня и соседа ${label} («${cards[nIdx].name}») противоположные статусы`,
          `Мы с карточкой ${label} («${cards[nIdx].name}») по разные стороны баррикад`,
          `Если я улика — «${cards[nIdx].name}» (${label}) чист, и наоборот`,
        ]),
        shortText: `${label}: ${same ? 'как я' : 'иначе'}`,
        test: (m) => (getBit(m, nIdx) === getBit(m, ownerIdx)) === same,
        weight: isHard ? 1.24 : 1.12,
      });
    }
  }

  // 10. Сравнение рядов / столбцов (минимальный вес — только как редкая специя)
  for (let r1 = 0; r1 < 4; r1++) {
    for (let r2 = r1 + 1; r2 < 4; r2++) {
      const c1 = POPCOUNT[solutionMask & ROW_MASKS[r1]];
      const c2 = POPCOUNT[solutionMask & ROW_MASKS[r2]];
      const targets = maskToIndices(ROW_MASKS[r1] | ROW_MASKS[r2]).filter((i) => i !== ownerIdx);
      if (c1 === c2) {
        candidates.push({
          type: 'compare_rows', owner: ownerIdx, targets,
          text: `Сводка: в рядах ${r1 + 1} и ${r2 + 1} спрятано одинаковое число улик`,
          shortText: `Ряд ${r1 + 1} = ${r2 + 1}`,
          test: (m) => POPCOUNT[m & ROW_MASKS[r1]] === POPCOUNT[m & ROW_MASKS[r2]],
          weight: 0.35,
        });
      } else {
        const big = c1 > c2 ? r1 : r2;
        const small = c1 > c2 ? r2 : r1;
        candidates.push({
          type: 'compare_rows', owner: ownerIdx, targets,
          text: `В ${big + 1}-м ряду след горячее — там больше улик, чем в ${small + 1}-м`,
          shortText: `Ряд ${big + 1} > ${small + 1}`,
          test: (m) => POPCOUNT[m & ROW_MASKS[big]] > POPCOUNT[m & ROW_MASKS[small]],
          weight: 0.3,
        });
      }
    }
  }

  for (let c1 = 0; c1 < 4; c1++) {
    for (let c2 = c1 + 1; c2 < 4; c2++) {
      const cnt1 = POPCOUNT[solutionMask & COL_MASKS[c1]];
      const cnt2 = POPCOUNT[solutionMask & COL_MASKS[c2]];
      const targets = maskToIndices(COL_MASKS[c1] | COL_MASKS[c2]).filter((i) => i !== ownerIdx);
      if (cnt1 === cnt2) {
        candidates.push({
          type: 'compare_cols', owner: ownerIdx, targets,
          text: `Вертикали #${c1 + 1} и #${c2 + 1} идут вровень по числу зацепок`,
          shortText: `Ст. ${c1 + 1} = ${c2 + 1}`,
          test: (m) => POPCOUNT[m & COL_MASKS[c1]] === POPCOUNT[m & COL_MASKS[c2]],
          weight: 0.35,
        });
      } else {
        const big = cnt1 > cnt2 ? c1 : c2;
        const small = cnt1 > cnt2 ? c2 : c1;
        candidates.push({
          type: 'compare_cols', owner: ownerIdx, targets,
          text: `Столбец ${big + 1} богаче на улики, чем столбец ${small + 1}`,
          shortText: `Ст. ${big + 1} > ${small + 1}`,
          test: (m) => POPCOUNT[m & COL_MASKS[big]] > POPCOUNT[m & COL_MASKS[small]],
          weight: 0.3,
        });
      }
    }
  }

  // 11. Живые детективные показания о связках персонажей и вещдоков (высокий приоритет!)
  const poolTargets = shuffleWithRng(
    Array.from({ length: BASE_CELLS }, (_, i) => i).filter((i) => i !== ownerIdx),
    rng
  );

  for (let i = 0; i + 1 < Math.min(12, poolTargets.length); i += 2) {
    const a = poolTargets[i];
    const b = poolTargets[i + 1];
    const pairMask = (1 << a) | (1 << b);
    const cnt = POPCOUNT[solutionMask & pairMask];
    const aVal = getBit(solutionMask, a);
    const bVal = getBit(solutionMask, b);
    const sameStatus = aVal === bVal;

    candidates.push({
      type: 'pair_count', owner: ownerIdx, targets: [a, b],
      text: cnt === 0
        ? pickText(rng, [
            `Двойное алиби: и «${cards[a].name}», и «${cards[b].name}» полностью чисты`,
            `Экспертиза сняла подозрения с «${cards[a].name}» и «${cards[b].name}» — оба чисты`,
          ])
        : cnt === 2
          ? pickText(rng, [
              `Оба следа ведут прямо в Синдикат: «${cards[a].name}» и «${cards[b].name}» — улики`,
              `Сговор раскрыт: и «${cards[a].name}», и «${cards[b].name}» — настоящие улики`,
            ])
          : pickText(rng, [
              `Один из них врёт под присягой: между «${cards[a].name}» и «${cards[b].name}» ровно одна улика`,
              `Только одна ниточка из пары «${cards[a].name}» / «${cards[b].name}» ведёт к делу`,
              `Свидетель путается: из двоих — «${cards[a].name}» или «${cards[b].name}» — виновен ровно один`,
            ]),
      shortText: cnt === 1 ? 'Пара: 1 улика' : cnt === 2 ? 'Обе: улики' : 'Оба: чисты',
      test: (m) => POPCOUNT[m & pairMask] === cnt,
      weight: cnt === 1 ? (isHard ? 1.68 : 1.48) : (isHard ? 0.35 : 0.55),
    });

    candidates.push({
      type: 'pair_same_diff', owner: ownerIdx, targets: [a, b],
      text: sameStatus
        ? pickText(rng, [
            `Их видели вместе в полночь: у «${cards[a].name}» и «${cards[b].name}» одинаковый статус`,
            `«${cards[a].name}» и «${cards[b].name}» связаны одной нитью — либо обе улики, либо оба чисты`,
            `Тайная связка: судьба «${cards[a].name}» и «${cards[b].name}» в деле совпадает`,
          ])
        : pickText(rng, [
            `«${cards[a].name}» и «${cards[b].name}» по разные стороны: если один — улика, второй точно чист`,
            `Показания противоречат: у «${cards[a].name}» и «${cards[b].name}» противоположные статусы`,
            `«${cards[a].name}» не может разделить участь «${cards[b].name}» — статусы у них разные`,
          ]),
      shortText: sameStatus ? 'Пара: равны' : 'Пара: разн.',
      test: (m) => (getBit(m, a) === getBit(m, b)) === sameStatus,
      weight: isHard ? 1.74 : 1.54,
    });

    if (!aVal || bVal) {
      candidates.push({
        type: 'implication', owner: ownerIdx, targets: [a, b],
        text: pickText(rng, [
          `«${cards[a].name}» покрывает «${cards[b].name}»: если «${cards[a].name}» — улика, то и «${cards[b].name}» улика`,
          `Нить тянется дальше: причастность «${cards[a].name}» автоматически выдаёт «${cards[b].name}»`,
          `Если «${cards[a].name}» замешан в деле, то «${cards[b].name}» точно не может быть чист`,
        ]),
        shortText: `${cards[a].name.slice(0, 4)}→${cards[b].name.slice(0, 4)}`,
        test: (m) => !getBit(m, a) || getBit(m, b),
        weight: isHard ? 1.66 : 1.38,
      });
    }

    if (cnt <= 1) {
      candidates.push({
        type: 'not_both', owner: ownerIdx, targets: [a, b],
        text: pickText(rng, [
          `Перекрёстное алиби: «${cards[a].name}» и «${cards[b].name}» не могут быть уликами одновременно`,
          `Между «${cards[a].name}» и «${cards[b].name}» нет сговора — максимум один из них улика`,
        ]),
        shortText: 'Не оба улики',
        test: (m) => POPCOUNT[m & pairMask] <= 1,
        weight: isHard ? 1.54 : 1.28,
      });
    } else if (cnt >= 1) {
      candidates.push({
        type: 'at_least_one', owner: ownerIdx, targets: [a, b],
        text: pickText(rng, [
          `Кто-то из них блефует: «${cards[a].name}» или «${cards[b].name}» (а может оба) — точно улика`,
          `Зацепка точно среди двоих: хотя бы один из «${cards[a].name}» и «${cards[b].name}» — улика`,
        ]),
        shortText: '≥1 из пары',
        test: (m) => POPCOUNT[m & pairMask] >= 1,
        weight: isHard ? 1.54 : 1.28,
      });
    }
  }

  // 12. Тройки карточек (живые групповые показания!)
  for (let i = 0; i + 2 < Math.min(12, poolTargets.length); i += 3) {
    const a = poolTargets[i];
    const b = poolTargets[i + 1];
    const d = poolTargets[i + 2];
    const triMask = (1 << a) | (1 << b) | (1 << d);
    const cnt = POPCOUNT[solutionMask & triMask];
    if (cnt === 1 || cnt === 2) {
      candidates.push({
        type: 'triplet_count', owner: ownerIdx, targets: [a, b, d],
        text: pickText(rng, [
          `Тайная встреча троих: среди «${cards[a].name}», «${cards[b].name}» и «${cards[d].name}» ровно ${cnt} ${pluralClue(cnt)}`,
          `Досье на «${cards[a].name}», «${cards[b].name}» и «${cards[d].name}»: к делу ведут ровно ${cnt}`,
          `Из троицы «${cards[a].name}», «${cards[b].name}» и «${cards[d].name}» замешаны ровно ${cnt}`,
        ]),
        shortText: `Тройка: ${cnt}`,
        test: (m) => POPCOUNT[m & triMask] === cnt,
        weight: isHard ? 1.78 : 1.56,
      });
    }
  }

  return shuffleWithRng(candidates, rng);
}

/**
 * Генератор 100% логически решаемого 5-го ряда «Подкрепление Синдиката» (индексы 16..19).
 * 4-битная маска (16 вариантов) гарантирует мгновенный расчёт и 0 софтлоков!
 */
function buildExpansionRow(expCards, expMask, rng) {
  const startLocal = Math.floor(rng() * 4);
  const startBit = getBit(expMask, startLocal);

  let validMasks = [];
  for (let m = 0; m < 16; m++) {
    if (getBit(m, startLocal) === startBit) validMasks.push(m);
  }

  const clues = [null, null, null, null];
  const known = new Set([startLocal]);

  const buildLocalCandidates = (ownerLocal) => {
    const ownerGlobal = 16 + ownerLocal;
    const cands = [];
    // A. Количество улик в 5-м ряду
    const rowCnt = POPCOUNT[expMask];
    cands.push({
      type: 'exp_row_count',
      owner: ownerGlobal,
      targets: [16, 17, 18, 19].filter((i) => i !== ownerGlobal),
      text: `В 5-м ряду подкрепления ровно ${rowCnt} ${pluralClue(rowCnt)}`,
      shortText: `Ряд 5: ${rowCnt}`,
      test4: (m) => POPCOUNT[m] === rowCnt,
      weight: 1.3,
    });
    // B. Прямые соседи в 5-м ряду (слева/справа)
    for (const d of [-1, 1]) {
      const nb = ownerLocal + d;
      if (nb >= 0 && nb < 4) {
        const label = d === -1 ? 'слева' : 'справа';
        const same = getBit(expMask, nb) === getBit(expMask, ownerLocal);
        cands.push({
          type: 'exp_same_neighbor',
          owner: ownerGlobal,
          targets: [16 + nb],
          text: same
            ? `Я и сосед ${label} (${expCards[nb].name}) — одного статуса`
            : `У меня и соседа ${label} (${expCards[nb].name}) разные статусы`,
          shortText: `${label}: ${same ? 'как я' : 'иначе'}`,
          test4: (m) => (getBit(m, nb) === getBit(m, ownerLocal)) === same,
          weight: 1.2,
        });
      }
    }
    // C. Пары в 5-м ряду
    for (let a = 0; a < 4; a++) {
      for (let b = a + 1; b < 4; b++) {
        if (a === ownerLocal || b === ownerLocal) continue;
        const pMask = (1 << a) | (1 << b);
        const cnt = POPCOUNT[expMask & pMask];
        cands.push({
          type: 'exp_pair',
          owner: ownerGlobal,
          targets: [16 + a, 16 + b],
          text: cnt === 0
            ? `${expCards[a].name} и ${expCards[b].name} — оба чисты`
            : cnt === 2
              ? `${expCards[a].name} и ${expCards[b].name} — обе улики`
              : `Среди «${expCards[a].name}» и «${expCards[b].name}» ровно 1 улика`,
          shortText: cnt === 1 ? 'Пара: 1 улика' : cnt === 2 ? 'Обе: улики' : 'Оба: чисты',
          test4: (m) => POPCOUNT[m & pMask] === cnt,
          weight: 1.15,
        });
      }
    }
    // D. Прямой факт как страховка
    for (let t = 0; t < 4; t++) {
      if (t === ownerLocal) continue;
      const val = getBit(expMask, t);
      cands.push({
        type: 'exp_fact',
        owner: ownerGlobal,
        targets: [16 + t],
        text: `В 5-м ряду «${expCards[t].name}» — точно ${val ? 'Улика' : 'Чист'}`,
        shortText: `${expCards[t].name}: ${val ? 'Улика' : 'Чист'}`,
        test4: (m) => getBit(m, t) === val,
        weight: 0.75,
      });
    }
    return shuffleWithRng(cands, rng);
  };

  let guard = 0;
  while (known.size < 4 && guard < 12) {
    guard++;
    const owners = Array.from(known).filter((i) => clues[i] === null);
    if (owners.length === 0) break;
    let best = null;
    let bestScore = -Infinity;
    for (const ow of owners) {
      for (const cand of buildLocalCandidates(ow)) {
        const nextMasks = validMasks.filter((m) => cand.test4(m));
        if (nextMasks.length === 0 || nextMasks.length === validMasks.length) continue;
        const { allOnes, allZeros } = computeForcedFromMasks(nextMasks, 4);
        const forced = allOnes | allZeros;
        let newly = 0;
        for (let b = 0; b < 4; b++) if (!known.has(b) && ((forced >> b) & 1)) newly++;
        if (owners.length === 1 && newly === 0) continue;
        const sc = cand.weight * 10 + newly * 30 + rng() * 5;
        if (sc > bestScore) {
          bestScore = sc;
          best = { ow, cand, nextMasks, forced };
        }
      }
    }
    if (!best) break;
    clues[best.ow] = best.cand;
    validMasks = best.nextMasks;
    for (let b = 0; b < 4; b++) if ((best.forced >> b) & 1) known.add(b);
  }

  for (let i = 0; i < 4; i++) {
    if (!clues[i]) {
      const cands = buildLocalCandidates(i);
      clues[i] = cands[0];
    }
  }

  return {
    startCell: 16 + startLocal,
    clues,
  };
}

function buildMastermindTraits(mastermindIdx, suspectEvidenceIndices, solutionMask, cards, rng) {
  const mm = cards[mastermindIdx];
  const pool = [];

  const mmN8 = POPCOUNT[solutionMask & NEIGHBORS_8[mastermindIdx]];
  pool.push({
    id: 'n8',
    text: `Вокруг Главаря ровно ${mmN8} ${pluralClue(mmN8)}`,
    test: (idx) => POPCOUNT[solutionMask & NEIGHBORS_8[idx]] === mmN8,
  });

  const mmN4 = POPCOUNT[solutionMask & NEIGHBORS_4[mastermindIdx]];
  pool.push({
    id: 'n4',
    text: `Среди прямых соседей Главаря ${mmN4} ${pluralClue(mmN4)}`,
    test: (idx) => POPCOUNT[solutionMask & NEIGHBORS_4[idx]] === mmN4,
  });

  const adjItems = maskToIndices(NEIGHBORS_8[mastermindIdx]).filter((i) => cards[i].kind === 'item');
  for (const itemIdx of shuffleWithRng(adjItems, rng).slice(0, 2)) {
    pool.push({
      id: `adj_item_${itemIdx}`,
      text: `Главарь граничит с вещдоком «${cards[itemIdx].name}»`,
      test: (idx) => ((NEIGHBORS_8[idx] >> itemIdx) & 1) === 1,
    });
  }

  const isCenter = ((CENTER_MASK >> mastermindIdx) & 1) === 1;
  pool.push({
    id: 'zone',
    text: isCenter ? 'Главарь скрывается в центре стола' : 'Главарь находится у края стола',
    test: (idx) => (((CENTER_MASK >> idx) & 1) === 1) === isCenter,
  });

  const mmRowCnt = POPCOUNT[solutionMask & ROW_MASKS[mm.row]];
  pool.push({
    id: 'row_cnt',
    text: `В ряду Главаря ровно ${mmRowCnt} ${pluralClue(mmRowCnt)}`,
    test: (idx) => POPCOUNT[solutionMask & ROW_MASKS[cards[idx].row]] === mmRowCnt,
  });

  const mmColCnt = POPCOUNT[solutionMask & COL_MASKS[mm.col]];
  pool.push({
    id: 'col_cnt',
    text: `В столбце Главаря ровно ${mmColCnt} ${pluralClue(mmColCnt)}`,
    test: (idx) => POPCOUNT[solutionMask & COL_MASKS[cards[idx].col]] === mmColCnt,
  });

  pool.push({ id: 'row_exact', text: `Главарь находится в ряду ${mm.row + 1}`, test: (idx) => cards[idx].row === mm.row, fallback: true });
  pool.push({ id: 'col_exact', text: `Главарь находится в столбце ${mm.col + 1}`, test: (idx) => cards[idx].col === mm.col, fallback: true });

  const ordered = [
    ...shuffleWithRng(pool.filter((t) => !t.fallback), rng),
    ...shuffleWithRng(pool.filter((t) => t.fallback), rng),
  ];

  const chosen = [];
  let remaining = suspectEvidenceIndices.slice();

  for (const trait of ordered) {
    if (remaining.length <= 1) break;
    const filtered = remaining.filter((idx) => trait.test(idx));
    if (filtered.length < remaining.length && filtered.includes(mastermindIdx)) {
      chosen.push(trait.text);
      remaining = filtered;
    }
  }

  if (remaining.length > 1) {
    const rowText = `Главарь находится в ряду ${mm.row + 1}`;
    if (!chosen.includes(rowText)) {
      chosen.push(rowText);
      remaining = remaining.filter((idx) => cards[idx].row === mm.row);
    }
  }
  if (remaining.length > 1) {
    const colText = `Главарь находится в столбце ${mm.col + 1}`;
    if (!chosen.includes(colText)) {
      chosen.push(colText);
    }
  }
  if (chosen.length === 1) {
    const extra = ordered.find((t) => !t.fallback && !chosen.includes(t.text));
    if (extra) chosen.push(extra.text);
  }
  return chosen;
}

/**
 * Генерирует 100% логически решаемое сюжетное дело (4×4 или 4×4 -> 4×5 с динамическим Подкреплением!)
 */
export function generatePuzzle(caseNumber, mode = 'daily', difficulty = 'standard', opts = {}) {
  const isHard = difficulty === 'hard';
  const modeSalt = mode === 'night' ? 0x51A7B3C9 : mode === 'campaign' ? 0x7F4A7C15 : 0x9E3779B9;
  const variantSalt = opts.variantSeed ? Math.imul(opts.variantSeed, 0x45D9F3B) : 0;
  const baseSeed = (Math.imul(caseNumber, 2654435761) ^ modeSalt ^ variantSalt) >>> 0;
  const rng = mulberry32(baseSeed);

  // Определяем, будет ли динамическое событие «Подкрепление Синдиката» (5-й ряд на 8-й карте!)
  const hasExpansion =
    typeof opts.expand === 'boolean'
      ? opts.expand
      : mode === 'daily' && caseNumber % 3 === 0;

  const scenario = opts.customScenario || buildScenario(caseNumber, mode);

  // Выбираем сбалансированный набор карточек из пула 40 гравюр (9 подозреваемых + 7 вещдоков на 4×4 + 4 карточки на 5-й ряд)
  const allSuspects = shuffleWithRng(CHARACTERS.filter((c) => c.kind === 'suspect'), rng);
  const allItems = shuffleWithRng(CHARACTERS.filter((c) => c.kind === 'item'), rng);
  const baseChars = shuffleWithRng([...allSuspects.slice(0, 9), ...allItems.slice(0, 7)], rng);
  const expRawChars = shuffleWithRng([...allSuspects.slice(9, 11), ...allItems.slice(7, 9)], rng);

  const totalBaseEvidence = 6 + Math.floor(rng() * 3); // 6, 7 или 8 улик в базе 4×4

  let solutionMask = 0;
  let suspectEvidenceIndices = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    const indices = shuffleWithRng(Array.from({ length: BASE_CELLS }, (_, i) => i), rng);
    let mask = 0;
    const susp = [];
    for (let i = 0; i < totalBaseEvidence; i++) {
      const idx = indices[i];
      mask |= 1 << idx;
      if (baseChars[idx].kind === 'suspect') susp.push(idx);
    }
    if (susp.length >= 3 && susp.length <= 5) {
      solutionMask = mask;
      suspectEvidenceIndices = susp;
      break;
    }
  }

  if (solutionMask === 0) {
    const indices = shuffleWithRng(Array.from({ length: BASE_CELLS }, (_, i) => i), rng);
    for (let i = 0; i < totalBaseEvidence; i++) {
      solutionMask |= 1 << indices[i];
      if (baseChars[indices[i]].kind === 'suspect') suspectEvidenceIndices.push(indices[i]);
    }
  }

  const mastermindIndex = suspectEvidenceIndices[Math.floor(rng() * suspectEvidenceIndices.length)];

  const cards = baseChars.map((ch, idx) => ({
    index: idx,
    row: Math.floor(idx / GRID_COLS),
    col: idx % GRID_COLS,
    id: ch.id,
    name: ch.name,
    kind: ch.kind,
    isEvidence: getBit(solutionMask, idx),
    isMastermind: idx === mastermindIndex,
    isExpansion: false,
  }));

  const mastermindTraits = buildMastermindTraits(mastermindIndex, suspectEvidenceIndices, solutionMask, cards, rng);

  const startPool = Array.from({ length: BASE_CELLS }, (_, i) => i).filter((i) => i !== mastermindIndex);
  const startCell = startPool[Math.floor(rng() * startPool.length)];
  const clueRng = isHard ? mulberry32(baseSeed ^ 0xA5A5F00D) : rng;

  const startBit = getBit(solutionMask, startCell);
  let validMasks = [];
  for (let m = 0; m < ALL_MASKS_COUNT; m++) {
    if (getBit(m, startCell) === startBit) validMasks.push(m);
  }

  const clues = new Array(BASE_CELLS).fill(null);
  const usedTexts = new Set();
  const typeCounts = new Map();
  const knownSet = new Set([startCell]);

  let safetyCounter = 0;
  while (knownSet.size < BASE_CELLS && safetyCounter < 45) {
    safetyCounter++;
    const ownersWithoutClue = Array.from(knownSet).filter((idx) => clues[idx] === null);
    if (ownersWithoutClue.length === 0) break;

    const mustUnlockNow = ownersWithoutClue.length === 1;
    let bestChoice = null;
    let bestScore = -Infinity;

    for (const ownerIdx of ownersWithoutClue) {
      const candidates = buildCandidateClues(ownerIdx, solutionMask, cards, clueRng, isHard);
      for (const cand of candidates) {
        if (usedTexts.has(cand.text)) continue;
        const nextMasks = [];
        for (let i = 0; i < validMasks.length; i++) {
          if (cand.test(validMasks[i])) nextMasks.push(validMasks[i]);
        }
        if (nextMasks.length === 0 || nextMasks.length === validMasks.length) continue;

        const { allOnes, allZeros } = computeForcedFromMasks(nextMasks);
        const forcedBits = allOnes | allZeros;
        let newlyDeducible = 0;
        for (let bit = 0; bit < BASE_CELLS; bit++) {
          if (!knownSet.has(bit) && ((forcedBits >> bit) & 1)) newlyDeducible++;
        }
        if (mustUnlockNow && newlyDeducible === 0) continue;

        const repeatCount = typeCounts.get(cand.type) || 0;
        let score = cand.weight * 12 - repeatCount * 16;
        if (isHard) {
          if (newlyDeducible === 1) score += 64;
          else if (newlyDeducible === 2) score += 50;
          else if (newlyDeducible > 2) score += 24 - newlyDeducible * 3;
          else score += (1 - nextMasks.length / validMasks.length) * 30;
        } else {
          if (newlyDeducible >= 1 && newlyDeducible <= 3) score += 58 - Math.abs(newlyDeducible - 2) * 8;
          else if (newlyDeducible > 3) score += 32 - newlyDeducible * 2;
          else score += (1 - nextMasks.length / validMasks.length) * 22;
        }
        score += clueRng() * 7;
        if (score > bestScore) {
          bestScore = score;
          bestChoice = { ownerIdx, cand, nextMasks, forcedBits };
        }
      }
    }

    if (!bestChoice) {
      const ownerIdx = ownersWithoutClue[0];
      const unknownCells = Array.from({ length: BASE_CELLS }, (_, i) => i).filter((i) => !knownSet.has(i));
      const targetIdx = unknownCells[Math.floor(clueRng() * unknownCells.length)];
      const tVal = getBit(solutionMask, targetIdx);
      const cand = {
        type: 'named_fact', owner: ownerIdx, targets: [targetIdx],
        text: `По закрытому досье, «${cards[targetIdx].name}» — точно ${tVal ? 'Улика' : 'Чист'}`,
        shortText: `${cards[targetIdx].name}: ${tVal ? 'Улика' : 'Чист'}`,
        test: (m) => getBit(m, targetIdx) === tVal,
      };
      const nextMasks = validMasks.filter((m) => cand.test(m));
      const { allOnes, allZeros } = computeForcedFromMasks(nextMasks);
      bestChoice = { ownerIdx, cand, nextMasks, forcedBits: allOnes | allZeros };
    }

    clues[bestChoice.ownerIdx] = {
      type: bestChoice.cand.type,
      owner: bestChoice.ownerIdx,
      targets: bestChoice.cand.targets || [],
      text: bestChoice.cand.text,
      shortText: bestChoice.cand.shortText,
      test: bestChoice.cand.test,
    };
    usedTexts.add(bestChoice.cand.text);
    typeCounts.set(bestChoice.cand.type, (typeCounts.get(bestChoice.cand.type) || 0) + 1);
    validMasks = bestChoice.nextMasks;
    for (let bit = 0; bit < BASE_CELLS; bit++) {
      if ((bestChoice.forcedBits >> bit) & 1) knownSet.add(bit);
    }
  }

  for (let idx = 0; idx < BASE_CELLS; idx++) {
    if (clues[idx] !== null) continue;
    const candidates = buildCandidateClues(idx, solutionMask, cards, clueRng, isHard);
    const chosen =
      candidates.find((c) => !usedTexts.has(c.text) && (typeCounts.get(c.type) || 0) === 0) ||
      candidates.find((c) => !usedTexts.has(c.text)) ||
      candidates[0];
    clues[idx] = {
      type: chosen.type, owner: idx, targets: chosen.targets || [],
      text: chosen.text, shortText: chosen.shortText, test: chosen.test,
    };
    usedTexts.add(chosen.text);
    typeCounts.set(chosen.type, (typeCounts.get(chosen.type) || 0) + 1);
  }

  // Формируем 5-й ряд Подкрепления (индексы 16..19), если дело с расширением
  let expansionMask = 0;
  let expansionStartCell = null;
  let totalEvidence = totalBaseEvidence;

  if (hasExpansion) {
    const expEvidenceCount = 1 + Math.floor(rng() * 2); // 1 или 2 улики в 5-м ряду
    const expPick = shuffleWithRng([0, 1, 2, 3], rng).slice(0, expEvidenceCount);
    for (const p of expPick) expansionMask |= 1 << p;
    totalEvidence += expEvidenceCount;

    const expCards = expRawChars.map((ch, localIdx) => ({
      index: 16 + localIdx,
      row: 4,
      col: localIdx,
      id: ch.id,
      name: ch.name,
      kind: ch.kind,
      isEvidence: getBit(expansionMask, localIdx),
      isMastermind: false,
      isExpansion: true,
    }));

    const expData = buildExpansionRow(expCards, expansionMask, rng);
    expansionStartCell = expData.startCell;
    cards.push(...expCards);
    clues.push(...expData.clues);
  }

  return {
    caseNumber,
    mode,
    difficulty,
    scenario,
    solutionMask,
    expansionMask,
    hasExpansion,
    expansionStartCell,
    expansionTriggerAt: 8, // Срабатывает на 8-й открытой карточке!
    totalEvidence,
    totalBaseEvidence,
    startCell,
    mastermindIndex,
    suspectEvidenceIndices,
    mastermindTraits,
    cards,
    clues,
  };
}

/**
 * Вычисляет все логически доказуемые клетки (как в базовой сетке 4×4, так и в 5-м ряду 4×5 при расширении).
 */
export function getDeducibleCells(revealedSet, clues, solutionMask, expansionActive = false, expansionMask = 0) {
  const deducible = new Set();

  // 1. Базовая сетка 0..15 (16-bit bitmask)
  let knownMask = 0;
  let knownValues = 0;
  const activeClues = [];
  for (const idx of revealedSet) {
    if (idx >= BASE_CELLS) continue;
    knownMask |= 1 << idx;
    if (getBit(solutionMask, idx)) knownValues |= 1 << idx;
    if (clues[idx] && typeof clues[idx].test === 'function') {
      activeClues.push(clues[idx].test);
    }
  }

  const valid = [];
  for (let m = 0; m < ALL_MASKS_COUNT; m++) {
    if ((m & knownMask) !== knownValues) continue;
    let ok = true;
    for (let j = 0; j < activeClues.length; j++) {
      if (!activeClues[j](m)) { ok = false; break; }
    }
    if (ok) valid.push(m);
  }

  const { allOnes, allZeros } = computeForcedFromMasks(valid, BASE_CELLS);
  const forcedBits = allOnes | allZeros;
  for (let i = 0; i < BASE_CELLS; i++) {
    if (!revealedSet.has(i) && ((forcedBits >> i) & 1)) deducible.add(i);
  }

  // 2. 5-й ряд Подкрепления 16..19 (4-bit bitmask)
  if (expansionActive) {
    let kMask4 = 0;
    let kVal4 = 0;
    const active4 = [];
    for (const idx of revealedSet) {
      if (idx < 16 || idx >= 20) continue;
      const local = idx - 16;
      kMask4 |= 1 << local;
      if (getBit(expansionMask, local)) kVal4 |= 1 << local;
      if (clues[idx] && typeof clues[idx].test4 === 'function') {
        active4.push(clues[idx].test4);
      }
    }
    const valid4 = [];
    for (let m = 0; m < 16; m++) {
      if ((m & kMask4) !== kVal4) continue;
      let ok = true;
      for (let j = 0; j < active4.length; j++) {
        if (!active4[j](m)) { ok = false; break; }
      }
      if (ok) valid4.push(m);
    }
    const f4 = computeForcedFromMasks(valid4, 4);
    const forced4 = f4.allOnes | f4.allZeros;
    for (let b = 0; b < 4; b++) {
      const globalIdx = 16 + b;
      if (!revealedSet.has(globalIdx) && ((forced4 >> b) & 1)) deducible.add(globalIdx);
    }
  }

  return deducible;
}

export function getHintCell(revealedSet, clues, solutionMask, expansionActive = false, expansionMask = 0) {
  const deducible = getDeducibleCells(revealedSet, clues, solutionMask, expansionActive, expansionMask);
  if (deducible.size === 0) return null;

  const list = Array.from(deducible);
  let chosen = list[0];
  for (const idx of list) {
    if (idx < BASE_CELLS) {
      const nMask = NEIGHBORS_8[idx];
      for (const rev of revealedSet) {
        if (rev < BASE_CELLS && ((nMask >> rev) & 1)) {
          chosen = idx;
          break;
        }
      }
      if (chosen === idx) break;
    }
  }

  const contributingClues = [];
  for (const rev of revealedSet) {
    if (!clues[rev]) continue;
    const reducedClues = clues.slice();
    reducedClues[rev] = null;
    const reducedDeducible = getDeducibleCells(revealedSet, reducedClues, solutionMask, expansionActive, expansionMask);
    if (!reducedDeducible.has(chosen)) {
      contributingClues.push(rev);
    }
  }

  const isEv = chosen < BASE_CELLS ? getBit(solutionMask, chosen) : getBit(expansionMask, chosen - 16);
  return {
    index: chosen,
    isEvidence: isEv,
    contributingClues,
  };
}
