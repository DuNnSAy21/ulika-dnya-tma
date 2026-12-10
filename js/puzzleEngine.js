// js/puzzleEngine.js
// Продвинутый детерминированный генератор сюжетных дел:
// - 80 уникальных карточек (подозреваемые, вещдоки, документы, локации) с атмосферными описаниями;
// - Рандомные размеры поля: 4×4 (16), 4×5 (20), 5×6 (30) с мгновенным секторным решателем (0 софтлоков);
// - Ультра-индивидуальные сложные улики (без «в ряду 1 меньше чем во 2»);
// - Бесконечная процедурная Кампания (1 / 3 / 5 / 7 заданий на сезон, уникальна для каждого игрока);
// - Дело #1 стартует с первого дня запуска (11 декабря 2026).

export const CHARACTERS = [
  // Подозреваемые (34)
  { id: 'bartender', name: 'Бармен', kind: 'suspect', subtype: 'suspect', desc: 'Знает каждого гостя в лицо и слышит шёпот за стойкой.' },
  { id: 'courier', name: 'Курьер', kind: 'suspect', subtype: 'suspect', desc: 'Доставляет запечатанные пакеты по ночному городу.' },
  { id: 'archivist', name: 'Архивариус', kind: 'suspect', subtype: 'suspect', desc: 'Хранит ключи от закрытых фондов и старых досье.' },
  { id: 'diplomat', name: 'Дипломат', kind: 'suspect', subtype: 'suspect', desc: 'Пользуется неприкосновенностью и знает тайные шифры.' },
  { id: 'witness', name: 'Свидетель', kind: 'suspect', subtype: 'suspect', desc: 'Видел силуэт в коридоре, но путается в деталях.' },
  { id: 'guard', name: 'Охранник', kind: 'suspect', subtype: 'suspect', desc: 'Дежурил у входа в ночь происшествия с ключами на поясе.' },
  { id: 'doctor', name: 'Врач', kind: 'suspect', subtype: 'suspect', desc: 'Разбирается в редких ядах и вскрывал протоколы.' },
  { id: 'jeweler', name: 'Ювелир', kind: 'suspect', subtype: 'suspect', desc: 'Отличит поддельный камень от подлинника за секунду.' },
  { id: 'captain', name: 'Капитан', kind: 'suspect', subtype: 'suspect', desc: 'Командует ночным рейсом и держит судовой журнал.' },
  { id: 'widow', name: 'Вдова', kind: 'suspect', subtype: 'suspect', desc: 'Наследница состояния, скрывающая прошлое за вуалью.' },
  { id: 'inspector', name: 'Инспектор', kind: 'suspect', subtype: 'suspect', desc: 'Опытный сыщик из соседнего округа со своими мотивами.' },
  { id: 'diva', name: 'Прима', kind: 'suspect', subtype: 'suspect', desc: 'Звезда оперной сцены, чья гримёрная полна секретов.' },
  { id: 'butler', name: 'Дворецкий', kind: 'suspect', subtype: 'suspect', desc: 'Неслышно ходит по особняку и знает все потайные двери.' },
  { id: 'professor', name: 'Профессор', kind: 'suspect', subtype: 'suspect', desc: 'Криптограф и знаток древностей с безупречным алиби.' },
  { id: 'gambler', name: 'Шулер', kind: 'suspect', subtype: 'suspect', desc: 'Завсегдатай закрытого клуба с крупными карточными долгами.' },
  { id: 'reporter', name: 'Репортёр', kind: 'suspect', subtype: 'suspect', desc: 'Охотится за сенсациями и подслушивает у замочных скважин.' },
  { id: 'banker', name: 'Банкир', kind: 'suspect', subtype: 'suspect', desc: 'Управляет номерными ячейками и тайными переводами.' },
  { id: 'aviator', name: 'Авиатор', kind: 'suspect', subtype: 'suspect', desc: 'Готов поднять биплан в небо в любую непогоду.' },
  { id: 'magician', name: 'Иллюзионист', kind: 'suspect', subtype: 'suspect', desc: 'Мастер ловкости рук, подмены и скрытых карманов.' },
  { id: 'maestro', name: 'Маэстро', kind: 'suspect', subtype: 'suspect', desc: 'Дирижёр, за чьей партитурой прячут микрофильмы.' },
  { id: 'baron', name: 'Барон', kind: 'suspect', subtype: 'suspect', desc: 'Аристократ с влиятельными связями в Синдикате.' },
  { id: 'chef', name: 'Шеф-повар', kind: 'suspect', subtype: 'suspect', desc: 'Лично готовил ужин и контролировал подачу бокалов.' },
  { id: 'helmsman', name: 'Штурман', kind: 'suspect', subtype: 'suspect', desc: 'Знает тайные фарватеры и бухты контрабандистов.' },
  { id: 'apothecary', name: 'Аптекарь', kind: 'suspect', subtype: 'suspect', desc: 'Смешивает настойки, снотворное и редкие реагенты.' },
  { id: 'tailor', name: 'Портной', kind: 'suspect', subtype: 'suspect', desc: 'Вшивает потайные карманы в парадные мундиры.' },
  { id: 'rider', name: 'Наездник', kind: 'suspect', subtype: 'suspect', desc: 'Фаворит ипподрома, замеченный у подпольной кассы.' },
  { id: 'judge', name: 'Судья', kind: 'suspect', subtype: 'suspect', desc: 'Человек с безупречной репутацией и закрытым сейфом.' },
  { id: 'boxer', name: 'Боксёр', kind: 'suspect', subtype: 'suspect', desc: 'Вышибала закрытого салона, умеющий хранить молчание.' },
  // Новые подозреваемые (SVG-гравюры в art.js)
  { id: 'notary', name: 'Нотариус', kind: 'suspect', subtype: 'suspect', desc: 'Заверял спорное завещание за час до полуночи.' },
  { id: 'cryptographer', name: 'Шифровальщик', kind: 'suspect', subtype: 'suspect', desc: 'Перехватывает и декодирует телеграммы Синдиката.' },
  { id: 'actress', name: 'Актриса', kind: 'suspect', subtype: 'suspect', desc: 'Умеет менять облик и голос до неузнаваемости.' },
  { id: 'smuggler', name: 'Контрабандист', kind: 'suspect', subtype: 'suspect', desc: 'Проводит грузы через старый порт без таможни.' },
  { id: 'clockmaker', name: 'Часовщик', kind: 'suspect', subtype: 'suspect', desc: 'Собирает тончайшие механизмы и таймеры взлома.' },
  { id: 'auctioneer', name: 'Аукционист', kind: 'suspect', subtype: 'suspect', desc: 'Проводит закрытые торги редкими артефактами.' },

  // Вещдоки (30)
  { id: 'watch', name: 'Часы', kind: 'item', subtype: 'evidence', desc: 'Золотой хронометр, остановившийся ровно в 23:40.' },
  { id: 'key', name: 'Ключ', kind: 'item', subtype: 'evidence', desc: 'Латунный ключ с нестандартной бородкой от хранилища.' },
  { id: 'safe', name: 'Сейф', kind: 'item', subtype: 'evidence', desc: 'Бронированный шкаф со свежими царапинами на диске.' },
  { id: 'camera', name: 'Камера', kind: 'item', subtype: 'evidence', desc: 'Складной фотоаппарат с недоснятой катушкой.' },
  { id: 'revolver', name: 'Револьвер', kind: 'item', subtype: 'evidence', desc: 'Шестизарядник с запахом свежего пороха в стволе.' },
  { id: 'poison', name: 'Яд', kind: 'item', subtype: 'evidence', desc: 'Крошечная ампула с горьким миндальным осадком.' },
  { id: 'loupe', name: 'Лупа', kind: 'item', subtype: 'evidence', desc: 'Ювелирное стекло, обронённое у витрины.' },
  { id: 'compass', name: 'Компас', kind: 'item', subtype: 'evidence', desc: 'Морской прибор с выгравированными координатами.' },
  { id: 'pipe', name: 'Трубка', kind: 'item', subtype: 'evidence', desc: 'Ещё тёплая бриаровая трубка с редким табаком.' },
  { id: 'candle', name: 'Свеча', kind: 'item', subtype: 'evidence', desc: 'Огарок восковой свечи со следами сургуча.' },
  { id: 'ring', name: 'Перстень', kind: 'item', subtype: 'evidence', desc: 'Массивный перстень с тайной полостью под камнем.' },
  { id: 'hourglass', name: 'Песочные', kind: 'item', subtype: 'evidence', desc: 'Кабинетные часы, отмерявшие время сделки.' },
  { id: 'padlock', name: 'Замок', kind: 'item', subtype: 'evidence', desc: 'Навесной замок, вскрытый тонкой отмычкой.' },
  { id: 'pen', name: 'Перо', kind: 'item', subtype: 'evidence', desc: 'Перьевая ручка с редкими фиолетовыми чернилами.' },
  { id: 'knight', name: 'Конь', kind: 'item', subtype: 'evidence', desc: 'Шахматная фигура с полым дном для записок.' },
  { id: 'phone', name: 'Телефон', kind: 'item', subtype: 'evidence', desc: 'Аппарат с перерезанным проводом дальней связи.' },
  { id: 'perfume', name: 'Флакон', kind: 'item', subtype: 'evidence', desc: 'Хрустальный пузырёк дорогих парижских духов.' },
  { id: 'typewriter', name: 'Машинка', kind: 'item', subtype: 'evidence', desc: 'Печатная машинка со сбитой литерой «Р».' },
  { id: 'violin', name: 'Скрипка', kind: 'item', subtype: 'evidence', desc: 'Футляр с двойным дном для контрабандных бумаг.' },
  { id: 'flask', name: 'Фляга', kind: 'item', subtype: 'evidence', desc: 'Серебряная фляга с монограммой закрытого клуба.' },
  { id: 'mirror', name: 'Зеркало', kind: 'item', subtype: 'evidence', desc: 'Карманное зеркальце с царапиной в виде шифра.' },
  { id: 'lantern', name: 'Фонарь', kind: 'item', subtype: 'evidence', desc: 'Сигнальный фонарь с красным светофильтром.' },
  { id: 'handcuffs', name: 'Наручники', kind: 'item', subtype: 'evidence', desc: 'Стальные браслеты со следами взлома замка.' },
  { id: 'teacup', name: 'Чашка', kind: 'item', subtype: 'evidence', desc: 'Фарфоровая чашка со следом на левой ручке.' },
  { id: 'sextant', name: 'Секстант', kind: 'item', subtype: 'evidence', desc: 'Латунный навигатор с пометкой ночной бухты.' },
  { id: 'decanter', name: 'Графин', kind: 'item', subtype: 'evidence', desc: 'Хрустальный графин с мутным осадком на дне.' },
  { id: 'spyglass', name: 'Труба', kind: 'item', subtype: 'evidence', desc: 'Подзорная труба для слежки с верхней террасы.' },
  { id: 'cigarbox', name: 'Сигары', kind: 'item', subtype: 'evidence', desc: 'Коробка редких гаванских сигар с шифром внутри.' },
  { id: 'locket', name: 'Медальон', kind: 'item', subtype: 'evidence', desc: 'Золотой кулон с вырванным портретом связного.' },
  { id: 'scales', name: 'Весы', kind: 'item', subtype: 'evidence', desc: 'Аптекарские весы с крупинками белого порошка.' },

  // Документы и бумага (8, kind='item', subtype='document')
  { id: 'ticket', name: 'Билет', kind: 'item', subtype: 'document', desc: 'Прокомпостированный билет первого класса на ночной рейс.' },
  { id: 'letter', name: 'Письмо', kind: 'item', subtype: 'document', desc: 'Запечатанный конверт с угрозами и симпатическими чернилами.' },
  { id: 'diary', name: 'Дневник', kind: 'item', subtype: 'document', desc: 'Тетрадь в кожаном переплёте с вырванными страницами.' },
  { id: 'scroll', name: 'Карта', kind: 'item', subtype: 'document', desc: 'План подземных ходов с отметкой красным карандашом.' },
  { id: 'filmreel', name: 'Плёнка', kind: 'item', subtype: 'document', desc: 'Катушка 35мм негативов с тайной встречи.' },
  { id: 'waxstamp', name: 'Печать', kind: 'item', subtype: 'document', desc: 'Поддельный штамп для скрепления сургучных пакетов.' },
  { id: 'blueprint', name: 'Чертёж', kind: 'item', subtype: 'document', desc: 'Синька с секретной схемой банковского хранилища.' },
  { id: 'telegram', name: 'Депеша', kind: 'item', subtype: 'document', desc: 'Перехваченная телеграфная лента с цифровым кодом.' },

  // Новые вещдоки и локации (8, kind='item', subtype='location')
  { id: 'briefcase', name: 'Чемодан', kind: 'item', subtype: 'evidence', desc: 'Кожаный дипломат с двойным кодовым замком.' },
  { id: 'glove', name: 'Перчатка', kind: 'item', subtype: 'evidence', desc: 'Левая кожаная перчатка со следами машинного масла.' },
  { id: 'lighthouse', name: 'Маяк', kind: 'item', subtype: 'location', desc: 'Заброшенная башня на мысу, где мигал тайный сигнал.' },
  { id: 'express', name: 'Экспресс', kind: 'item', subtype: 'location', desc: 'Вагон-ресторан ночного поезда, где пропал пакет.' },
  { id: 'vault', name: 'Хранилище', kind: 'item', subtype: 'location', desc: 'Подземный зал банка с ячейкой №13.' },
  { id: 'opera', name: 'Ложа №7', kind: 'item', subtype: 'location', desc: 'Бархатная ложа театра с идеальным обзором зала.' },
  { id: 'pier', name: 'Пирс', kind: 'item', subtype: 'location', desc: 'Туманный причал, куда швартуется ночной катер.' },
  { id: 'salon', name: 'Салон', kind: 'item', subtype: 'location', desc: 'Закрытая комната с зелёным сукном и ставками.' },
];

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
  const idx = Math.abs(caseNumber - 1 + seedOffset + (mode === 'night' ? 19 : mode === 'campaign' ? 41 : 0));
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

