// js/crossword.js
// Генератор ежедневного детективно-эрудиционного сканворда («Кроссворд дня»).
// Каждый день генерирует уникальный связный пересекающийся кроссворд из 15–25 слов
// с вопросами разной сложности (лёгкие и сложные) и сохранением прогресса.

import { mulberry32 } from './puzzleEngine.js';

// Словарь: 110+ слов разной сложности (лёгкие + средние + сложные) в детективной и классической тематике
const CROSSWORD_DICT = [
  // Лёгкие (3–6 букв)
  { word: 'УЛИКА', clue: 'Предмет или след, изобличающий преступника', diff: 1 },
  { word: 'АЛИБИ', clue: 'Доказательство отсутствия на месте преступления', diff: 1 },
  { word: 'ОРДЕР', clue: 'Официальный документ на арест или обыск', diff: 1 },
  { word: 'ДОСЬЕ', clue: 'Папка с собранными сведениями о фигуранте', diff: 1 },
  { word: 'АРХИВ', clue: 'Хранилище старых бумаг и закрытых дел', diff: 1 },
  { word: 'СЫЩИК', clue: 'Частный или полицейский детектив', diff: 1 },
  { word: 'ШПИОН', clue: 'Тайный агент, похищающий секреты', diff: 1 },
  { word: 'МОТИВ', clue: 'Причина, толкнувшая на преступление', diff: 1 },
  { word: 'ЗАМОК', clue: 'Запорный механизм, который вскрывают отмычкой', diff: 1 },
  { word: 'КЛЮЧ', clue: 'Металлический инструмент для отпирания двери', diff: 1 },
  { word: 'СЕЙФ', clue: 'Несгораемый шкаф для ценностей и бумаг', diff: 1 },
  { word: 'ЛУПА', clue: 'Увеличительное стекло криминалиста', diff: 1 },
  { word: 'СЛЕД', clue: 'Отпечаток ботинка на мокрой земле', diff: 1 },
  { word: 'ТАЙНА', clue: 'То, что тщательно скрывают от посторонних', diff: 1 },
  { word: 'ШИФР', clue: 'Система условных знаков для тайной переписки', diff: 1 },
  { word: 'ВЗЛОМ', clue: 'Незаконное проникновение в хранилище', diff: 1 },
  { word: 'АГЕНТ', clue: 'Сотрудник разведки под прикрытием', diff: 1 },
  { word: 'ПОИСК', clue: 'Розыск пропавших вещей или людей', diff: 1 },
  { word: 'ОБЫСК', clue: 'Официальный осмотр помещения в поисках вещдоков', diff: 1 },
  { word: 'АРЕСТ', clue: 'Задержание подозреваемого под стражу', diff: 1 },
  { word: 'СУДЬЯ', clue: 'Должностное лицо, выносящее приговор', diff: 1 },
  { word: 'ЧАСЫ', clue: 'Прибор, остановившийся в момент преступления', diff: 1 },
  { word: 'СВЕЧА', clue: 'Источник пламени на старинном столе', diff: 1 },
  { word: 'БИЛЕТ', clue: 'Пропуск на ночной экспресс или в театр', diff: 1 },
  { word: 'ВАГОН', clue: 'Часть железнодорожного состава', diff: 1 },
  { word: 'БАРОН', clue: 'Дворянский титул аристократа', diff: 1 },
  { word: 'ВДОВА', clue: 'Женщина, потерявшая супруга', diff: 1 },
  { word: 'ВРАЧ', clue: 'Специалист, осматривающий потерпевшего', diff: 1 },
  { word: 'БАНК', clue: 'Учреждение с ячейками и золотым запасом', diff: 1 },
  { word: 'ПОРТ', clue: 'Гавань, куда приходят ночные суда', diff: 1 },
  { word: 'МАЯК', clue: 'Башня с прожектором на морском берегу', diff: 1 },
  { word: 'НОЧЬ', clue: 'Любимое время суток для тайных встреч', diff: 1 },
  { word: 'ТЕАТР', clue: 'Место с ложами, сценой и кулисами', diff: 1 },
  { word: 'КАРТА', clue: 'Схема местности или игральный лист', diff: 1 },
  { word: 'ПЕРО', clue: 'Письменная принадлежность с чернилами', diff: 1 },
  { word: 'КОД', clue: 'Цифровая комбинация от тайника', diff: 1 },
  { word: 'ЯД', clue: 'Отравляющее вещество в бокале', diff: 1 },
  { word: 'ВОР', clue: 'Тот, кто совершил тайное хищение', diff: 1 },
  { word: 'ЗАЛ', clue: 'Просторная комната в особняке или клубе', diff: 1 },
  { word: 'СЧЕТ', clue: 'Банковская запись о хранимых средствах', diff: 1 },

  // Средние (5–8 букв)
  { word: 'СГОВОР', clue: 'Тайное соглашение сообщников о преступлении', diff: 2 },
  { word: 'ДОПРОС', clue: 'Официальная беседа следователя с подозреваемым', diff: 2 },
  { word: 'ПОДЛОГ', clue: 'Подмена подлинного документа фальшивкой', diff: 2 },
  { word: 'ПЕЧАТЬ', clue: 'Сургучный оттиск на секретном конверте', diff: 2 },
  { word: 'КОМПАС', clue: 'Прибор штурмана, указывающий на север', diff: 2 },
  { word: 'ФЛАКОН', clue: 'Маленький стеклянный сосуд для духов или яда', diff: 2 },
  { word: 'КАМЕРА', clue: 'Фотоаппарат или помещение под замком', diff: 2 },
  { word: 'СЕКРЕТ', clue: 'Сведение, не подлежащее разглашению', diff: 2 },
  { word: 'ПАРОЛЬ', clue: 'Условное слово для входа в закрытый клуб', diff: 2 },
  { word: 'КУРЬЕР', clue: 'Доставщик срочных пакетов и депеш', diff: 2 },
  { word: 'БАНКИР', clue: 'Владелец крупного финансового дома', diff: 2 },
  { word: 'ШУЛЕР', clue: 'Мошенник в карточной игре', diff: 2 },
  { word: 'ПЕРРОН', clue: 'Платформа вокзала в ночном тумане', diff: 2 },
  { word: 'ТАЙНИК', clue: 'Потайная ниша за картиной или в стене', diff: 2 },
  { word: 'ПЛЕНКА', clue: 'Фотографическая лента с негативами', diff: 2 },
  { word: 'СИГАРА', clue: 'Табачный свёрток, оставивший пепел на ковре', diff: 2 },
  { word: 'ФОНАРЬ', clue: 'Переносной светильник для ночного обхода', diff: 2 },
  { word: 'ПИСЬМО', clue: 'Запечатанное послание в конверте', diff: 2 },
  { word: 'СУРГУЧ', clue: 'Плавящаяся смола для опечатывания писем', diff: 2 },
  { word: 'ШАНТАЖ', clue: 'Вымогательство под угрозой огласки', diff: 2 },
  { word: 'ЗАСАДА', clue: 'Скрытая ловушка на пути преступника', diff: 2 },
  { word: 'БАРМЕН', clue: 'Человек за стойкой, знающий все сплетни', diff: 2 },
  { word: 'ЮВЕЛИР', clue: 'Мастер по драгоценным камням и оправам', diff: 2 },
  { word: 'ШТУРМАН', clue: 'Специалист по прокладке курса корабля', diff: 2 },
  { word: 'КАПИТАН', clue: 'Командир морского судна', diff: 2 },
  { word: 'ЗЕРКАЛО', clue: 'Отражающая поверхность в гримёрной', diff: 2 },
  { word: 'ДНЕВНИК', clue: 'Личная тетрадь с тайными записями по датам', diff: 2 },
  { word: 'АУКЦИОН', clue: 'Публичные торги антиквариатом и картинами', diff: 2 },
  { word: 'ПОСОЛ', clue: 'Высший дипломатический представитель', diff: 2 },
  { word: 'КОНВЕРТ', clue: 'Бумажная оболочка для депеши', diff: 2 },
  { word: 'ВЕКСЕЛЬ', clue: 'Ценная долговая бумага, объект подделки', diff: 2 },
  { word: 'ПОДМЕНА', clue: 'Тайная замена оригинала искусной копией', diff: 2 },
  { word: 'ОСОБНЯК', clue: 'Богатый отдельный дом на холме', diff: 2 },
  { word: 'ЛОМБАРД', clue: 'Лавка, где принимают ценности под залог', diff: 2 },
  { word: 'КОРИДОР', clue: 'Длинный проход между номерами отеля', diff: 2 },
  { word: 'ПЕРСТЕНЬ', clue: 'Массивное кольцо с фамильным гербом', diff: 2 },
  { word: 'ОТМЫЧКА', clue: 'Приспособление медвежатника для замков', diff: 2 },
  { word: 'ПОЧЕРК', clue: 'Индивидуальная манера письма на бланке', diff: 2 },
  { word: 'ГИЛЬЗА', clue: 'Металлическая оболочка стреляного патрона', diff: 2 },
  { word: 'ДЕПЕША', clue: 'Срочное дипломатическое донесение', diff: 2 },

  // Сложные (6–10 букв, эрудиция + криминалистика)
  { word: 'ДЕДУКЦИЯ', clue: 'Метод логического вывода от общего к частному', diff: 3 },
  { word: 'СИНДИКАТ', clue: 'Тайное преступное объединение с жёсткой иерархией', diff: 3 },
  { word: 'ДИПЛОМАТ', clue: 'Чиновник ведомства иностранных дел или строгий чемоданчик', diff: 3 },
  { word: 'ИНСПЕКТОР', clue: 'Старший полицейский чин, ведущий сложные дела', diff: 3 },
  { word: 'КОМИССАР', clue: 'Высокое звание руководителя уголовного сыска', diff: 3 },
  { word: 'СВИДЕТЕЛЬ', clue: 'Очевидец событий, дающий показания', diff: 3 },
  { word: 'РЕВОЛЬВЕР', clue: 'Короткоствольное оружие с вращающимся барабаном', diff: 3 },
  { word: 'ПОРТСИГАР', clue: 'Плоский металлический футляр для папирос', diff: 3 },
  { word: 'АНАГРАММА', clue: 'Слово, зашифрованное перестановкой его букв', diff: 3 },
  { word: 'МЕДАЛЬОН', clue: 'Раскрывающийся кулон с портретом или шифром', diff: 3 },
  { word: 'СЕКСТАНТ', clue: 'Навигационный прибор для измерения высоты светил', diff: 3 },
  { word: 'АПТЕКАРЬ', clue: 'Знаток снадобий, настоек и редких ядов', diff: 3 },
  { word: 'ДВОРЕЦКИЙ', clue: 'Старший слуга, хранитель ключей поместья', diff: 3 },
  { word: 'НОТАРИУС', clue: 'Юрист, заверяющий завещания и сделки', diff: 3 },
  { word: 'ПРОТОКОЛ', clue: 'Официальная письменная фиксация допроса', diff: 3 },
  { word: 'ВЕРДИКТ', clue: 'Окончательное решение присяжных или следователя', diff: 3 },
  { word: 'САБОТАЖ', clue: 'Умышленное выведение из строя механизма или операции', diff: 3 },
  { word: 'ПЕРЕХВАТ', clue: 'Тайное получение чужого радиосообщения или почты', diff: 3 },
  { word: 'КОМПРОМАТ', clue: 'Сведения, способные погубить репутацию', diff: 3 },
  { word: 'ФАЛЬШИВКА', clue: 'Искусно подделанный документ или купюра', diff: 3 },
  { word: 'КРИПТОГРАММА', clue: 'Текст, полностью скрытый сложным шифром', diff: 3 },
  { word: 'ХРОНОМЕТР', clue: 'Особо точные часы для навигации и тайминга', diff: 3 },
  { word: 'ГРАФОЛОГ', clue: 'Эксперт, определяющий подлинность почерка', diff: 3 },
  { word: 'КОНТРАБАНДА', clue: 'Тайный провоз товаров мимо таможни', diff: 3 },
  { word: 'РАСПИСКА', clue: 'Документ, подтверждающий получение долга', diff: 3 },
  { word: 'ТЕЛЕГРАФ', clue: 'Аппарат для передачи депеш азбукой Морзе', diff: 3 },
  { word: 'ЭКСПРЕСС', clue: 'Скорый поезд дальнего следования', diff: 3 },
  { word: 'ГАЛЕРЕЯ', clue: 'Выставочный зал, откуда похищают шедевры', diff: 3 },
  { word: 'ИНСАЙДЕР', clue: 'Свой человек, сливающий закрытые сведения', diff: 3 },
  { word: 'РЕПОРТЕР', clue: 'Журналист, охотящийся за сенсацией', diff: 3 },
  { word: 'НАРУЧНИКИ', clue: 'Стальные браслеты для задержанного Главаря', diff: 3 },
  { word: 'МАШИНКА', clue: 'Механическое устройство с клавишами для печати досье', diff: 3 },
  { word: 'ПАРТИТУРА', clue: 'Нотная запись, в которую прячут микрофильм', diff: 3 },
  { word: 'МИКРОФИЛЬМ', clue: 'Миниатюрный снимок секретных чертежей', diff: 3 },
  { word: 'ЭКСПЕРТИЗА', clue: 'Лабораторное исследование вещественных доказательств', diff: 3 },
];