/**
 * Бесконечная процедурная Кампания (Контракты Синдиката):
 * У каждого игрока своя последовательность сезонов с переменным числом заданий:
 * чаще 3 задания (48%), иногда 1 спец-задание (22%), 4–5 заданий (20%), редко — 7 заданий (10%)!
 */
const CAMPAIGN_CHAPTER_NAMES = [
  'Красная нить Гранд-Отеля',
  'Тени Восточного экспресса',
  'Код Адмиралтейства',
  'Операция «Янтарная печать»',
  'Архив ночного Синдиката',
  'Досье Биржевого клуба',
  'Северный маяк и контрабанда',
  'Заговор в Оперной ложе',
  'Хронометр на Старом вокзале',
  'Тайна ячейки №13',
  'Двойное дно посольства',
  'Последний рейс «Авроры»',
];

export function generateCampaignSeason(seasonNum = 1, playerSalt = 1337) {
  const seed = (Math.imul(seasonNum, 2654435761) ^ Math.imul(playerSalt || 1337, 0x9E3779B9) ^ 0xCA11FA57) >>> 0;
  const rng = mulberry32(seed);

  const roll = rng();
  let missionCount = 3;
  let kindLabel = 'Контракт (3 задания)';
  if (roll < 0.22) {
    missionCount = 1;
    kindLabel = 'Спец-операция (1 задание)';
  } else if (roll < 0.70) {
    missionCount = 3;
    kindLabel = 'Контракт (3 задания)';
  } else if (roll < 0.90) {
    missionCount = rng() < 0.5 ? 4 : 5;
    kindLabel = `Расследование (${missionCount} заданий)`;
  } else {
    missionCount = 7;
    kindLabel = 'Большая операция (7 заданий)';
  }

  const chapterName = CAMPAIGN_CHAPTER_NAMES[(seasonNum - 1 + Math.floor(rng() * 5)) % CAMPAIGN_CHAPTER_NAMES.length];
  const levels = [];

  for (let i = 1; i <= missionCount; i++) {
    const isFinal = i === missionCount;
    const isHard = (missionCount === 1) || (isFinal && seasonNum >= 2) || rng() < 0.35;
    const sizeRoll = rng();
    const gridSize =
      missionCount === 1
        ? (sizeRoll < 0.5 ? '4x5' : '5x6')
        : isFinal
          ? (sizeRoll < 0.55 ? '4x5' : '5x6')
          : sizeRoll < 0.62
            ? '4x4'
            : sizeRoll < 0.9
              ? '4x5'
              : '5x6';

    const maxLives = isHard ? 2 : (rng() < 0.2 ? 2 : 3);
    const hasTimer = rng() < 0.28;
    const timeLimitSec = hasTimer ? (gridSize === '5x6' ? 240 : gridSize === '4x5' ? 195 : 150) : 0;
    const scenario = buildScenario(seasonNum * 17 + i * 3, 'campaign', Math.floor(rng() * 11));

    const tags = [gridSize.replace('x', '×')];
    if (isHard) tags.push('Хардкор');
    if (maxLives < 3) tags.push(`${maxLives} жизни`);
    if (timeLimitSec > 0) tags.push(`${timeLimitSec} сек`);

    levels.push({
      id: seasonNum * 100 + i,
      step: i,
      season: seasonNum,
      title: scenario.title,
      subtitle: tags.join(' · '),
      difficulty: isHard ? 'hard' : 'standard',
      gridSize,
      maxLives,
      timeLimitSec,
      rewardXp: 130 + i * 35 + (isHard ? 50 : 0) + (gridSize === '5x6' ? 60 : gridSize === '4x5' ? 25 : 0),
      rewardTokens: isFinal ? 2 : (i % 2 === 0 ? 1 : 0),
      rewardShields: isFinal && missionCount >= 5 ? 1 : 0,
    });
  }

  return {
    season: seasonNum,
    title: `Глава ${seasonNum}: ${chapterName}`,
    kindLabel,
    missionCount,
    levels,
    seasonBonusXp: missionCount * 60 + 100,
    seasonBonusTokens: missionCount >= 5 ? 2 : 1,
    seasonBonusShields: 1,
  };
}