const GRID_SIZE = 13; // Компактная плотная сетка, чтобы помещаться на экране БЕЗ скроллов!

function canPlaceWord(grid, word, row, col, dir) {
  const dr = dir === 'V' ? 1 : 0;
  const dc = dir === 'H' ? 1 : 0;
  const len = word.length;

  if (row < 0 || col < 0 || row + dr * (len - 1) >= GRID_SIZE || col + dc * (len - 1) >= GRID_SIZE) {
    return { ok: false, intersections: 0 };
  }

  // Клетка прямо перед словом и сразу после слова должны быть пустыми
  const beforeR = row - dr;
  const beforeC = col - dc;
  const afterR = row + dr * len;
  const afterC = col + dc * len;
  if (beforeR >= 0 && beforeC >= 0 && grid[beforeR][beforeC]) return { ok: false, intersections: 0 };
  if (afterR < GRID_SIZE && afterC < GRID_SIZE && grid[afterR][afterC]) return { ok: false, intersections: 0 };

  let intersections = 0;
  for (let i = 0; i < len; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const existing = grid[r][c];

    if (existing) {
      if (existing !== word[i]) return { ok: false, intersections: 0 };
      intersections += 1;
    } else {
      // Если клетка пуста, перпендикулярные соседи тоже должны быть пустыми,
      // чтобы не склеивать два параллельных слова в невалидный мусор!
      const p1r = r + (dir === 'H' ? -1 : 0);
      const p1c = c + (dir === 'H' ? 0 : -1);
      const p2r = r + (dir === 'H' ? 1 : 0);
      const p2c = c + (dir === 'H' ? 0 : 1);
      if (p1r >= 0 && p1c >= 0 && grid[p1r][p1c]) return { ok: false, intersections: 0 };
      if (p2r < GRID_SIZE && p2c < GRID_SIZE && grid[p2r][p2c]) return { ok: false, intersections: 0 };
    }
  }

  return { ok: intersections > 0, intersections };
}

function placeWordOnGrid(grid, word, row, col, dir) {
  const dr = dir === 'V' ? 1 : 0;
  const dc = dir === 'H' ? 1 : 0;
  for (let i = 0; i < word.length; i++) {
    grid[row + dr * i][col + dc * i] = word[i];
  }
}

/**
 * Генерирует связный пересекающийся кроссворд дня (от 15 до 25 слов, детерминированно по caseNumber).
 */
export function generateDailyCrossword(caseNumber) {
  const seed = (Math.imul(caseNumber, 48271) ^ 0xC0550FD) >>> 0;
  const rng = mulberry32(seed);
  const targetWordCount = 15 + Math.floor(rng() * 11); // 15..25 слов рандомно!

  // Перемешиваем словарь, смешивая лёгкие, средние и сложные вопросы
  const pool = CROSSWORD_DICT.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Пробуем до 6 попыток, чтобы гарантированно собрать >= 15 слов (близко к targetWordCount)
  let bestResult = null;

  for (let attempt = 0; attempt < 6; attempt++) {
    const grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
    const placed = [];
    const usedWords = new Set();

    // Стартовое слово (длиной 6-9 букв для хорошего каркаса)
    const startIdx = pool.findIndex((w, idx) => idx >= attempt && w.word.length >= 6 && w.word.length <= 9);
    const first = pool[startIdx >= 0 ? startIdx : attempt % pool.length];
    const startR = Math.floor(GRID_SIZE / 2);
    const startC = Math.floor((GRID_SIZE - first.word.length) / 2);
    placeWordOnGrid(grid, first.word, startR, startC, 'H');
    placed.push({ ...first, row: startR, col: startC, dir: 'H' });
    usedWords.add(first.word);

    // Несколько проходов по пулу для плотного пересечения
    for (let pass = 0; pass < 4 && placed.length < targetWordCount; pass++) {
      for (const entry of pool) {
        if (placed.length >= targetWordCount) break;
        if (usedWords.has(entry.word)) continue;

        let bestSpot = null;
        let bestScore = -1;

        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const cellChar = grid[r][c];
            if (!cellChar) continue;

            for (let k = 0; k < entry.word.length; k++) {
              if (entry.word[k] !== cellChar) continue;

              for (const dir of ['H', 'V']) {
                const startRow = dir === 'V' ? r - k : r;
                const startCol = dir === 'H' ? c - k : c;
                const res = canPlaceWord(grid, entry.word, startRow, startCol, dir);
                if (res.ok) {
                  // Предпочитаем больше пересечений и ближе к центру поля
                  const distCenter = Math.abs(startRow - GRID_SIZE / 2) + Math.abs(startCol - GRID_SIZE / 2);
                  const score = res.intersections * 25 - distCenter * 0.6 + rng() * 3;
                  if (score > bestScore) {
                    bestScore = score;
                    bestSpot = { row: startRow, col: startCol, dir };
                  }
                }
              }
            }
          }
        }

        if (bestSpot) {
          placeWordOnGrid(grid, entry.word, bestSpot.row, bestSpot.col, bestSpot.dir);
          placed.push({ ...entry, row: bestSpot.row, col: bestSpot.col, dir: bestSpot.dir });
          usedWords.add(entry.word);
        }
      }
    }

    if (!bestResult || placed.length > bestResult.placed.length) {
      bestResult = { grid, placed };
    }
    if (placed.length >= targetWordCount) break;
  }

  // Обрезаем сетку по минимальному прямоугольнику (bounding box)
  const { grid, placed } = bestResult;
  let minR = GRID_SIZE, maxR = 0, minC = GRID_SIZE, maxC = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const solution = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => grid[minR + r][minC + c] || '')
  );

  // Нормализуем координаты и присваиваем классические номера словам (сверху вниз, слева направо)
  const normalizedWords = placed.map((w) => ({
    word: w.word,
    clue: w.clue,
    diff: w.diff,
    row: w.row - minR,
    col: w.col - minC,
    dir: w.dir,
    number: 0,
  }));

  const startPositions = new Map();
  normalizedWords
    .slice()
    .sort((a, b) => a.row - b.row || a.col - b.col || (a.dir === 'H' ? -1 : 1))
    .forEach((w) => {
      const key = `${w.row},${w.col}`;
      if (!startPositions.has(key)) {
        startPositions.set(key, startPositions.size + 1);
      }
      w.number = startPositions.get(key);
    });

  normalizedWords.sort((a, b) => a.number - b.number || (a.dir === 'H' ? -1 : 1));

  return {
    caseNumber,
    rows,
    cols,
    solution,
    words: normalizedWords,
    cellNumbers: Object.fromEntries(startPositions),
  };
}