// Для обратной совместимости (если где-то импортируется)
export const CAMPAIGN_LEVELS = generateCampaignSeason(1, 1337).levels;

// ==================== БАЗОВЫЕ УТИЛИТЫ И БИТОВЫЕ ТАБЛИЦЫ ====================

const POPCOUNT_16 = new Uint8Array(1 << 16);
for (let i = 1; i < (1 << 16); i++) {
  POPCOUNT_16[i] = POPCOUNT_16[i >> 1] + (i & 1);
}

function popcount(mask) {
  return POPCOUNT_16[mask & 0xFFFF];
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

// ДЕЛО #1 с первого дня запуска (11 декабря 2026, смена дня ровно в 00:00 МСК)
export const GAME_EPOCH_UTC = Date.UTC(2026, 11, 11);
const MSK_OFFSET_MS = 3 * 3600 * 1000;

export function getTodayCaseNumber(date = new Date()) {
  const msk = new Date(date.getTime() + MSK_OFFSET_MS);
  const currentDayUtc = Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate());
  const diffDays = Math.floor((currentDayUtc - GAME_EPOCH_UTC) / 86400000);
  return Math.max(1, diffDays + 1);
}

export function getMsUntilNextCase(now = new Date()) {
  const msk = new Date(now.getTime() + MSK_OFFSET_MS);
  const nextMidnightMskUtc = Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate() + 1) - MSK_OFFSET_MS;
  return Math.max(0, nextMidnightMskUtc - now.getTime());
}