const CW_STORAGE_PREFIX = 'ulika_crossword_v1_';

export class CrosswordGame {
  constructor(caseNumber) {
    this.loadOrReset(caseNumber);
  }

  loadOrReset(caseNumber) {
    this.caseNumber = caseNumber;
    this.data = generateDailyCrossword(caseNumber);
    this.userGrid = Array.from({ length: this.data.rows }, () => Array(this.data.cols).fill(''));
    this.activeWordIdx = 0;
    this.cursor = { row: this.data.words[0]?.row || 0, col: this.data.words[0]?.col || 0 };
    this.hintsUsed = 0;
    this.solved = false;

    try {
      const raw = localStorage.getItem(CW_STORAGE_PREFIX + caseNumber);
      if (raw) {
        const saved = JSON.parse(raw);
        if (
          saved &&
          Array.isArray(saved.userGrid) &&
          saved.userGrid.length === this.data.rows &&
          saved.userGrid[0]?.length === this.data.cols
        ) {
          this.userGrid = saved.userGrid;
          this.hintsUsed = saved.hintsUsed || 0;
          this.solved = Boolean(saved.solved);
        }
      }
    } catch {
      // noop
    }
  }

  save() {
    try {
      localStorage.setItem(
        CW_STORAGE_PREFIX + this.caseNumber,
        JSON.stringify({
          userGrid: this.userGrid,
          hintsUsed: this.hintsUsed,
          solved: this.solved,
        })
      );
    } catch {
      // noop
    }
  }

  getActiveWord() {
    return this.data.words[this.activeWordIdx] || this.data.words[0];
  }

  getWordsAtCell(r, c) {
    return this.data.words
      .map((w, idx) => ({ w, idx }))
      .filter(({ w }) => {
        if (w.dir === 'H') return w.row === r && c >= w.col && c < w.col + w.word.length;
        return w.col === c && r >= w.row && r < w.row + w.word.length;
      });
  }

  selectCell(r, c) {
    if (!this.data.solution[r]?.[c]) return;
    const matches = this.getWordsAtCell(r, c);
    if (matches.length === 0) return;

    if (this.cursor.row === r && this.cursor.col === c && matches.length > 1) {
      // Повторный клик на пересечение — переключаем направление (горизонталь/вертикаль)
      const curPos = matches.findIndex((m) => m.idx === this.activeWordIdx);
      this.activeWordIdx = matches[(curPos + 1) % matches.length].idx;
    } else if (!matches.some((m) => m.idx === this.activeWordIdx)) {
      this.activeWordIdx = matches[0].idx;
    }
    this.cursor = { row: r, col: c };
  }

  selectWord(wordIdx) {
    const w = this.data.words[wordIdx];
    if (!w) return;
    this.activeWordIdx = wordIdx;
    // Ставим курсор на первую пустую клетку слова, или на начало
    const dr = w.dir === 'V' ? 1 : 0;
    const dc = w.dir === 'H' ? 1 : 0;
    for (let i = 0; i < w.word.length; i++) {
      const r = w.row + dr * i;
      const c = w.col + dc * i;
      if (!this.userGrid[r][c]) {
        this.cursor = { row: r, col: c };
        return;
      }
    }
    this.cursor = { row: w.row, col: w.col };
  }