export function pickReserveCharacter(usedIds = []) {
  const used = new Set(usedIds);
  const pool = CHARACTERS.filter((c) => !used.has(c.id));
  if (pool.length === 0) return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
  return pool[Math.floor(Math.random() * pool.length)];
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

function getBit(mask, bit) {
  return ((mask >> bit) & 1) === 1;
}

function computeForcedFromMasks(masks, bitCount) {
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

/**
 * Генерирует ультра-индивидуальные, сложные и атмосферные показания внутри одного сектора (до 16 клеток).
 * Полностью исключены примитивные сравнения рядов/столбцов («в ряду 1 меньше чем во 2»).
 */
function buildSectorCandidateClues(ownerGlobal, sector, cards, rng, isHard = false) {
  const { indices, localOf, mask: solMask, cols, rows } = sector;
  const ownerLocal = localOf.get(ownerGlobal);
  const ownerCard = cards[ownerGlobal];
  const r = ownerCard.row;
  const c = ownerCard.col;
  const candidates = [];

  const inSector = (nr, nc) => {
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return -1;
    const g = nr * cols + nc;
    return localOf.has(g) ? g : -1;
  };

  const toLocalMask = (globalList) => {
    let m = 0;
    for (const g of globalList) {
      const l = localOf.get(g);
      if (l !== undefined) m |= 1 << l;
    }
    return m;
  };

  // 1. Все 8 соседей вокруг меня в секторе (с разбивкой по людям и вещдокам!)
  const n8Globals = [];
  const n4Globals = [];
  const diagGlobals = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const g = inSector(r + dr, c + dc);
      if (g >= 0) {
        n8Globals.push(g);
        if (dr === 0 || dc === 0) n4Globals.push(g);
        else diagGlobals.push(g);
      }
    }
  }

  // 1a. Подозреваемые вокруг меня (всегда перечисляем имена, чтобы 100% совпадало с нитями!)
  const suspAround = n8Globals.filter((g) => cards[g].kind === 'suspect');
  if (suspAround.length >= 2) {
    const m = toLocalMask(suspAround);
    const cnt = popcount(solMask & m);
    const namesStr = suspAround.map((g) => `«${cards[g].name}»`).join(', ');
    candidates.push({
      type: 'suspects_around',
      owner: ownerGlobal,
      targets: suspAround,
      text: pickText(rng, cnt === 0 ? [
        `Все подозреваемые вокруг меня (${namesStr}) полностью чисты`,
        `Ни один из людей рядом со мной (${namesStr}) не замешан в деле`,
      ] : [
        `Среди подозреваемых вокруг меня (${namesStr}) в сговоре ровно ${cnt}`,
        `Из людей вокруг моей позиции (${namesStr}) виновны ровно ${cnt}`,
      ]),
      shortText: `Люди рядом: ${cnt}`,
      test: (mask) => popcount(mask & m) === cnt,
      weight: isHard ? 2.1 : 1.9,
    });
  }

  // 1b. Вещдоки/документы вокруг меня (всегда перечисляем имена — 0 путаницы с количеством нитей!)
  const itemsAround = n8Globals.filter((g) => cards[g].kind === 'item');
  if (itemsAround.length >= 2) {
    const m = toLocalMask(itemsAround);
    const cnt = popcount(solMask & m);
    const namesStr = itemsAround.map((g) => `«${cards[g].name}»`).join(', ');
    candidates.push({
      type: 'items_around',
      owner: ownerGlobal,
      targets: itemsAround,
      text: pickText(rng, cnt === 0 ? [
        `Все вещдоки вокруг меня (${namesStr}) — пустышки`,
        `Среди предметов вокруг меня (${namesStr}) нет ни одной улики`,
      ] : [
        `Среди вещдоков вокруг меня (${namesStr}) ровно ${cnt} ${pluralClue(cnt)}`,
        `Из предметов вокруг меня (${namesStr}) к делу ведёт ровно ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Вещи рядом: ${cnt}`,
      test: (mask) => popcount(mask & m) === cnt,
      weight: isHard ? 2.1 : 1.9,
    });
  }

  // 1c. 8 соседей вокруг
  if (n8Globals.length >= 3) {
    const m = toLocalMask(n8Globals);
    const cnt = popcount(solMask & m);
    candidates.push({
      type: 'neighbors8',
      owner: ownerGlobal,
      targets: n8Globals,
      text: pickText(rng, cnt === 0 ? [
        'Вокруг моей позиции полная тишина — все соседи чисты',
        'Ни одна из соседних со мной карточек не причастна к Синдикату',
      ] : [
        `В радиусе одной клетки вокруг меня (включая диагонали) ровно ${cnt} ${pluralClue(cnt)}`,
        `Моё ближайшее окружение на доске скрывает ровно ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Вокруг: ${cnt}`,
      test: (mask) => popcount(mask & m) === cnt,
      weight: isHard ? 1.55 : 1.4,
    });
  }

  // 1d. 4 прямых соседа (крест)
  if (n4Globals.length >= 2) {
    const m = toLocalMask(n4Globals);
    const cnt = popcount(solMask & m);
    candidates.push({
      type: 'neighbors4',
      owner: ownerGlobal,
      targets: n4Globals,
      text: pickText(rng, cnt === 0 ? [
        'По сторонам света (↑↓←→) вплотную ко мне улик нет',
        'Ни один прямой сосед по кресту не замешан в деле',
      ] : [
        `Среди моих прямых соседей (↑↓←→) спрятано ровно ${cnt} ${pluralClue(cnt)}`,
        `Вплотную по горизонтали и вертикали рядом со мной — ровно ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Крест: ${cnt}`,
      test: (mask) => popcount(mask & m) === cnt,
      weight: isHard ? 1.45 : 1.35,
    });
  }

  // 1e. Только диагональные соседи
  if (diagGlobals.length >= 2) {
    const m = toLocalMask(diagGlobals);
    const cnt = popcount(solMask & m);
    candidates.push({
      type: 'diag_neighbors',
      owner: ownerGlobal,
      targets: diagGlobals,
      text: pickText(rng, cnt === 0 ? [
        `По диагоналям вплотную от меня (${diagGlobals.map((g) => cards[g].name).join(', ')}) — чисто`,
        'Ни одна диагонально соседняя со мной карта не является уликой',
      ] : [
        `По диагоналям от меня (${diagGlobals.map((g) => cards[g].name).join(', ')}) ровно ${cnt} ${pluralClue(cnt)}`,
        `Среди диагональных соседей вокруг моей позиции — ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Диаг. рядом: ${cnt}`,
      test: (mask) => popcount(mask & m) === cnt,
      weight: isHard ? 1.75 : 1.5,
    });
  }

  // 2. Шахматный ход конём («Г»)
  const knightGlobals = [];
  for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
    const g = inSector(r + dr, c + dc);
    if (g >= 0) knightGlobals.push(g);
  }
  if (knightGlobals.length >= 2) {
    const m = toLocalMask(knightGlobals);
    const cnt = popcount(solMask & m);
    candidates.push({
      type: 'knight_moves',
      owner: ownerGlobal,
      targets: knightGlobals,
      text: pickText(rng, cnt === 0 ? [
        `На расстоянии хода конём («Г») от меня (${knightGlobals.map((g) => cards[g].name).join(', ')}) нет улик`,
        'Все позиции в шахматном ходе конём от меня абсолютно чисты',
      ] : [
        `На расстоянии хода конём («Г») от меня скрывается ровно ${cnt} ${pluralClue(cnt)}`,
        `Если шагнуть от меня буквой «Г», найдёшь ровно ${cnt} ${pluralClue(cnt)}`,
      ]),
      shortText: `Конь: ${cnt}`,
      test: (mask) => popcount(mask & m) === cnt,
      weight: isHard ? 1.75 : 1.45,
    });
  }

  // 3. Отношение соседа слева/справа/сверху/снизу к владельцу
  for (const { dr, dc, label } of [
    { dr: 0, dc: -1, label: 'слева' },
    { dr: 0, dc: 1, label: 'справа' },
    { dr: -1, dc: 0, label: 'сверху' },
    { dr: 1, dc: 0, label: 'снизу' },
  ]) {
    const nGlobal = inSector(r + dr, c + dc);
    if (nGlobal >= 0) {
      const nLocal = localOf.get(nGlobal);
      const nVal = getBit(solMask, nLocal);
      const oVal = getBit(solMask, ownerLocal);
      const same = nVal === oVal;

      candidates.push({
        type: 'same_as_neighbor',
        owner: ownerGlobal,
        targets: [nGlobal],
        text: pickText(rng, same ? [
          `Мы с «${cards[nGlobal].name}» (${label}) заодно — одинаковый статус в деле`,
          `Сосед ${label} («${cards[nGlobal].name}») полностью разделяет мою роль`,
        ] : [
          `Мы с «${cards[nGlobal].name}» (${label}) по разные стороны баррикад — статусы противоположны`,
          `У меня и соседа ${label} («${cards[nGlobal].name}») противоположные статусы`,
        ]),
        shortText: `${label}: ${same ? 'как я' : 'иначе'}`,
        test: (mask) => (getBit(mask, nLocal) === getBit(mask, ownerLocal)) === same,
        weight: isHard ? 1.35 : 1.25,
      });
    }
  }

  // 4. УЛЬТРА-ИНДИВИДУАЛЬНЫЕ именные связки (пары, импликации, конфликты, тройки, четвёрки!)
  const others = shuffleWithRng(indices.filter((g) => g !== ownerGlobal), rng);

  for (let i = 0; i + 1 < Math.min(14, others.length); i += 2) {
    const aG = others[i];
    const bG = others[i + 1];
    const aL = localOf.get(aG);
    const bL = localOf.get(bG);
    const pMask = (1 << aL) | (1 << bL);
    const cnt = popcount(solMask & pMask);
    const aVal = getBit(solMask, aL);
    const bVal = getBit(solMask, bL);
    const sameStatus = aVal === bVal;

    // Пара с ровно 1 уликой (высокая сложность и интрига!)
    if (cnt === 1) {
      candidates.push({
        type: 'pair_xor',
        owner: ownerGlobal,
        targets: [aG, bG],
        text: pickText(rng, [
          `Один из них лжёт под присягой: между «${cards[aG].name}» и «${cards[bG].name}» ровно одна улика`,
          `Противоречивое алиби: из пары «${cards[aG].name}» / «${cards[bG].name}» к делу ведёт ровно один`,
          `Тайный след раздваивается: только одна карта из «${cards[aG].name}» и «${cards[bG].name}» — улика`,
        ]),
        shortText: 'Пара: 1 улика',
        test: (mask) => popcount(mask & pMask) === 1,
        weight: isHard ? 2.15 : 1.9,
      });
    }

    // Равенство / противоположность статусов пары
    candidates.push({
      type: 'pair_same_diff',
      owner: ownerGlobal,
      targets: [aG, bG],
      text: sameStatus
        ? pickText(rng, [
            `Их видели вместе в полночь: у «${cards[aG].name}» и «${cards[bG].name}» одинаковый статус`,
            `«${cards[aG].name}» и «${cards[bG].name}» связаны одной нитью — либо обе улики, либо оба чисты`,
            `Свидетель подтверждает: судьба «${cards[aG].name}» и «${cards[bG].name}» в деле совпадает`,
          ])
        : pickText(rng, [
            `«${cards[aG].name}» и «${cards[bG].name}» не могут быть на одной стороне — статусы разные`,
            `Показания противоречат: если «${cards[aG].name}» улика, то «${cards[bG].name}» чист, и наоборот`,
          ]),
      shortText: sameStatus ? 'Пара: равны' : 'Пара: разн.',
      test: (mask) => (getBit(mask, aL) === getBit(mask, bL)) === sameStatus,
      weight: isHard ? 2.05 : 1.8,
    });

    // Импликация A -> B
    if (!aVal || bVal) {
      candidates.push({
        type: 'implication',
        owner: ownerGlobal,
        targets: [aG, bG],
        text: pickText(rng, [
          `«${cards[aG].name}» покрывает «${cards[bG].name}»: если «${cards[aG].name}» — улика, то и «${cards[bG].name}» улика`,
          `Нить тянется дальше: причастность «${cards[aG].name}» автоматически изобличает «${cards[bG].name}»`,
          `Если «${cards[aG].name}» связан с Синдикатом, «${cards[bG].name}» точно не может быть чист`,
        ]),
        shortText: `${cards[aG].name.slice(0, 4)}→${cards[bG].name.slice(0, 4)}`,
        test: (mask) => !getBit(mask, aL) || getBit(mask, bL),
        weight: isHard ? 2.1 : 1.75,
      });
    }

    // Обратная импликация (Если A чист -> B улика, т.е. A || B)
    if (aVal || bVal) {
      candidates.push({
        type: 'at_least_one',
        owner: ownerGlobal,
        targets: [aG, bG],
        text: pickText(rng, [
          `Кто-то из них блефует: если «${cards[aG].name}» чист, то «${cards[bG].name}» — точно улика`,
          `Зацепка точно среди двоих: хотя бы один из «${cards[aG].name}» и «${cards[bG].name}» — улика`,
        ]),
        shortText: '≥1 из пары',
        test: (mask) => popcount(mask & pMask) >= 1,
        weight: isHard ? 1.95 : 1.6,
      });
    }

    // Перекрёстное алиби (не могут оба быть уликами)
    if (cnt <= 1) {
      candidates.push({
        type: 'not_both',
        owner: ownerGlobal,
        targets: [aG, bG],
        text: pickText(rng, [
          `Перекрёстное алиби: «${cards[aG].name}» и «${cards[bG].name}» не могут быть уликами одновременно`,
          `Между «${cards[aG].name}» и «${cards[bG].name}» нет сговора — максимум один из них улика`,
        ]),
        shortText: 'Не оба улики',
        test: (mask) => popcount(mask & pMask) <= 1,
        weight: isHard ? 1.95 : 1.6,
      });
    }
  }

  // 5. Именные тройки карточек (тайные встречи)
  for (let i = 0; i + 2 < Math.min(12, others.length); i += 3) {
    const aG = others[i];
    const bG = others[i + 1];
    const dG = others[i + 2];
    const triMask = (1 << localOf.get(aG)) | (1 << localOf.get(bG)) | (1 << localOf.get(dG));
    const cnt = popcount(solMask & triMask);
    if (cnt === 1 || cnt === 2) {
      candidates.push({
        type: 'triplet_count',
        owner: ownerGlobal,
        targets: [aG, bG, dG],
        text: pickText(rng, [
          `Тайная встреча троих: среди «${cards[aG].name}», «${cards[bG].name}» и «${cards[dG].name}» ровно ${cnt} ${pluralClue(cnt)}`,
          `Сводка по троице «${cards[aG].name}», «${cards[bG].name}» и «${cards[dG].name}»: замешаны ровно ${cnt}`,
          `Из трёх досье — «${cards[aG].name}», «${cards[bG].name}» и «${cards[dG].name}» — к делу ведут ровно ${cnt}`,
        ]),
        shortText: `Тройка: ${cnt}`,
        test: (mask) => popcount(mask & triMask) === cnt,
        weight: isHard ? 2.2 : 1.9,
      });
    }
  }

  // 6. Именные четвёрки (сложная групповая дедукция без упоминания рядов!)
  if (others.length >= 4) {
    const quad = others.slice(0, 4);
    const qMask = toLocalMask(quad);
    const cnt = popcount(solMask & qMask);
    if (cnt >= 1 && cnt <= 3) {
      candidates.push({
        type: 'quad_named',
        owner: ownerGlobal,
        targets: quad,
        text: `Закрытый список: среди «${cards[quad[0]].name}», «${cards[quad[1]].name}», «${cards[quad[2]].name}» и «${cards[quad[3]].name}» ровно ${cnt} ${pluralClue(cnt)}`,
        shortText: `Список 4: ${cnt}`,
        test: (mask) => popcount(mask & qMask) === cnt,
        weight: isHard ? 2.0 : 1.55,
      });
    }
  }

  // 7. Квадрат 2×2 или углы/диагональ для 4×4 (оставляем только как редкий геометрический штрих)
  if (cols === 4 && rows === 4 && indices.length === 16) {
    const corners = [0, 3, 12, 15];
    const cMask = toLocalMask(corners);
    const cCnt = popcount(solMask & cMask);
    candidates.push({
      type: 'corners',
      owner: ownerGlobal,
      targets: corners.filter((g) => g !== ownerGlobal),
      text: cCnt === 0
        ? 'Все четыре угловых досье стола полностью чисты'
        : `В четырёх угловых точках доски спрятано ровно ${cCnt} ${pluralClue(cCnt)}`,
      shortText: `Углы: ${cCnt}`,
      test: (mask) => popcount(mask & cMask) === cCnt,
      weight: isHard ? 1.15 : 0.95,
    });

    const mainDiag = [0, 5, 10, 15];
    const mdMask = toLocalMask(mainDiag);
    const mdCnt = popcount(solMask & mdMask);
    candidates.push({
      type: 'diag_main',
      owner: ownerGlobal,
      targets: mainDiag.filter((g) => g !== ownerGlobal),
      text: `По главной диагонали (↘) от [1-1] до [4-4] тянется ровно ${mdCnt} ${pluralClue(mdCnt)}`,
      shortText: `Диаг.↘: ${mdCnt}`,
      test: (mask) => popcount(mask & mdMask) === mdCnt,
      weight: isHard ? 1.2 : 0.95,
    });
  }

  return shuffleWithRng(candidates, rng);
}

/**
 * Решает и заполняет уликами один независимый сектор размером N <= 16 клеток.
 * Гарантирует 100% логическую выводимость без угадывания!
 */
function solveAndPopulateSector(sector, cards, clues, usedTexts, typeCounts, clueRng, isHard) {
  const { indices, localOf, mask: solMask, startGlobal } = sector;
  const n = indices.length;
  const totalMasks = 1 << n;
  const startLocal = localOf.get(startGlobal);
  const startBit = getBit(solMask, startLocal);

  let validMasks = [];
  for (let m = 0; m < totalMasks; m++) {
    if (getBit(m, startLocal) === startBit) validMasks.push(m);
  }

  const knownLocal = new Set([startLocal]);
  let guard = 0;

  while (knownLocal.size < n && guard < n * 3) {
    guard++;
    const ownersWithoutClue = Array.from(knownLocal).filter((loc) => clues[indices[loc]] === null);
    if (ownersWithoutClue.length === 0) break;

    const mustUnlockNow = ownersWithoutClue.length === 1;
    let bestChoice = null;
    let bestScore = -Infinity;

    for (const ownerLoc of ownersWithoutClue) {
      const ownerGlobal = indices[ownerLoc];
      const candidates = buildSectorCandidateClues(ownerGlobal, sector, cards, clueRng, isHard);
      for (const cand of candidates) {
        if (usedTexts.has(cand.text)) continue;

        const nextMasks = [];
        for (let i = 0; i < validMasks.length; i++) {
          if (cand.test(validMasks[i])) nextMasks.push(validMasks[i]);
        }
        if (nextMasks.length === 0 || nextMasks.length === validMasks.length) continue;

        const { allOnes, allZeros } = computeForcedFromMasks(nextMasks, n);
        const forcedBits = allOnes | allZeros;
        let newlyDeducible = 0;
        for (let b = 0; b < n; b++) {
          if (!knownLocal.has(b) && ((forcedBits >> b) & 1)) newlyDeducible++;
        }
        if (mustUnlockNow && newlyDeducible === 0) continue;

        const repeatCount = typeCounts.get(cand.type) || 0;
        let score = cand.weight * 14 - repeatCount * 18;

        // Динамическая сложность + скрытое усложнение при повторных попытках (hiddenBoost >= 1)
        const boost = sector.hiddenBoost || 0;
        const trickyDay = isHard || boost > 0 || ((sector.caseSeedHint || 0) % 3 !== 0);
        if (boost > 0) {
          // Скрыто усложняем: приоритет многошаговым связкам (0 или 1 новый вывод), штрафуем лёгкие подсказки!
          if (cand.type === 'same_as_neighbor' || cand.type === 'neighbors4') score -= 18 * boost;
          if (newlyDeducible === 1) score += 78;
          else if (newlyDeducible === 0) score += (1 - nextMasks.length / validMasks.length) * (66 + boost * 10);
          else if (newlyDeducible === 2) score += 32;
          else score += 6 - newlyDeducible * 6;
        } else if (trickyDay) {
          if (newlyDeducible === 1) score += 70;
          else if (newlyDeducible === 0) score += (1 - nextMasks.length / validMasks.length) * 58;
          else if (newlyDeducible === 2) score += 42;
          else score += 14 - newlyDeducible * 5;
        } else {
          if (newlyDeducible === 1) score += 58;
          else if (newlyDeducible === 2) score += 54;
          else if (newlyDeducible === 0) score += (1 - nextMasks.length / validMasks.length) * 36;
          else score += 24 - newlyDeducible * 3;
        }

        score += clueRng() * 6;
        if (score > bestScore) {
          bestScore = score;
          bestChoice = { ownerGlobal, cand, nextMasks, forcedBits };
        }
      }
    }

    if (!bestChoice) {
      // Страховка: если сложные связки не смогли сузить, добавляем именную связку с известной картой
      const ownerLoc = ownersWithoutClue[0];
      const ownerGlobal = indices[ownerLoc];
      const unknownLocs = [];
      for (let b = 0; b < n; b++) if (!knownLocal.has(b)) unknownLocs.push(b);
      const targetLoc = unknownLocs[Math.floor(clueRng() * unknownLocs.length)];
      const targetGlobal = indices[targetLoc];
      const tVal = getBit(solMask, targetLoc);
      const cand = {
        type: 'named_fact',
        owner: ownerGlobal,
        targets: [targetGlobal],
        text: `Закрытое донесение: «${cards[targetGlobal].name}» — точно ${tVal ? 'Улика' : 'Чист'}`,
        shortText: `${cards[targetGlobal].name}: ${tVal ? 'Улика' : 'Чист'}`,
        test: (mask) => getBit(mask, targetLoc) === tVal,
      };
      const nextMasks = validMasks.filter((m) => cand.test(m));
      const { allOnes, allZeros } = computeForcedFromMasks(nextMasks, n);
      bestChoice = { ownerGlobal, cand, nextMasks, forcedBits: allOnes | allZeros };
    }

    clues[bestChoice.ownerGlobal] = {
      type: bestChoice.cand.type,
      owner: bestChoice.ownerGlobal,
      sectorId: sector.id,
      targets: bestChoice.cand.targets || [],
      text: bestChoice.cand.text,
      shortText: bestChoice.cand.shortText,
      test: bestChoice.cand.test,
    };
    usedTexts.add(bestChoice.cand.text);
    typeCounts.set(bestChoice.cand.type, (typeCounts.get(bestChoice.cand.type) || 0) + 1);
    validMasks = bestChoice.nextMasks;

    for (let b = 0; b < n; b++) {
      if ((bestChoice.forcedBits >> b) & 1) knownLocal.add(b);
    }
  }

  // Заполняем оставшиеся карточки сектора интересными подтверждающими показаниями
  for (const globalIdx of indices) {
    if (clues[globalIdx] !== null) continue;
    const candidates = buildSectorCandidateClues(globalIdx, sector, cards, clueRng, isHard);
    const chosen =
      candidates.find((c) => !usedTexts.has(c.text) && (typeCounts.get(c.type) || 0) === 0) ||
      candidates.find((c) => !usedTexts.has(c.text)) ||
      candidates[0];
    clues[globalIdx] = {
      type: chosen.type,
      owner: globalIdx,
      sectorId: sector.id,
      targets: chosen.targets || [],
      text: chosen.text,
      shortText: chosen.shortText,
      test: chosen.test,
    };
    usedTexts.add(chosen.text);
    typeCounts.set(chosen.type, (typeCounts.get(chosen.type) || 0) + 1);
  }
}

function buildMastermindTraits(mastermindIdx, suspectEvidenceIndices, evidenceSet, cards, cols, rows, rng) {
  const mm = cards[mastermindIdx];
  const pool = [];

  const getNeighbors8 = (idx) => {
    const r = cards[idx].row;
    const c = cards[idx].col;
    const res = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) res.push(nr * cols + nc);
      }
    }
    return res;
  };

  const getNeighbors4 = (idx) => {
    const r = cards[idx].row;
    const c = cards[idx].col;
    const res = [];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) res.push(nr * cols + nc);
    }
    return res;
  };

  const mmN8 = getNeighbors8(mastermindIdx).filter((i) => evidenceSet.has(i)).length;
  pool.push({
    id: 'n8',
    text: `Вокруг Главаря ровно ${mmN8} ${pluralClue(mmN8)}`,
    test: (idx) => getNeighbors8(idx).filter((i) => evidenceSet.has(i)).length === mmN8,
  });

  const mmN4 = getNeighbors4(mastermindIdx).filter((i) => evidenceSet.has(i)).length;
  pool.push({
    id: 'n4',
    text: `Среди прямых соседей Главаря ${mmN4} ${pluralClue(mmN4)}`,
    test: (idx) => getNeighbors4(idx).filter((i) => evidenceSet.has(i)).length === mmN4,
  });

  const adjItems = getNeighbors8(mastermindIdx).filter((i) => cards[i].kind === 'item');
  for (const itemIdx of shuffleWithRng(adjItems, rng).slice(0, 2)) {
    pool.push({
      id: `adj_item_${itemIdx}`,
      text: `Главарь граничит с вещдоком «${cards[itemIdx].name}»`,
      test: (idx) => getNeighbors8(idx).includes(itemIdx),
    });
  }

  const isEdge = (idx) => {
    const cr = cards[idx].row, cc = cards[idx].col;
    return cr === 0 || cr === rows - 1 || cc === 0 || cc === cols - 1;
  };
  const mmEdge = isEdge(mastermindIdx);
  pool.push({
    id: 'zone',
    text: mmEdge ? 'Главарь находится у края стола' : 'Главарь скрывается в глубине стола',
    test: (idx) => isEdge(idx) === mmEdge,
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
    if (!chosen.includes(colText)) chosen.push(colText);
  }
  if (chosen.length === 1) {
    const extra = ordered.find((t) => !t.fallback && !chosen.includes(t.text));
    if (extra) chosen.push(extra.text);
  }
  return chosen;
}

/**
 * Определяет размер поля ('4x4' | '4x5' | '5x6') для дела.
 */
function resolveGridDimensions(caseNumber, mode, opts, rng) {
  let sizeStr = opts.gridSize || null;
  if (!sizeStr) {
    if (mode === 'daily' && caseNumber === 1) {
      sizeStr = '4x4'; // Дело #1 — классический 4×4 для комфортного старта
    } else {
      const r = rng();
      if (r < 0.54) sizeStr = '4x4';
      else if (r < 0.84) sizeStr = '4x5';
      else sizeStr = '5x6';
    }
  }
  if (sizeStr === '5x6') return { cols: 5, rows: 6, gridSize: '5x6' };
  if (sizeStr === '4x5') return { cols: 4, rows: 5, gridSize: '4x5' };
  return { cols: 4, rows: 4, gridSize: '4x4' };
}

/**
 * Генерирует 100% логически решаемое сюжетное дело (4×4, 4×5 или 5×6).
 */
export function generatePuzzle(caseNumber, mode = 'daily', difficulty = 'standard', opts = {}) {
  const isHard = difficulty === 'hard';
  const modeSalt = mode === 'night' ? 0x51A7B3C9 : mode === 'campaign' ? 0x7F4A7C15 : 0x9E3779B9;
  const variantSalt = opts.variantSeed ? Math.imul(opts.variantSeed, 0x45D9F3B) : 0;
  const baseSeed = (Math.imul(caseNumber, 2654435761) ^ modeSalt ^ variantSalt) >>> 0;
  const rng = mulberry32(baseSeed);

  const { cols, rows, gridSize } = resolveGridDimensions(caseNumber, mode, opts, rng);
  const totalCells = cols * rows;
  const scenario = opts.customScenario || buildScenario(caseNumber, mode);

  // Баланс подозреваемых и вещдоков/документов/локаций
  const suspectQuota = Math.round(totalCells * 0.52);
  const itemQuota = totalCells - suspectQuota;
  const allSuspects = shuffleWithRng(CHARACTERS.filter((c) => c.kind === 'suspect'), rng);
  const allItems = shuffleWithRng(CHARACTERS.filter((c) => c.kind === 'item'), rng);
  const pickedChars = shuffleWithRng(
    [...allSuspects.slice(0, suspectQuota), ...allItems.slice(0, itemQuota)],
    rng
  );

  // Распределение улик (~42% от поля)
  const totalEvidence = Math.max(6, Math.round(totalCells * (0.38 + rng() * 0.1)));
  let evidenceSet = new Set();
  let suspectEvidenceIndices = [];

  for (let attempt = 0; attempt < 30; attempt++) {
    const shuffledIdx = shuffleWithRng(Array.from({ length: totalCells }, (_, i) => i), rng);
    const ev = new Set(shuffledIdx.slice(0, totalEvidence));
    const susp = [];
    for (const i of ev) {
      if (pickedChars[i].kind === 'suspect') susp.push(i);
    }
    if (susp.length >= 3 && susp.length <= Math.max(5, Math.floor(totalEvidence * 0.65))) {
      evidenceSet = ev;
      suspectEvidenceIndices = susp;
      break;
    }
  }

  if (evidenceSet.size === 0) {
    const shuffledIdx = shuffleWithRng(Array.from({ length: totalCells }, (_, i) => i), rng);
    evidenceSet = new Set(shuffledIdx.slice(0, totalEvidence));
    suspectEvidenceIndices = Array.from(evidenceSet).filter((i) => pickedChars[i].kind === 'suspect');
  }

  const mastermindIndex = suspectEvidenceIndices[Math.floor(rng() * suspectEvidenceIndices.length)];

  const cards = pickedChars.map((ch, idx) => ({
    index: idx,
    row: Math.floor(idx / cols),
    col: idx % cols,
    id: ch.id,
    name: ch.name,
    kind: ch.kind,
    subtype: ch.subtype || ch.kind,
    desc: ch.desc || '',
    isEvidence: evidenceSet.has(idx),
    isMastermind: idx === mastermindIndex,
    hasForensic: false,
    minigameDone: false,
  }));

  const mastermindTraits = buildMastermindTraits(
    mastermindIndex,
    suspectEvidenceIndices,
    evidenceSet,
    cards,
    cols,
    rows,
    rng
  );

  // Разбиваем поле на 1 или 2 сектора (каждый <= 16 клеток для мгновенного 100%-логического решателя!)
  const sectorRanges =
    totalCells <= 16
      ? [[0, totalCells]]
      : gridSize === '4x5'
        ? [[0, 12], [12, 20]] // 12 + 8
        : [[0, 15], [15, 30]]; // 15 + 15 для 5×6

  const clueRng = isHard ? mulberry32(baseSeed ^ 0xA5A5F00D) : rng;
  const clues = new Array(totalCells).fill(null);
  const usedTexts = new Set();
  const typeCounts = new Map();
  const sectors = [];
  const startCells = [];

  sectorRanges.forEach(([from, to], secIdx) => {
    const indices = [];
    const localOf = new Map();
    let solMask = 0;
    for (let g = from; g < to; g++) {
      const loc = indices.length;
      indices.push(g);
      localOf.set(g, loc);
      if (evidenceSet.has(g)) solMask |= 1 << loc;
    }

    const startCandidates = indices.filter((g) => g !== mastermindIndex);
    const startGlobal = startCandidates[Math.floor(rng() * startCandidates.length)];
    startCells.push(startGlobal);

    const sector = {
      id: secIdx,
      indices,
      localOf,
      mask: solMask,
      startGlobal,
      cols,
      rows,
      caseSeedHint: caseNumber + secIdx,
      hiddenBoost: Number(opts.hiddenDifficultyBoost || 0),
    };
    sectors.push(sector);
    solveAndPopulateSector(sector, cards, clues, usedTexts, typeCounts, clueRng, isHard);
  });

  // Помечаем 1–2 карточки на доске как «Полевая экспертиза» (мини-игра прямо из карточки, п. 15!)
  const forensicPool = shuffleWithRng(
    Array.from({ length: totalCells }, (_, i) => i).filter((i) => !startCells.includes(i) && i !== mastermindIndex),
    rng
  );
  const forensicCount = totalCells >= 20 ? 2 : 1;
  const forensicCards = forensicPool.slice(0, forensicCount);
  for (const fIdx of forensicCards) {
    cards[fIdx].hasForensic = true;
  }

  return {
    caseNumber,
    mode,
    difficulty,
    gridSize,
    cols,
    rows,
    totalCells,
    scenario,
    sectors,
    startCell: startCells[0],
    startCells,
    forensicCards,
    totalEvidence: evidenceSet.size,
    totalBaseEvidence: evidenceSet.size,
    hasExpansion: false,
    mastermindIndex,
    suspectEvidenceIndices,
    mastermindTraits,
    cards,
    clues,
  };
}

/**
 * Мгновенно вычисляет все логически доказуемые клетки для любого размера поля (4×4, 4×5, 5×6).
 */
export function getDeducibleCells(revealedSet, puzzle) {
  const deducible = new Set();
  if (!puzzle || !Array.isArray(puzzle.sectors)) return deducible;

  for (const sector of puzzle.sectors) {
    const { indices, localOf, mask: solMask } = sector;
    const n = indices.length;
    const totalMasks = 1 << n;

    let knownMask = 0;
    let knownValues = 0;
    const activeClues = [];

    for (const g of indices) {
      if (!revealedSet.has(g)) continue;
      const loc = localOf.get(g);
      knownMask |= 1 << loc;
      if (getBit(solMask, loc)) knownValues |= 1 << loc;
      const cl = puzzle.clues[g];
      if (cl && typeof cl.test === 'function') {
        activeClues.push(cl.test);
      }
    }

    const valid = [];
    for (let m = 0; m < totalMasks; m++) {
      if ((m & knownMask) !== knownValues) continue;
      let ok = true;
      for (let j = 0; j < activeClues.length; j++) {
        if (!activeClues[j](m)) { ok = false; break; }
      }
      if (ok) valid.push(m);
    }

    const { allOnes, allZeros } = computeForcedFromMasks(valid, n);
    const forced = allOnes | allZeros;
    for (let b = 0; b < n; b++) {
      const g = indices[b];
      if (!revealedSet.has(g) && ((forced >> b) & 1)) {
        deducible.add(g);
      }
    }
  }

  return deducible;
}

export function getHintCell(revealedSet, puzzle) {
  const deducible = getDeducibleCells(revealedSet, puzzle);
  if (deducible.size === 0) return null;

  const list = Array.from(deducible);
  const chosen = list[0];
  const chosenSectorId = puzzle.clues[chosen]?.sectorId ?? 0;
  const sector = puzzle.sectors[chosenSectorId];

  const contributingClues = [];
  if (sector) {
    for (const rev of sector.indices) {
      if (!revealedSet.has(rev) || !puzzle.clues[rev]) continue;
      const reducedClues = puzzle.clues.slice();
      reducedClues[rev] = null;
      const reducedPuzzle = { ...puzzle, clues: reducedClues };
      const reducedDeducible = getDeducibleCells(revealedSet, reducedPuzzle);
      if (!reducedDeducible.has(chosen)) {
        contributingClues.push(rev);
      }
    }
  }

  return {
    index: chosen,
    isEvidence: Boolean(puzzle.cards[chosen]?.isEvidence),
    contributingClues,
  };
}