  inputLetter(char) {
    if (this.solved) return { changed: false, solvedNow: false };
    const letter = char.toUpperCase().replace('Ё', 'Е');
    if (!/^[А-Я]$/.test(letter)) return { changed: false, solvedNow: false };

    const { row, col } = this.cursor;
    if (!this.data.solution[row]?.[col]) return { changed: false, solvedNow: false };

    this.userGrid[row][col] = letter;

    // Сдвигаем курсор на следующую клетку активного слова
    const w = this.getActiveWord();
    if (w) {
      const dr = w.dir === 'V' ? 1 : 0;
      const dc = w.dir === 'H' ? 1 : 0;
      const nr = row + dr;
      const nc = col + dc;
      if (nr < this.data.rows && nc < this.data.cols && this.data.solution[nr][nc]) {
        this.cursor = { row: nr, col: nc };
      }
    }

    const solvedNow = this.checkSolved();
    this.save();
    return { changed: true, solvedNow };
  }

  backspace() {
    if (this.solved) return;
    const { row, col } = this.cursor;
    if (this.userGrid[row]?.[col]) {
      this.userGrid[row][col] = '';
    } else {
      const w = this.getActiveWord();
      if (w) {
        const dr = w.dir === 'V' ? 1 : 0;
        const dc = w.dir === 'H' ? 1 : 0;
        const pr = row - dr;
        const pc = col - dc;
        if (pr >= 0 && pc >= 0 && this.data.solution[pr]?.[pc]) {
          this.cursor = { row: pr, col: pc };
          this.userGrid[pr][pc] = '';
        }
      }
    }
    this.save();
  }

  revealHintCell() {
    if (this.solved) return false;
    const { row, col } = this.cursor;
    if (this.data.solution[row]?.[col] && this.userGrid[row][col] !== this.data.solution[row][col]) {
      this.userGrid[row][col] = this.data.solution[row][col];
      this.hintsUsed += 1;
      const solvedNow = this.checkSolved();
      this.save();
      return { ok: true, solvedNow };
    }
    // Ищем любую пустую/ошибочную клетку в активном слове или на всей сетке
    for (let r = 0; r < this.data.rows; r++) {
      for (let c = 0; c < this.data.cols; c++) {
        if (this.data.solution[r][c] && this.userGrid[r][c] !== this.data.solution[r][c]) {
          this.userGrid[r][c] = this.data.solution[r][c];
          this.cursor = { row: r, col: c };
          this.hintsUsed += 1;
          const solvedNow = this.checkSolved();
          this.save();
          return { ok: true, solvedNow };
        }
      }
    }
    return { ok: false, solvedNow: false };
  }

  /**
   * Возвращает статус каждой клетки исключительно по ЦЕЛИКОМ заполненным словам:
   * пока слово не дописано до конца, его буквы нейтральны (не подсвечиваются зелёным/красным).
   */
  getCellWordStatuses() {
    const cellStatus = new Map(); // "r,c" -> 'correct' | 'wrong'
    for (const w of this.data.words) {
      const dr = w.dir === 'V' ? 1 : 0;
      const dc = w.dir === 'H' ? 1 : 0;
      let allFilled = true;
      let allRight = true;
      const coords = [];
      for (let i = 0; i < w.word.length; i++) {
        const r = w.row + dr * i;
        const c = w.col + dc * i;
        coords.push(`${r},${c}`);
        const val = this.userGrid[r][c];
        if (!val) {
          allFilled = false;
          break;
        }
        if (val !== this.data.solution[r][c]) {
          allRight = false;
        }
      }
      if (!allFilled) continue;
      for (const key of coords) {
        // Если клетка уже в верном пересекающемся слове — приоритет у верного, иначе wrong
        if (allRight) cellStatus.set(key, 'correct');
        else if (cellStatus.get(key) !== 'correct') cellStatus.set(key, 'wrong');
      }
    }
    return cellStatus;
  }

  /**
   * Проверяет, завершилось ли сейчас активное слово (для минималистичной анимации)
   */
  getActiveWordCompletion() {
    const w = this.getActiveWord();
    if (!w) return null;
    const dr = w.dir === 'V' ? 1 : 0;
    const dc = w.dir === 'H' ? 1 : 0;
    let allRight = true;
    const coords = new Set();
    for (let i = 0; i < w.word.length; i++) {
      const r = w.row + dr * i;
      const c = w.col + dc * i;
      const val = this.userGrid[r][c];
      if (!val) return null;
      if (val !== this.data.solution[r][c]) allRight = false;
      coords.add(`${r},${c}`);
    }
    return { status: allRight ? 'correct' : 'wrong', coords };
  }

  getProgress() {
    let total = 0;
    let filled = 0;
    let correct = 0;
    for (let r = 0; r < this.data.rows; r++) {
      for (let c = 0; c < this.data.cols; c++) {
        const sol = this.data.solution[r][c];
        if (!sol) continue;
        total += 1;
        const val = this.userGrid[r][c];
        if (val) filled += 1;
        if (val === sol) correct += 1;
      }
    }
    return { total, filled, correct, wordCount: this.data.words.length };
  }

  checkSolved() {
    const { total, correct } = this.getProgress();
    if (total > 0 && correct === total) {
      this.solved = true;
      return true;
    }
    return false;
  }
}
