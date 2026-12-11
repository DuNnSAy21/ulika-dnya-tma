// js/cardMinigames.js
// Полноценные стилизованные детективные мини-игры с кинематографичным открытием досье:
// 1) crime_scene — «Найди улики в кадре» (поиск 3 вещдоков на винтажном фото с лупой)
// 2) whodunit — «Кто убийца / Кто вор?» (мини-расследование с 3 подозреваемыми и алиби)
// 3) torn_puzzle — «Собери улику» (пазл 3×2 из разорванного секретного фото/схемы)
// 4) anagram — «Шифр-анаграмма» (винтажная печатная машинка с латунными клавишами)
// 5) film — «Просветка 35мм плёнки» (тёмная фотолаборатория, 3 скрытые метки)
// 6) uv_diary — «УФ-дневник» (ультрафиолетовая лампа + словарь шифров)
// 7) cigarette_case — «Портсигар Синдиката» (физическая укладка сигарет с ASMR-звуками)

import { getCharacterIcon } from './art.js';

const MAX_MINIGAMES_PER_CASE = 2;

export const ALL_MINIGAME_TYPES = [
  'crime_scene',
  'whodunit',
  'torn_puzzle',
  'anagram',
  'fingerprint',
  'radio_tap',
  'forgery',
  'film',
  'uv_diary',
  'cigarette_case',
  'wiretap_cipher',
  'chemical_lab',
  'lockpick_tumbler',
];

export function shouldTriggerCardMinigame(card, state) {
  if (!card || card.minigameDone) return false;
  if (!state || state.status !== 'playing') return false;
  // Экспертиза запускается строго из помеченных карточек дела (п. 15)!
  return Boolean(card.hasForensic);
}

export function pickCardMinigameType(card) {
  const id = (card?.id || '').toLowerCase();
  const kind = card?.kind || 'item';

  if (['filmreel', 'camera', 'lantern', 'mirror', 'spyglass', 'lighthouse'].includes(id)) {
    return Math.random() < 0.5 ? 'film' : 'crime_scene';
  }
  if (['diary', 'letter', 'scroll', 'ticket', 'pen', 'waxstamp', 'blueprint'].includes(id)) {
    const p = ['uv_diary', 'forgery', 'torn_puzzle'];
    return p[Math.floor(Math.random() * p.length)];
  }
  if (['phone', 'watch', 'compass', 'sextant', 'hourglass', 'telegram', 'cryptographer'].includes(id)) {
    return Math.random() < 0.55 ? 'wiretap_cipher' : 'radio_tap';
  }
  if (['key', 'padlock', 'safe', 'vault', 'briefcase', 'clockmaker'].includes(id)) {
    return Math.random() < 0.65 ? 'lockpick_tumbler' : 'anagram';
  }
  if (['poison', 'perfume', 'flask', 'teacup', 'decanter', 'apothecary', 'doctor', 'scales'].includes(id)) {
    return Math.random() < 0.65 ? 'chemical_lab' : 'fingerprint';
  }
  if (['cigarbox', 'pipe', 'salon'].includes(id)) {
    return 'cigarette_case';
  }
  if (['revolver', 'handcuffs', 'ring', 'locket', 'loupe', 'glove'].includes(id)) {
    return Math.random() < 0.55 ? 'fingerprint' : 'crime_scene';
  }
  if (kind === 'suspect') {
    const suspPool = ['whodunit', 'fingerprint', 'forgery', 'crime_scene', 'wiretap_cipher', 'lockpick_tumbler'];
    return suspPool[Math.floor(Math.random() * suspPool.length)];
  }
  return ALL_MINIGAME_TYPES[Math.floor(Math.random() * ALL_MINIGAME_TYPES.length)];
}

const META_BY_TYPE = {
  crime_scene: { kicker: 'ФОТОЭКСПЕРТИЗА КАДРА', title: 'НАЙДИ УЛИКИ В КАДРЕ', seal: 'КАДР', time: 28 },
  whodunit: { kicker: 'ОПЕРАТИВНЫЙ ДОПРОС', title: 'ВЫЧИСЛИ ПРЕСТУПНИКА', seal: 'ДЕЛО', time: 28 },
  torn_puzzle: { kicker: 'РЕСТАВРАЦИЯ ДОСЬЕ', title: 'СОБЕРИ РАЗОРВАННУЮ УЛИКУ', seal: 'АРХИВ', time: 28 },
  anagram: { kicker: 'КРИПТОГРАФИЯ СИНДИКАТА', title: 'ШИФР-АНАГРАММА', seal: 'ШИФР', time: 26 },
  fingerprint: { kicker: 'ДАКТИЛОСКОПИЯ', title: 'СВЕРКА ОТПЕЧАТКА', seal: 'СЛЕД', time: 26 },
  radio_tap: { kicker: 'РАДИОПЕРЕХВАТ', title: 'НАСТРОЙКА ВОЛНЫ', seal: 'ЭФИР', time: 24 },
  forgery: { kicker: 'ГРАФОЛОГИЯ И БАНК', title: 'НАЙДИ ФАЛЬШИВКУ', seal: 'ПОДЛОГ', time: 24 },
  film: { kicker: 'ФОТОЛАБОРАТОРИЯ', title: 'ПРОСВЕТКА 35ММ ПЛЁНКИ', seal: 'ПЛЁНКА', time: 24 },
  uv_diary: { kicker: 'УФ-КРИМИНАЛИСТИКА', title: 'ДНЕВНИК ПОД УЛЬТРАФИОЛЕТОМ', seal: 'УФ-КОД', time: 26 },
  cigarette_case: { kicker: 'ОСМОТР ВЕЩДОКА', title: 'ПОРТСИГАР СИНДИКАТА', seal: 'ВЕЩДОК', time: 24 },
  wiretap_cipher: { kicker: 'ТЕЛЕГРАФНЫЙ ПЕРЕХВАТ', title: 'ЛЕНТА АЗБУКИ МОРЗЕ', seal: 'МОРЗЕ', time: 28 },
  chemical_lab: { kicker: 'ТОКСИКОЛОГИЯ', title: 'ХИМИЧЕСКИЙ АНАЛИЗ', seal: 'ЛАБ', time: 28 },
  lockpick_tumbler: { kicker: 'МЕХАНИКА ЗАМКА', title: 'ВЗЛОМ ЦИЛИНДРА (4 ШТИФТА)', seal: 'ЗАМОК', time: 28 },
};

export function launchCardMinigame({
  card,
  isEvidence = true,
  linkedHint = null,
  forensicPasses = 0,
  forceType = null,
  standalone = false,
  audio,
  haptic,
  onUsePass,
  onWin,
  onLose,
  onClose,
}) {
  const type = forceType || pickCardMinigameType(card);
  const meta = META_BY_TYPE[type] || META_BY_TYPE.crime_scene;
  const existing = document.getElementById('card-minigame-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'card-minigame-overlay';
  overlay.className = 'cmg-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  let timerId = null;
  let timerStarted = false;
  let finished = false;
  const cleanupCallbacks = [];
  const maxTime = meta.time;
  let timeLeft = maxTime;

  const cleanup = () => {
    if (timerId) clearInterval(timerId);
    cleanupCallbacks.forEach((fn) => { try { fn(); } catch {} });
    overlay.classList.remove('is-open');
    overlay.classList.add('is-closing');
    setTimeout(() => overlay.remove(), 340);
  };

  const verdictLabel = isEvidence ? 'УЛИКА' : 'ЧИСТ';
  const baseVerdictText = standalone
    ? `Экспертиза «${meta.title}» успешно пройдена!`
    : isEvidence
      ? `Экспертиза «${card.name}» завершена: обнаружен скрытый след — ставь штамп УЛИКА.`
      : `Экспертиза «${card.name}» завершена: следов нет — ставь штамп ЧИСТ.`;
  const fullHintText = linkedHint ? `${baseVerdictText} Доп. зацепка: ${linkedHint}` : baseVerdictText;

  const showOutcomeStamp = (text, isWin) => {
    const stamp = overlay.querySelector('#cmg-outcome-stamp');
    if (!stamp) return;
    stamp.textContent = text;
    stamp.classList.toggle('is-win', isWin);
    stamp.classList.toggle('is-lose', !isWin);
    stamp.classList.add('is-stamped');
  };

  const finishWin = (customNote = null) => {
    if (finished) return;
    finished = true;
    if (timerId) clearInterval(timerId);
    audio?.playEvidence?.();
    audio?.playArrestStamp?.();
    haptic?.('success');
    overlay.querySelector('.cmg-card')?.classList.add('is-success-flash');
    showOutcomeStamp(standalone ? 'РАСКРЫТО' : `ВЕРДИКТ: ${verdictLabel}`, true);
    setTimeout(() => {
      cleanup();
      onWin?.(customNote || fullHintText, type);
    }, 680);
  };

  const finishLose = (reason) => {
    if (finished) return;
    finished = true;
    if (timerId) clearInterval(timerId);
    audio?.playCardBurn?.();
    haptic?.('error');
    overlay.querySelector('.cmg-card')?.classList.add('is-fail-shake');
    showOutcomeStamp(standalone ? 'ПРОВАЛ' : 'УЛИКА СГОРЕЛА', false);
    setTimeout(() => {
      cleanup();
      onLose?.(reason, type);
    }, 660);
  };

  const penalizeTime = (sec = 3) => {
    timeLeft = Math.max(1, timeLeft - sec);
    const timerEl = overlay.querySelector('#cmg-timer');
    const timeFillEl = overlay.querySelector('#cmg-time-fill');
    if (timerEl) {
      timerEl.textContent = `${timeLeft}с`;
      timerEl.classList.add('is-urgent');
    }
    if (timeFillEl) {
      timeFillEl.style.width = `${Math.max(0, Math.round((timeLeft / maxTime) * 100))}%`;
    }
  };

  overlay.innerHTML = `
    <!-- Кинематографичная обложка секретного конверта с сургучной печатью -->
    <div class="cmg-intro-dossier" id="cmg-intro-dossier" aria-hidden="true">
      <div class="cmg-dossier-cover">
        <span class="cmg-dossier-top-stamp">СОВЕРШЕННО СЕКРЕТНО · СИНДИКАТ</span>
        <img class="cmg-dossier-seal" src="assets/wax-seal-red.png" alt="">
        <div class="cmg-dossier-cover-title">${meta.title}</div>
        <div class="cmg-dossier-cover-sub">${standalone ? 'ОПЕРАТИВНОЕ ИСПЫТАНИЕ' : `ДОСЬЕ: ${card?.name || 'УЛИКА'}`}</div>
      </div>
    </div>

    <!-- Рабочий стол экспертизы -->
    <div class="cmg-card cmg-type-${type}" id="cmg-card">
      <span class="modal-bracket br-tl" aria-hidden="true"></span>
      <span class="modal-bracket br-tr" aria-hidden="true"></span>
      <span class="modal-bracket br-bl" aria-hidden="true"></span>
      <span class="modal-bracket br-br" aria-hidden="true"></span>

      <div class="cmg-outcome-stamp" id="cmg-outcome-stamp" aria-hidden="true"></div>

      <div class="cmg-header">
        <div class="cmg-title-group">
          <span class="cmg-kicker">${meta.kicker}</span>
          <h2 class="cmg-title">${meta.title}</h2>
        </div>
        <div class="cmg-timer-wrap">
          <span id="cmg-timer" class="cmg-timer is-waiting tabular-nums" title="Таймер начнётся после первого действия">${timeLeft}с</span>
        </div>
      </div>

      <div class="cmg-time-track" aria-hidden="true">
        <div id="cmg-time-fill" class="cmg-time-fill" style="width:100%"></div>
      </div>

      <div id="cmg-body" class="cmg-body"></div>

      <div class="cmg-footer">
        <span class="cmg-card-label">${standalone ? 'РЕЖИМ: <strong>ИСПЫТАНИЕ</strong>' : `ДОСЬЕ: <strong>${card?.name || ''}</strong>`}</span>
        <div class="cmg-footer-actions">
          ${!standalone && forensicPasses > 0 ? `<button type="button" id="cmg-use-pass" class="cmg-pass-btn">Отмычка (${forensicPasses})</button>` : ''}
          ${standalone ? `<button type="button" id="cmg-close-standalone" class="cmg-pass-btn is-muted">Выход</button>` : ''}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  audio?.playModalOpen?.();
  haptic?.('impact');

  const introEl = overlay.querySelector('#cmg-intro-dossier');
  const cardEl = overlay.querySelector('#cmg-card');
  const timerEl = overlay.querySelector('#cmg-timer');
  const timeFillEl = overlay.querySelector('#cmg-time-fill');
  const bodyEl = overlay.querySelector('#cmg-body');
  const passBtn = overlay.querySelector('#cmg-use-pass');
  const closeBtn = overlay.querySelector('#cmg-close-standalone');

  // Плавная двухфазная анимация открытия: конверт с печатью -> раскрытие стола экспертизы
  requestAnimationFrame(() => {
    overlay.classList.add('is-open');
    introEl?.classList.add('is-show');
  });

  setTimeout(() => {
    audio?.playPaperSlide?.(1.0);
    introEl?.classList.add('is-unfolding');
    cardEl?.classList.add('is-revealed');
  }, 560);

  setTimeout(() => {
    introEl?.remove();
  }, 940);

  if (passBtn) {
    passBtn.addEventListener('click', () => {
      if (finished) return;
      onUsePass?.();
      finishWin(`Отмычка эксперта сработала! «${card.name}» — ${verdictLabel}.`);
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (finished) return;
      finished = true;
      if (timerId) clearInterval(timerId);
      cleanup();
      onClose?.(type);
    });
  }

  // Таймер НЕ идёт сразу — запускается только при первом действии игрока внутри поля игры (#cmg-body)!
  const startTimerOnFirstAction = () => {
    if (timerStarted || finished) return;
    timerStarted = true;
    timerEl?.classList.remove('is-waiting');
    timerId = setInterval(() => {
      if (finished) return;
      timeLeft -= 1;
      if (timerEl) {
        timerEl.textContent = `${Math.max(0, timeLeft)}с`;
        timerEl.classList.toggle('is-urgent', timeLeft <= 5);
      }
      if (timeFillEl) {
        timeFillEl.style.width = `${Math.max(0, Math.round((timeLeft / maxTime) * 100))}%`;
      }
      if (timeLeft <= 5 && timeLeft > 0) {
        audio?.playDialTick?.();
      }
      if (timeLeft <= 0) {
        finishLose('Время экспертизы истекло!');
      }
    }, 1000);
  };

  if (bodyEl) {
    const onBodyInteract = () => startTimerOnFirstAction();
    bodyEl.addEventListener('pointerdown', onBodyInteract, { capture: true });
    bodyEl.addEventListener('input', onBodyInteract, { capture: true });
  }

  if (type === 'crime_scene') {
    _mountCrimeSceneMinigame(bodyEl, { audio, haptic, finishWin, penalizeTime });
  } else if (type === 'whodunit') {
    _mountWhodunitMinigame(bodyEl, { audio, haptic, finishWin, finishLose });
  } else if (type === 'torn_puzzle') {
    _mountTornPuzzleMinigame(bodyEl, { audio, haptic, finishWin });
  } else if (type === 'anagram') {
    _mountAnagramMinigame(bodyEl, { audio, haptic, finishWin });
  } else if (type === 'fingerprint') {
    _mountFingerprintMinigame(bodyEl, { audio, haptic, finishWin, finishLose });
  } else if (type === 'radio_tap') {
    _mountRadioTapMinigame(bodyEl, { audio, haptic, finishWin, registerCleanup: (fn) => cleanupCallbacks.push(fn) });
  } else if (type === 'forgery') {
    _mountForgeryMinigame(bodyEl, { audio, haptic, finishWin, finishLose });
  } else if (type === 'film') {
    _mountFilmMinigame(bodyEl, { isEvidence, audio, haptic, finishWin });
  } else if (type === 'uv_diary') {
    _mountUvDiaryMinigame(bodyEl, { isEvidence, audio, haptic, finishWin, finishLose });
  } else if (type === 'wiretap_cipher') {
    _mountWiretapCipherMinigame(bodyEl, { audio, haptic, finishWin, penalizeTime });
  } else if (type === 'chemical_lab') {
    _mountChemicalLabMinigame(bodyEl, { audio, haptic, finishWin, finishLose });
  } else if (type === 'lockpick_tumbler') {
    _mountLockpickTumblerMinigame(bodyEl, { audio, haptic, finishWin, penalizeTime });
  } else {
    _mountCigaretteCaseMinigame(bodyEl, { audio, haptic, finishWin });
  }
}

/**
 * Настоящая оптическая лупа / УФ-лампа (п. 14):
 * - Без лупы скрытый слой полностью невидим (clip-path: circle(0px)).
 * - На телефоне (touch) центр лупы смещён ВЫШЕ пальца на 68px, чтобы палец не закрывал обзор.
 * - На ПК (mouse) центр лупы точно следует за курсором.
 */
function _bindOpticSpotlight(stageEl, revealLayerEl, ringEl, vignetteEl, { radius = 56, mode = 'loupe' } = {}) {
  const ringHalf = radius;
  if (revealLayerEl) {
    revealLayerEl.style.clipPath = 'circle(0px at 50% 50%)';
  }

  const updateAt = (e) => {
    const r = stageEl.getBoundingClientRect();
    const isTouch = e.pointerType === 'touch';
    const offsetY = isTouch ? -68 : 0;
    const px = Math.max(0, Math.min(r.width, e.clientX - r.left));
    const py = Math.max(0, Math.min(r.height, e.clientY - r.top + offsetY));

    if (revealLayerEl) {
      revealLayerEl.style.clipPath = `circle(${radius}px at ${px.toFixed(1)}px ${py.toFixed(1)}px)`;
    }
    if (ringEl) {
      ringEl.style.opacity = '1';
      ringEl.style.width = `${radius * 2}px`;
      ringEl.style.height = `${radius * 2}px`;
      ringEl.style.transform = `translate3d(${(px - ringHalf).toFixed(1)}px, ${(py - ringHalf).toFixed(1)}px, 0)`;
    }
    if (vignetteEl) {
      if (mode === 'uv') {
        vignetteEl.style.background = `radial-gradient(circle ${radius + 6}px at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(138, 92, 255, 0.14) 0%, rgba(16, 10, 30, 0.88) 78%, rgba(8, 6, 14, 0.98) 100%)`;
      } else if (mode === 'film') {
        vignetteEl.style.background = `radial-gradient(circle ${radius + 6}px at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255, 224, 150, 0.08) 0%, rgba(12, 7, 7, 0.92) 78%, rgba(6, 4, 6, 0.99) 100%)`;
      } else {
        vignetteEl.style.background = `radial-gradient(circle ${radius + 4}px at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255, 236, 190, 0.06) 0%, rgba(10, 7, 5, 0.92) 76%, rgba(6, 4, 3, 0.99) 100%)`;
      }
    }
  };

  stageEl.addEventListener('pointerdown', (e) => {
    updateAt(e);
  });
  stageEl.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || e.buttons > 0 || e.pointerType === 'touch') {
      updateAt(e);
    }
  });
  stageEl.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') {
      if (revealLayerEl) revealLayerEl.style.clipPath = 'circle(0px at 50% 50%)';
      if (ringEl) ringEl.style.opacity = '0';
      if (vignetteEl) vignetteEl.style.background = 'rgba(6, 4, 3, 0.98)';
    }
  });
}

/* ==================== 1. НАЙДИ УЛИКИ В КАДРЕ (HIDDEN OBJECT + ЛАТУННАЯ ЛУПА) ==================== */
const SCENE_ITEMS_POOL = [
  { id: 'key', name: 'Ключ' },
  { id: 'ring', name: 'Перстень' },
  { id: 'revolver', name: 'Револьвер' },
  { id: 'poison', name: 'Яд' },
  { id: 'watch', name: 'Часы' },
  { id: 'compass', name: 'Компас' },
  { id: 'pipe', name: 'Трубка' },
  { id: 'letter', name: 'Письмо' },
  { id: 'locket', name: 'Медальон' },
  { id: 'ticket', name: 'Билет' },
  { id: 'candle', name: 'Свеча' },
  { id: 'handcuffs', name: 'Наручники' },
  { id: 'perfume', name: 'Флакон' },
  { id: 'pen', name: 'Перо' },
  { id: 'loupe', name: 'Лупа' },
  { id: 'hourglass', name: 'Песочные' },
  { id: 'padlock', name: 'Замок' },
  { id: 'teacup', name: 'Чашка' },
  { id: 'flask', name: 'Фляга' },
  { id: 'waxstamp', name: 'Печать' },
];

const SCENE_BACKDROPS = [
  { name: 'КАБИНЕТ', bg: 'assets/wood-desk.jpg', tint: 'rgba(218, 186, 132, 0.72)' },
  { name: 'АРХИВ', bg: 'assets/dossier-paper.jpg', tint: 'rgba(226, 202, 156, 0.78)' },
  { name: 'ЗЕЛЁНЫЙ САЛОН', bg: 'assets/emerald-felt.jpg', tint: 'rgba(182, 204, 178, 0.62)' },
  { name: 'ЭКСПРЕСС', bg: 'assets/crimson-velvet.jpg', tint: 'rgba(218, 178, 152, 0.66)' },
];

function _mountCrimeSceneMinigame(bodyEl, { audio, haptic, finishWin, penalizeTime }) {
  const backdrop = SCENE_BACKDROPS[Math.floor(Math.random() * SCENE_BACKDROPS.length)];
  const picked = SCENE_ITEMS_POOL.slice().sort(() => Math.random() - 0.5).slice(0, 8);
  const targets = picked.slice(0, 3);
  const targetIds = new Set(targets.map((t) => t.id));
  const foundIds = new Set();

  const slots = [
    { x: 16, y: 24 }, { x: 42, y: 21 }, { x: 69, y: 23 }, { x: 86, y: 45 },
    { x: 18, y: 69 }, { x: 46, y: 54 }, { x: 74, y: 74 }, { x: 35, y: 81 },
  ].sort(() => Math.random() - 0.5);

  const placed = picked.map((item, i) => ({
    ...item,
    x: slots[i].x + (Math.random() * 6 - 3),
    y: slots[i].y + (Math.random() * 6 - 3),
    rot: Math.floor(Math.random() * 34 - 17),
    scale: (0.88 + Math.random() * 0.22).toFixed(2),
    isTarget: targetIds.has(item.id),
  }));

  bodyEl.innerHTML = `
    <p class="cmg-desc">Без лупы кадр скрыт во тьме! Води лупой по фото и нажми на <strong>3 нужные улики</strong> (промах: −3 сек):</p>
    <div class="cmg-scene-checklist">
      ${targets.map((t) => `
        <span class="cmg-scene-chip" data-tid="${t.id}">
          <span class="cmg-scene-chip-ico">${getCharacterIcon(t.id, '')}</span>
          <span>${t.name}</span>
        </span>
      `).join('')}
    </div>
    <div class="cmg-scene-frame is-darkroom" id="cmg-scene-frame" style="--scene-bg:url('${backdrop.bg}');--scene-tint:${backdrop.tint}">
      <div class="cmg-scene-blinds" aria-hidden="true"></div>
      <div class="cmg-scene-grain" aria-hidden="true"></div>
      <div class="cmg-scene-crosshair" aria-hidden="true"><span>${backdrop.name} · 1928</span><span>ВОДИ ЛУПОЙ</span></div>
      <div class="cmg-optic-reveal-layer" id="cmg-scene-reveal">
        ${placed.map((p) => `
          <button type="button" class="cmg-scene-obj" data-id="${p.id}" data-target="${p.isTarget}"
            style="left:${p.x}%;top:${p.y}%;--obj-rot:${p.rot}deg;--obj-scale:${p.scale}">
            ${getCharacterIcon(p.id, p.name)}
          </button>
        `).join('')}
      </div>
      <div class="cmg-scene-vignette is-total-dark" id="cmg-scene-vignette" aria-hidden="true"></div>
      <div class="cmg-loupe-ring" id="cmg-loupe-ring" aria-hidden="true"></div>
    </div>
  `;

  const frame = bodyEl.querySelector('#cmg-scene-frame');
  const revealLayer = bodyEl.querySelector('#cmg-scene-reveal');
  const vignette = bodyEl.querySelector('#cmg-scene-vignette');
  const loupeRing = bodyEl.querySelector('#cmg-loupe-ring');

  _bindOpticSpotlight(frame, revealLayer, loupeRing, vignette, { radius: 54, mode: 'loupe' });

  bodyEl.querySelectorAll('.cmg-scene-obj').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      if (btn.classList.contains('is-found')) return;
      if (btn.dataset.target === 'true') {
        btn.classList.add('is-found');
        foundIds.add(id);
        bodyEl.querySelector(`.cmg-scene-chip[data-tid="${id}"]`)?.classList.add('is-done');
        audio?.playSlotSnap?.(foundIds.size);
        haptic?.('success');
        if (foundIds.size >= targets.length) {
          finishWin();
        }
      } else {
        btn.classList.add('is-miss');
        setTimeout(() => btn.classList.remove('is-miss'), 420);
        audio?.playError?.();
        haptic?.('warning');
        penalizeTime(3);
      }
    });
  });
}

/* ==================== 2. КТО УБИЙЦА / КТО ВОР? (ПРОЦЕДУРНЫЙ ГЕНЕРАТОР МИНИ-ДЕЛ) ==================== */
const WHODUNIT_SUSPECTS = [
  { id: 'butler', name: 'Дворецкий' },
  { id: 'widow', name: 'Вдова' },
  { id: 'apothecary', name: 'Аптекарь' },
  { id: 'banker', name: 'Банкир' },
  { id: 'courier', name: 'Курьер' },
  { id: 'diva', name: 'Прима' },
  { id: 'baron', name: 'Барон' },
  { id: 'maestro', name: 'Маэстро' },
  { id: 'doctor', name: 'Врач' },
  { id: 'jeweler', name: 'Ювелир' },
  { id: 'magician', name: 'Иллюзионист' },
  { id: 'guard', name: 'Охранник' },
  { id: 'captain', name: 'Капитан' },
  { id: 'helmsman', name: 'Штурман' },
  { id: 'reporter', name: 'Репортёр' },
  { id: 'archivist', name: 'Архивариус' },
  { id: 'diplomat', name: 'Дипломат' },
  { id: 'aviator', name: 'Авиатор' },
  { id: 'professor', name: 'Профессор' },
  { id: 'tailor', name: 'Портной' },
  { id: 'gambler', name: 'Шулер' },
  { id: 'bartender', name: 'Бармен' },
];

const WHODUNIT_TEMPLATES = [
  {
    badge: 'КТО УБИЙЦА?',
    fact: (t) => `Экспертиза: яд подсыпали в чай в ${t}, а чашку держали левой рукой.`,
    guiltyQuote: (t) => `Я подал ему чай ровно в ${t} левой рукой — но я клал туда только сахар!`,
    innocentQuotes: [
      (t) => `В ${t} я уже заперся в номере, к тому же у меня перебинтована левая рука.`,
      () => 'Я пью только чёрный кофе и к чайному столику даже не подходил.',
    ],
  },
  {
    badge: 'КТО ВОР?',
    fact: (t) => `Факт: сейф открыли в ${t} родным ключом, а на ковре осталась свежая глина из сада.`,
    guiltyQuote: (t) => `Около ${t} я срезал путь через сад, чтобы вернуть ключ управляющему.`,
    innocentQuotes: [
      () => 'Я просидел весь вечер в зале — взгляните, мои туфли идеально чистые.',
      (t) => `В ${t} я был на верхнем этаже с тремя свидетелями и ключ в руках не держал.`,
    ],
  },
  {
    badge: 'КТО УБИЙЦА?',
    fact: () => 'Факт: выстрел прозвучал из ложи №7. На перчатке убийцы — запах сигар и следы пороха.',
    guiltyQuote: () => 'Я курил сигару в ложе №7, но ушёл за минуту до выстрела… хотя перчатку обронил там.',
    innocentQuotes: [
      () => 'Я не выношу табачный дым и в момент выстрела находился в холле у всех на виду.',
      () => 'Я был на сцене и прибежал в ложу уже после крика охраны.',
    ],
  },
  {
    badge: 'КТО ВОР?',
    fact: () => 'Факт: рубин подменили фальшивкой за 5 минут до торгов. На стекле — белая гримёрная пудра.',
    guiltyQuote: () => 'Я лишь поправил бархат у витрины перед выходом — пудра осыпалась с моих манжет.',
    innocentQuotes: [
      () => 'Я проверял витрину ещё утром, а перед аукционом пил воду в буфете.',
      () => 'Я стоял снаружи у входа и проверял пригласительные гостей.',
    ],
  },
  {
    badge: 'КТО ВОР?',
    fact: () => 'Факт: из архива пропала папка №13. Запись сделана синей ручкой, а замок пахнет машинным маслом.',
    guiltyQuote: () => 'Я заходил в архив за картой — руки были в масле после мотора, расписался синей ручкой.',
    innocentQuotes: [
      () => 'Я пишу исключительно чёрной тушью, и ключи сдал на пост ещё до заката.',
      () => 'Я вообще не спускался в подвал архива — подписывал бумаги наверху.',
    ],
  },
  {
    badge: 'КТО ВОР?',
    fact: () => 'Факт: чертежи вынесли в длинном футляре. Преступник заметно хромает на правую ногу.',
    guiltyQuote: () => 'Я подвернул правую ногу и ношу с собой футляр от скрипки — но внутри лишь карты!',
    innocentQuotes: [
      () => 'У меня болит правое колено, но в руках была только тонкая кожаная папка.',
      () => 'Я нёс длинный рулон ткани, но на ноги никогда в жизни не жаловался.',
    ],
  },
  {
    badge: 'КТО УБИЙЦА?',
    fact: (t) => `Факт: жертву столкнули с палубы в ${t}. На перилах осталась золотая нить от парадного мундира.`,
    guiltyQuote: (t) => `В ${t} я стоял у перил на носу — золотая нить с моего рукава могла зацепиться случайно!`,
    innocentQuotes: [
      () => 'На мне обычное шерстяное пальто без галунов, я снимал маяк с кормы.',
      (t) => `В ${t} я был на мостике с двумя матросами, и мой мундир полностью цел.`,
    ],
  },
  {
    badge: 'КТО ВОР?',
    fact: () => 'Факт: подлинник картины вырезали лезвием. В раме застрял обрывок зелёного бархата и билет на ночной поезд.',
    guiltyQuote: () => 'У меня действительно зелёный бархатный пиджак и билет на ночной поезд — я просто спешил!',
    innocentQuotes: [
      () => 'Я никуда не уезжаю этой ночью и одет в серый твидовый костюм.',
      () => 'Я не был в галерее после закрытия — ужинал в ресторане через дорогу.',
    ],
  },
  {
    badge: 'КТО УБИЙЦА?',
    fact: (t) => `Факт: часы жертвы разбились ровно в ${t} при падении. Убийца оставил на ковре пепел кубинской сигары.`,
    guiltyQuote: (t) => `Да, я курил кубинскую сигару в кабинете около ${t}, но он был ещё жив, когда я вышел!`,
    innocentQuotes: [
      (t) => `В ${t} я разговаривал по междугороднему телефону на ресепшене — телефонистка подтвердит.`,
      () => 'Я вообще не курю и зашёл в кабинет только после приезда полиции.',
    ],
  },
];

function _mountWhodunitMinigame(bodyEl, { finishWin, finishLose }) {
  const tpl = WHODUNIT_TEMPLATES[Math.floor(Math.random() * WHODUNIT_TEMPLATES.length)];
  const times = ['22:45', '23:10', '23:40', '00:15', '01:30', '02:05'];
  const timeStr = times[Math.floor(Math.random() * times.length)];
  const trio = WHODUNIT_SUSPECTS.slice().sort(() => Math.random() - 0.5).slice(0, 3);

  const suspects = [
    { ...trio[0], quote: tpl.guiltyQuote(timeStr), guilty: true },
    { ...trio[1], quote: tpl.innocentQuotes[0](timeStr), guilty: false },
    { ...trio[2], quote: tpl.innocentQuotes[1](timeStr), guilty: false },
  ].sort(() => Math.random() - 0.5);

  bodyEl.innerHTML = `
    <div class="cmg-whodunit-fact">
      <span class="cmg-whodunit-badge">${tpl.badge}</span>
      <p>${tpl.fact(timeStr)}</p>
    </div>
    <p class="cmg-desc">Сверь показания с фактом экспертизы и нажми на виновного:</p>
    <div class="cmg-suspects-list">
      ${suspects.map((s, idx) => `
        <button type="button" class="cmg-suspect-card" data-guilty="${s.guilty}" data-idx="${idx}">
          <div class="cmg-suspect-avatar">${getCharacterIcon(s.id, s.name)}</div>
          <div class="cmg-suspect-copy">
            <strong class="cmg-suspect-name">${s.name}</strong>
            <span class="cmg-suspect-quote">«${s.quote}»</span>
          </div>
        </button>
      `).join('')}
    </div>
  `;

  bodyEl.querySelectorAll('.cmg-suspect-card').forEach((cardBtn) => {
    cardBtn.addEventListener('click', () => {
      if (cardBtn.dataset.guilty === 'true') {
        cardBtn.classList.add('is-guilty-hit');
        finishWin();
      } else {
        cardBtn.classList.add('is-wrong-pick');
        finishLose('Неверное обвинение — преступник скрылся!');
      }
    });
  });
}

/* ==================== 3. СОБЕРИ РАЗОРВАННУЮ УЛИКУ (ПАЗЛ 3×2 С DRAG & SWAP) ==================== */
const PUZZLE_MOTIFS = [
  { id: 'safe', title: 'СЕЙФ №13', code: 'A-409' },
  { id: 'revolver', title: 'ВЕЩДОК №7', code: 'R-218' },
  { id: 'compass', title: 'МАРШРУТ', code: 'N-084' },
  { id: 'key', title: 'КЛЮЧ ТАЙНЫ', code: 'K-912' },
  { id: 'ring', title: 'ПЕРСТЕНЬ', code: 'G-771' },
  { id: 'watch', title: 'ХРОНОМЕТР', code: 'T-114' },
  { id: 'poison', title: 'ЯД СИНДИКАТА', code: 'X-305' },
  { id: 'diary', title: 'ДНЕВНИК', code: 'D-620' },
  { id: 'locket', title: 'МЕДАЛЬОН', code: 'M-512' },
  { id: 'camera', title: 'КАМЕРА', code: 'F-889' },
  { id: 'letter', title: 'ШИФРОГРАММА', code: 'L-207' },
  { id: 'sextant', title: 'СЕКСТАНТ', code: 'S-741' },
];

function _mountTornPuzzleMinigame(bodyEl, { audio, haptic, finishWin }) {
  const motif = PUZZLE_MOTIFS[Math.floor(Math.random() * PUZZLE_MOTIFS.length)];
  const cols = 3;
  const rows = 2;
  const total = cols * rows;

  let order = [0, 1, 2, 3, 4, 5];
  for (let g = 0; g < 12; g++) {
    order.sort(() => Math.random() - 0.5);
    if (order.filter((v, i) => v === i).length <= 1) break;
  }

  let selectedPos = null;

  bodyEl.innerHTML = `
    <p class="cmg-desc">Собери разорванный снимок <strong>«${motif.title}»</strong>: перетащи фрагмент или нажми на два, чтобы поменять местами.</p>
    <div class="cmg-puzzle-board" id="cmg-puzzle-board"></div>
    <div class="cmg-puzzle-hint">СОВПАЛО ФРАГМЕНТОВ: <strong id="cmg-puzzle-count" class="tabular-nums">0/6</strong></div>
  `;

  const boardEl = bodyEl.querySelector('#cmg-puzzle-board');
  const countEl = bodyEl.querySelector('#cmg-puzzle-count');

  const pieceMeta = [
    { corner: '⌜', tag: 'ДОСЬЕ' },
    { corner: '─', tag: motif.title },
    { corner: '⌝', tag: motif.code },
    { corner: '⌞', tag: 'СЛЕД' },
    { corner: '─', tag: 'УЛИКА' },
    { corner: '⌟', tag: 'ПЕЧАТЬ' },
  ];

  const swapSlots = (a, b) => {
    if (a === b || a < 0 || b < 0 || a >= total || b >= total) return;
    [order[a], order[b]] = [order[b], order[a]];
    selectedPos = null;
    audio?.playSlotSnap?.(order.filter((v, i) => v === i).length);
    haptic?.('select');
    renderPuzzle();
    if (order.every((v, i) => v === i)) {
      audio?.playSafeUnlock?.();
      finishWin();
    }
  };

  const renderPuzzle = () => {
    const matched = order.filter((pieceId, slotIdx) => pieceId === slotIdx).length;
    if (countEl) countEl.textContent = `${matched}/${total}`;

    boardEl.innerHTML = order.map((pieceId, slotIdx) => {
      const m = pieceMeta[pieceId];
      const isRight = pieceId === slotIdx;
      const isSel = selectedPos === slotIdx;
      const col = pieceId % cols;
      const row = Math.floor(pieceId / cols);
      return `
        <div class="cmg-puzzle-tile ${isRight ? 'is-right' : ''} ${isSel ? 'is-selected' : ''}" data-slot="${slotIdx}">
          <span class="cmg-tile-bg" style="background-position:${col * 50}% ${row * 100}%"></span>
          <span class="cmg-tile-art" style="--tx:${-col * 100}%;--ty:${-row * 100}%">
            <img src="assets/icons/${motif.id}.png" alt="">
          </span>
          <span class="cmg-tile-corner">${m.corner}</span>
          <span class="cmg-tile-tag">${m.tag}</span>
          <span class="cmg-tile-num tabular-nums">${pieceId + 1}</span>
        </div>
      `;
    }).join('');

    boardEl.querySelectorAll('.cmg-puzzle-tile').forEach((tile) => {
      const slotIdx = Number(tile.dataset.slot);
      let drag = null;

      tile.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        tile.setPointerCapture(e.pointerId);
        drag = { sx: e.clientX, sy: e.clientY, moved: false };
        tile.classList.add('is-dragging');
        audio?.playPaperSlide?.(1.0 + slotIdx * 0.03);
      });

      tile.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.sx;
        const dy = e.clientY - drag.sy;
        if (Math.hypot(dx, dy) > 8) drag.moved = true;
        if (drag.moved) {
          tile.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
        }
      });

      const endTile = (e) => {
        if (!drag) return;
        const wasMoved = drag.moved;
        drag = null;
        tile.classList.remove('is-dragging');
        tile.style.transform = '';

        if (wasMoved) {
          const hit = document.elementsFromPoint(e.clientX, e.clientY)
            .map((el) => el.closest?.('.cmg-puzzle-tile'))
            .find((t) => t && t !== tile);
          if (hit) {
            swapSlots(slotIdx, Number(hit.dataset.slot));
          }
          return;
        }

        haptic?.('select');
        if (selectedPos === null) {
          selectedPos = slotIdx;
          renderPuzzle();
        } else if (selectedPos === slotIdx) {
          selectedPos = null;
          renderPuzzle();
        } else {
          swapSlots(selectedPos, slotIdx);
        }
      };

      tile.addEventListener('pointerup', endTile);
      tile.addEventListener('pointercancel', endTile);
    });
  };

  renderPuzzle();
}

/* ==================== 4. ШИФР-АНАГРАММА (40+ СЛОВ + ПОДСКАЗКА БУКВЫ) ==================== */
const ANAGRAM_BANK = [
  { word: 'АЛИБИ', clue: 'Доказательство невиновности подозреваемого' },
  { word: 'ОРДЕР', clue: 'Официальный документ на арест Главаря' },
  { word: 'УЛИКА', clue: 'Главная зацепка на месте преступления' },
  { word: 'ДОСЬЕ', clue: 'Секретная папка с материалами на фигуранта' },
  { word: 'АРХИВ', clue: 'Хранилище старых раскрытых дел' },
  { word: 'ШПИОН', clue: 'Тайный агент внутри Синдиката' },
  { word: 'МОТИВ', clue: 'Скрытая причина совершения преступления' },
  { word: 'СЛЕДЫ', clue: 'Отпечатки, оставленные преступником на полу' },
  { word: 'КЛЮЧИ', clue: 'Связка, открывающая тайник без взлома' },
  { word: 'ТАЙНА', clue: 'То, что скрывает каждый участник сговора' },
  { word: 'СГОВОР', clue: 'Тайное соглашение ячейки Синдиката' },
  { word: 'ДОПРОС', clue: 'Беседа следователя с подозреваемым' },
  { word: 'СЫЩИК', clue: 'Опытный детектив, ведущий расследование' },
  { word: 'ПОДЛОГ', clue: 'Подмена подлинного документа фальшивкой' },
  { word: 'ПЕЧАТЬ', clue: 'Сургучный оттиск на секретном конверте' },
  { word: 'КОМПАС', clue: 'Прибор штурмана, найденный среди вещдоков' },
  { word: 'ФЛАКОН', clue: 'Стеклянный сосуд со следами яда' },
  { word: 'КАМЕРА', clue: 'Аппарат, снявший преступника на плёнку' },
  { word: 'ЗАМОК', clue: 'Механизм, который вскрыли отмычкой' },
  { word: 'СЕКРЕТ', clue: 'Сведения под грифом строгой тайны' },
  { word: 'ПАРОЛЬ', clue: 'Кодовое слово для входа в закрытый клуб' },
  { word: 'КУРЬЕР', clue: 'Переносчик тайных пакетов и шифрограмм' },
  { word: 'БАНКИР', clue: 'Хранитель золотых счетов и ячеек' },
  { word: 'ШУЛЕР', clue: 'Мастер краплёных карт и подмены' },
  { word: 'БАРОН', clue: 'Аристократ из высшего общества в подозрении' },
  { word: 'ВАГОН', clue: 'Место кражи в Восточном экспрессе' },
  { word: 'ПЕРРОН', clue: 'Туманная платформа на Старом вокзале' },
  { word: 'ТАЙНИК', clue: 'Потайная ниша за картиной или в часах' },
  { word: 'ПЛЁНКА', clue: 'Негатив со скрытым кадром преступления' },
  { word: 'СИГАРА', clue: 'Оставила редкий табачный пепел в ложе' },
  { word: 'АГЕНТ', clue: 'Связник под прикрытием' },
  { word: 'ВЗЛОМ', clue: 'Проникновение в бронированное хранилище' },
  { word: 'СВЕЧА', clue: 'Освещала стол во время тайной встречи' },
  { word: 'БИЛЕТ', clue: 'Пропуск на ночной экспресс в кармане вора' },
  { word: 'ФОНАРЬ', clue: 'Помогает искать следы в ночной смене' },
  { word: 'ПИСЬМО', clue: 'Записка с угрозой, написанная симпатическими чернилами' },
  { word: 'СУРГУЧ', clue: 'Красный воск, запечатывающий секретный конверт' },
  { word: 'ШАНТАЖ', clue: 'Вымогательство под угрозой раскрытия тайны' },
  { word: 'ЗАСАДА', clue: 'Ловушка, устроенная на маршруте курьера' },
  { word: 'ПОИСК', clue: 'Тщательный осмотр места преступления' },
];

function _mountAnagramMinigame(bodyEl, { audio, haptic, finishWin }) {
  const entry = ANAGRAM_BANK[Math.floor(Math.random() * ANAGRAM_BANK.length)];
  const target = entry.word;
  const letters = target.split('').map((ch, i) => ({ id: i, ch }));
  let scrambled = letters.slice();
  for (let g = 0; g < 10; g++) {
    scrambled.sort(() => Math.random() - 0.5);
    if (scrambled.map((l) => l.ch).join('') !== target) break;
  }

  let typed = [];
  let hintUsed = false;

  bodyEl.innerHTML = `
    <div class="cmg-ana-clue">
      <span class="cmg-ana-kicker">ПОДСКАЗКА ШИФРА (${target.length} БУКВ):</span>
      <strong>${entry.clue}</strong>
    </div>
    <div class="cmg-ana-slots" id="cmg-ana-slots"></div>
    <div class="cmg-ana-keys" id="cmg-ana-keys"></div>
    <div class="cmg-ana-actions">
      <button type="button" id="cmg-ana-hint" class="cmg-mini-btn is-gold">Подсказать букву</button>
      <button type="button" id="cmg-ana-clear" class="cmg-mini-btn">Сбросить</button>
    </div>
  `;

  const slotsEl = bodyEl.querySelector('#cmg-ana-slots');
  const keysEl = bodyEl.querySelector('#cmg-ana-keys');
  const hintBtn = bodyEl.querySelector('#cmg-ana-hint');
  const clearBtn = bodyEl.querySelector('#cmg-ana-clear');

  const checkWord = () => {
    if (typed.length === target.length) {
      const word = typed.map((t) => t.ch).join('');
      if (word === target) {
        slotsEl.classList.add('is-solved');
        finishWin();
      } else {
        slotsEl.classList.add('is-wrong');
        audio?.playError?.();
        haptic?.('warning');
        setTimeout(() => {
          slotsEl.classList.remove('is-wrong');
          typed = [];
          renderAnagram();
        }, 420);
      }
    }
  };

  const renderAnagram = () => {
    const usedIds = new Set(typed.map((t) => t.id));
    slotsEl.innerHTML = Array.from({ length: target.length }, (_, i) => {
      const item = typed[i];
      return `<button type="button" class="cmg-ana-slot ${item ? 'is-filled' : ''}" data-pos="${i}">${item ? item.ch : ''}</button>`;
    }).join('');

    keysEl.innerHTML = scrambled.map((l) => {
      const isUsed = usedIds.has(l.id);
      return `<button type="button" class="cmg-ana-key ${isUsed ? 'is-used' : ''}" data-lid="${l.id}" ${isUsed ? 'disabled' : ''}>${l.ch}</button>`;
    }).join('');

    slotsEl.querySelectorAll('.cmg-ana-slot.is-filled').forEach((sBtn) => {
      sBtn.addEventListener('click', () => {
        const pos = Number(sBtn.dataset.pos);
        typed.splice(pos, 1);
        audio?.playTypewriter?.();
        haptic?.('select');
        renderAnagram();
      });
    });

    keysEl.querySelectorAll('.cmg-ana-key:not(:disabled)').forEach((kBtn) => {
      kBtn.addEventListener('click', () => {
        const lid = Number(kBtn.dataset.lid);
        const letterObj = scrambled.find((l) => l.id === lid);
        if (!letterObj || typed.length >= target.length) return;
        typed.push(letterObj);
        audio?.playSlotSnap?.(typed.length);
        haptic?.('select');
        renderAnagram();
        checkWord();
      });
    });
  };

  hintBtn.addEventListener('click', () => {
    if (hintUsed) return;
    hintUsed = true;
    hintBtn.disabled = true;
    hintBtn.textContent = 'Подсказка использована';
    // Оставляем правильный префикс и подставляем следующую верную букву
    let prefix = [];
    for (let i = 0; i < typed.length; i++) {
      if (typed[i].ch === target[i]) prefix.push(typed[i]);
      else break;
    }
    const nextChar = target[prefix.length];
    const usedIds = new Set(prefix.map((p) => p.id));
    const found = scrambled.find((l) => l.ch === nextChar && !usedIds.has(l.id));
    if (found) prefix.push(found);
    typed = prefix;
    audio?.playInsightReady?.();
    haptic?.('success');
    renderAnagram();
    checkWord();
  });

  clearBtn.addEventListener('click', () => {
    typed = [];
    audio?.playTypewriter?.();
    renderAnagram();
  });

  renderAnagram();
}

/* ==================== 5. ПРОСВЕТКА 35ММ ПЛЁНКИ ==================== */
function _mountFilmMinigame(bodyEl, { isEvidence, audio, haptic, finishWin }) {
  const spots = [
    { x: 18 + Math.floor(Math.random() * 14), y: 28 + Math.floor(Math.random() * 44), found: false },
    { x: 46 + Math.floor(Math.random() * 12), y: 26 + Math.floor(Math.random() * 48), found: false },
    { x: 74 + Math.floor(Math.random() * 12), y: 28 + Math.floor(Math.random() * 44), found: false },
  ];

  bodyEl.innerHTML = `
    <p class="cmg-desc">Води лучом проявочной лампы по тёмной 35мм плёнке и зафиксируй <strong>3 скрытые метки</strong> (без лампы метки не видны!):</p>
    <div class="cmg-film-stage" id="cmg-film-stage">
      <div class="cmg-film-sprockets top" aria-hidden="true"></div>
      <div class="cmg-film-frames" aria-hidden="true">
        <span>FRAME 14A</span><span>FRAME 15A</span><span>FRAME 16A</span>
      </div>
      <div class="cmg-optic-reveal-layer" id="cmg-film-reveal">
        ${spots.map((s, i) => `
          <button type="button" class="cmg-film-target" data-idx="${i}" style="left:${s.x}%;top:${s.y}%" aria-label="Метка ${i + 1}">
            <span class="cmg-film-mark">${isEvidence ? '×' : '○'}</span>
          </button>
        `).join('')}
      </div>
      <div class="cmg-film-mask is-total-dark" id="cmg-film-mask"></div>
      <div class="cmg-loupe-ring is-film-lamp" id="cmg-film-ring" aria-hidden="true"></div>
      <div class="cmg-film-sprockets bottom" aria-hidden="true"></div>
    </div>
    <div class="cmg-progress-pills">
      <span class="cmg-pill">КАДР 1</span>
      <span class="cmg-pill">КАДР 2</span>
      <span class="cmg-pill">КАДР 3</span>
    </div>
  `;

  const stage = bodyEl.querySelector('#cmg-film-stage');
  const revealLayer = bodyEl.querySelector('#cmg-film-reveal');
  const mask = bodyEl.querySelector('#cmg-film-mask');
  const ring = bodyEl.querySelector('#cmg-film-ring');
  const pills = bodyEl.querySelectorAll('.cmg-pill');
  let foundCount = 0;

  _bindOpticSpotlight(stage, revealLayer, ring, mask, { radius: 52, mode: 'film' });

  bodyEl.querySelectorAll('.cmg-film-target').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.idx);
      if (spots[idx].found) return;
      spots[idx].found = true;
      foundCount += 1;
      btn.classList.add('is-found');
      pills[idx]?.classList.add('is-done');
      audio?.playSlotSnap?.(foundCount);
      haptic?.('select');
      if (foundCount >= spots.length) finishWin();
    });
  });
}

/* ==================== 6. УФ-СКАНЕР ДНЕВНИКА + СЛОВАРЬ ==================== */
function _mountUvDiaryMinigame(bodyEl, { isEvidence, audio, haptic, finishWin, finishLose }) {
  const d1 = 2 + Math.floor(Math.random() * 7);
  const d2 = 1 + Math.floor(Math.random() * 8);
  const d3 = 2 + Math.floor(Math.random() * 7);
  const sum = d1 + d2 + d3;

  const fakeSet = new Set([sum]);
  const makeFake = () => {
    let val = sum + (Math.random() > 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 4));
    while (val < 5 || fakeSet.has(val)) val += 1;
    fakeSet.add(val);
    return val;
  };
  const fake1 = makeFake();
  const fake2 = makeFake();

  const trueLabel = isEvidence ? 'След Синдиката (УЛИКА)' : 'Подтверждённое алиби (ЧИСТ)';
  const decoys = ['Архивная пометка (Ложный код)', 'Черновик кассира (Пустой след)', 'Старый шифр порта'].sort(() => Math.random() - 0.5);

  const options = [
    { val: sum, label: trueLabel, ok: true },
    { val: fake1, label: decoys[0], ok: false },
    { val: fake2, label: decoys[1], ok: false },
  ].sort(() => Math.random() - 0.5);

  const p1 = { x: 14 + Math.floor(Math.random() * 16), y: 18 + Math.floor(Math.random() * 52) };
  const p2 = { x: 44 + Math.floor(Math.random() * 16), y: 20 + Math.floor(Math.random() * 54) };
  const p3 = { x: 72 + Math.floor(Math.random() * 14), y: 18 + Math.floor(Math.random() * 52) };

  bodyEl.innerHTML = `
    <p class="cmg-desc">Посвети УФ-лампой по странице дневника, найди <strong>3 скрытые цифры</strong> (без лампы чернила невидимы!), сложи их и выбери строку в словаре.</p>
    <div class="cmg-uv-page" id="cmg-uv-page">
      <div class="cmg-uv-lines" aria-hidden="true">
        <span>14 ноября. Встреча перенесена в северный зал...</span>
        <span>Ключ передан связному после полуночи...</span>
        <span>Контрольная сумма записана симпатическими чернилами.</span>
      </div>
      <div class="cmg-optic-reveal-layer" id="cmg-uv-reveal">
        <span class="cmg-uv-num" style="left:${p1.x}%;top:${p1.y}%">${d1}</span>
        <span class="cmg-uv-num" style="left:${p2.x}%;top:${p2.y}%">${d2}</span>
        <span class="cmg-uv-num" style="left:${p3.x}%;top:${p3.y}%">${d3}</span>
      </div>
      <div class="cmg-uv-mask is-total-dark" id="cmg-uv-mask"></div>
      <div class="cmg-loupe-ring is-uv-lamp" id="cmg-uv-ring" aria-hidden="true"></div>
    </div>
    <div class="cmg-dict-head">СЛОВАРЬ ШИФРОВ (СУММА 3 ЦИФР):</div>
    <div class="cmg-dict">
      ${options.map((o) => `
        <button type="button" class="cmg-dict-btn" data-ok="${o.ok}">
          <span class="cmg-dict-code tabular-nums">№${o.val}</span>
          <span class="cmg-dict-text">${o.label}</span>
        </button>
      `).join('')}
    </div>
  `;

  const page = bodyEl.querySelector('#cmg-uv-page');
  const revealLayer = bodyEl.querySelector('#cmg-uv-reveal');
  const mask = bodyEl.querySelector('#cmg-uv-mask');
  const ring = bodyEl.querySelector('#cmg-uv-ring');

  _bindOpticSpotlight(page, revealLayer, ring, mask, { radius: 50, mode: 'uv' });

  bodyEl.querySelectorAll('.cmg-dict-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.ok === 'true') {
        btn.classList.add('is-correct');
        finishWin();
      } else {
        btn.classList.add('is-wrong');
        finishLose('Неверная сумма по словарю шифров!');
      }
    });
  });
}

/* ==================== 7. ПОРТСИГАР С ФИЗИКОЙ И ASMR ==================== */
function _mountCigaretteCaseMinigame(bodyEl, { audio, haptic, finishWin }) {
  const byColorMode = Math.random() > 0.5;
  const baseItems = [
    { id: 1, len: 52, color: '#C88A2E', stripe: '#F7D78A' },
    { id: 2, len: 66, color: '#A82A2A', stripe: '#F49B9B' },
    { id: 3, len: 80, color: '#28608C', stripe: '#9AD0F5' },
    { id: 4, len: 94, color: '#22724B', stripe: '#98E5BD' },
  ];

  const targetOrder = byColorMode
    ? baseItems.slice().sort(() => Math.random() - 0.5).map((c) => c.id)
    : [1, 2, 3, 4];

  let current = baseItems.slice();
  for (let guard = 0; guard < 12; guard++) {
    current.sort(() => Math.random() - 0.5);
    if (!current.every((c, i) => c.id === targetOrder[i])) break;
  }

  let selectedIdx = null;
  let dragState = null;

  const legendHtml = byColorMode
    ? `<div class="cmg-cig-blueprint">
         <span>ПОРЯДОК ФИЛЬТРОВ (СВЕРХУ ВНИЗ):</span>
         <div class="cmg-cig-swatches">
           ${targetOrder.map((id, i) => {
             const item = baseItems.find((b) => b.id === id);
             return `<span class="cmg-cig-swatch"><i style="background:${item.color}"></i>${i + 1}</span>`;
           }).join('')}
         </div>
       </div>`
    : `<div class="cmg-cig-blueprint"><span>СЛОЖИ ПО ДЛИНЕ: ОТ КОРОТКОЙ СВЕРХУ ДО ДЛИННОЙ СНИЗУ</span></div>`;

  bodyEl.innerHTML = `
    <p class="cmg-desc">Перетаскивай сигареты (или нажимай на две) и уложи их в латунный портсигар.</p>
    ${legendHtml}
    <div class="cmg-cig-case" id="cmg-cig-case"></div>
  `;

  const caseEl = bodyEl.querySelector('#cmg-cig-case');

  const checkSolved = () => {
    if (current.every((c, i) => c.id === targetOrder[i])) {
      audio?.playSafeUnlock?.();
      finishWin();
      return true;
    }
    return false;
  };

  const renderCigs = () => {
    caseEl.innerHTML = current.map((cig, idx) => {
      const inPlace = cig.id === targetOrder[idx];
      return `
        <div class="cmg-cig-slot ${selectedIdx === idx ? 'is-selected' : ''} ${inPlace ? 'is-aligned' : ''}" data-idx="${idx}">
          <span class="cmg-cig-slot-num tabular-nums">${idx + 1}</span>
          <div class="cmg-cig-body" style="width:${cig.len}%">
            <span class="cmg-cig-filter" style="background:linear-gradient(180deg, ${cig.stripe} 0%, ${cig.color} 35%, #2b1808 100%)"></span>
            <span class="cmg-cig-ring"></span>
            <span class="cmg-cig-paper"></span>
            <span class="cmg-cig-tip"></span>
          </div>
          <span class="cmg-cig-check" aria-hidden="true">${inPlace ? '✓' : ''}</span>
        </div>
      `;
    }).join('');

    caseEl.querySelectorAll('.cmg-cig-slot').forEach((slotEl) => {
      const idx = Number(slotEl.dataset.idx);
      slotEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        slotEl.setPointerCapture(e.pointerId);
        dragState = { idx, startY: e.clientY, lastY: e.clientY, moved: false };
        slotEl.classList.add('is-dragging');
        audio?.playPaperSlide?.(0.95 + idx * 0.04);
        haptic?.('select');
      });

      slotEl.addEventListener('pointermove', (e) => {
        if (!dragState || dragState.idx !== idx) return;
        const dy = e.clientY - dragState.startY;
        const vel = e.clientY - dragState.lastY;
        dragState.lastY = e.clientY;
        if (Math.abs(dy) > 6) dragState.moved = true;
        const tilt = Math.max(-4.5, Math.min(4.5, vel * 0.35));
        slotEl.style.transform = `translateY(${dy}px) rotate(${tilt.toFixed(2)}deg) scale(1.03)`;
      });

      const endDrag = (e) => {
        if (!dragState || dragState.idx !== idx) return;
        const wasMoved = dragState.moved;
        const dy = e.clientY - dragState.startY;
        slotEl.classList.remove('is-dragging');
        slotEl.style.transform = '';
        dragState = null;

        if (wasMoved) {
          const slotH = slotEl.offsetHeight + 8;
          const shift = Math.round(dy / slotH);
          const targetIdx = Math.max(0, Math.min(current.length - 1, idx + shift));
          if (targetIdx !== idx) {
            const [movedItem] = current.splice(idx, 1);
            current.splice(targetIdx, 0, movedItem);
            selectedIdx = null;
            audio?.playSlotSnap?.(targetIdx);
            haptic?.('select');
            renderCigs();
            checkSolved();
          }
          return;
        }

        if (selectedIdx === null) {
          selectedIdx = idx;
          renderCigs();
        } else {
          if (selectedIdx !== idx) {
            [current[selectedIdx], current[idx]] = [current[idx], current[selectedIdx]];
            audio?.playSlotSnap?.(idx);
            haptic?.('select');
          }
          selectedIdx = null;
          renderCigs();
          checkSolved();
        }
      };

      slotEl.addEventListener('pointerup', endDrag);
      slotEl.addEventListener('pointercancel', endDrag);
    });
  };

  renderCigs();
}


/* ==================== 8. ДАКТИЛОСКОПИЯ (СВЕРКА ОТПЕЧАТКА ПАЛЬЦА) ==================== */
const FINGERPRINT_PATTERNS = [
  {
    id: 'whorl',
    label: 'Завиток',
    svg: `<svg viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      <ellipse cx="40" cy="50" rx="6" ry="9"/><ellipse cx="40" cy="50" rx="13" ry="18"/>
      <ellipse cx="40" cy="50" rx="20" ry="27"/><ellipse cx="40" cy="50" rx="27" ry="36"/>
      <path d="M12 72 C14 90, 66 90, 68 72"/><path d="M18 16 C30 6, 50 6, 62 16"/>
    </svg>`,
  },
  {
    id: 'loop_r',
    label: 'Правая петля',
    svg: `<svg viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      <path d="M16 86 C16 32, 34 22, 46 34 C56 44, 52 72, 38 86"/>
      <path d="M24 86 C24 44, 36 36, 42 44 C46 52, 42 70, 30 86"/>
      <path d="M10 78 C10 18, 42 10, 58 26 C68 38, 66 72, 54 88"/>
      <path d="M22 14 C40 4, 68 14, 70 48 C72 68, 66 82, 62 90"/>
    </svg>`,
  },
  {
    id: 'arch',
    label: 'Дуга',
    svg: `<svg viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      <path d="M10 34 Q40 8 70 34"/><path d="M8 48 Q40 18 72 48"/>
      <path d="M8 62 Q40 30 72 62"/><path d="M10 76 Q40 46 70 76"/>
      <path d="M14 88 Q40 64 66 88"/>
    </svg>`,
  },
  {
    id: 'twin',
    label: 'Двойная петля',
    svg: `<svg viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      <path d="M18 28 C28 16, 48 22, 40 42 C32 62, 54 74, 62 56"/>
      <path d="M14 42 C24 24, 56 26, 48 52 C40 76, 62 84, 68 64"/>
      <path d="M12 62 C20 82, 44 86, 54 74"/><path d="M22 14 C42 6, 66 16, 68 42"/>
      <circle cx="34" cy="36" r="4"/><circle cx="48" cy="60" r="4"/>
    </svg>`,
  },
  {
    id: 'tented',
    label: 'Шатёр',
    svg: `<svg viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      <path d="M40 28 L40 86"/>
      <path d="M14 84 L40 46 L66 84"/><path d="M10 70 L40 30 L70 70"/>
      <path d="M12 52 Q40 14 68 52"/><path d="M18 34 Q40 6 62 34"/>
    </svg>`,
  },
];

function _mountFingerprintMinigame(bodyEl, { audio, haptic, finishWin, finishLose }) {
  const picked = FINGERPRINT_PATTERNS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  const target = picked[0];
  const suspects = WHODUNIT_SUSPECTS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  const cards = picked.map((pat, i) => ({
    pat,
    suspect: suspects[i],
    ok: pat.id === target.id,
  })).sort(() => Math.random() - 0.5);

  bodyEl.innerHTML = `
    <p class="cmg-desc">Сотри графитовую пыль со стекла пальцем, чтобы проявить отпечаток, и выбери совпадение в картотеке:</p>
    <div class="cmg-fp-lab">
      <div class="cmg-fp-slide" id="cmg-fp-slide">
        <div class="cmg-fp-specimen">${target.svg}</div>
        <canvas id="cmg-fp-dust" class="cmg-fp-dust" width="240" height="128"></canvas>
        <span class="cmg-fp-slide-label">ОБРАЗЕЦ #${10 + Math.floor(Math.random() * 89)}</span>
      </div>
    </div>
    <div class="cmg-fp-cards">
      ${cards.map((c) => `
        <button type="button" class="cmg-fp-card" data-ok="${c.ok}">
          <span class="cmg-fp-thumb">${c.pat.svg}</span>
          <strong class="cmg-fp-name">${c.suspect.name}</strong>
          <span class="cmg-fp-type">${c.pat.label}</span>
        </button>
      `).join('')}
    </div>
  `;

  const canvas = bodyEl.querySelector('#cmg-fp-dust');
  const ctx = canvas.getContext('2d');
  // Заполняем стекло слоем графитовой пыли
  ctx.fillStyle = '#2B2621';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(220, 200, 165, 0.16)' : 'rgba(12, 10, 8, 0.32)';
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }

  let brushing = false;
  let lastTick = 0;

  const brushAt = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * canvas.width;
    const y = ((clientY - r.top) / r.height) * canvas.height;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createRadialGradient(x, y, 6, x, y, 28);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const now = performance.now();
    if (now - lastTick > 140) {
      lastTick = now;
      audio?.playPaperSlide?.(1.15);
    }
  };

  canvas.addEventListener('pointerdown', (e) => {
    brushing = true;
    canvas.setPointerCapture(e.pointerId);
    brushAt(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (brushing) brushAt(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerup', () => { brushing = false; });
  canvas.addEventListener('pointercancel', () => { brushing = false; });

  bodyEl.querySelectorAll('.cmg-fp-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.ok === 'true') {
        btn.classList.add('is-correct');
        finishWin();
      } else {
        btn.classList.add('is-wrong');
        finishLose('Отпечаток не совпал — картотека закрыта!');
      }
    });
  });
}

/* ==================== 9. ПЕРЕХВАТ РАДИОВОЛНЫ (ОСЦИЛЛОГРАФ + ТЮНЕР) ==================== */
function _mountRadioTapMinigame(bodyEl, { audio, haptic, finishWin, registerCleanup }) {
  const targetFreq = Number((90 + Math.random() * 16).toFixed(1)); // 90.0 .. 106.0
  let currentFreq = targetFreq > 98 ? 89.2 : 106.8;
  let rafId = null;
  let locked = false;
  let lastClickFreq = currentFreq;
  let radioAudio = null;

  const ensureRadioAudio = () => {
    if (!radioAudio && audio?.startRadioTuner) {
      radioAudio = audio.startRadioTuner();
      registerCleanup?.(() => radioAudio?.stop?.());
    }
  };

  bodyEl.innerHTML = `
    <p class="cmg-desc">Поймай тайную волну Синдиката тюнером, пока сигнал на осциллографе не станет чистым, и нажми <strong>«ЗАПИСАТЬ»</strong>:</p>
    <div class="cmg-radio-chassis">
      <div class="cmg-radio-screen">
        <canvas id="cmg-radio-wave" width="300" height="86"></canvas>
        <div class="cmg-radio-readout">
          <span id="cmg-radio-mhz" class="tabular-nums">${currentFreq.toFixed(1)} MHz</span>
          <span id="cmg-radio-status" class="cmg-radio-status">ПОМЕХИ</span>
        </div>
      </div>
      <div class="cmg-radio-scale" aria-hidden="true">
        <span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108</span>
      </div>
      <input id="cmg-radio-slider" class="cmg-radio-slider" type="range" min="88" max="108" step="0.1" value="${currentFreq.toFixed(1)}">
      <button type="button" id="cmg-radio-lock" class="cmg-radio-lock-btn" disabled>ЗАПИСАТЬ СИГНАЛ</button>
    </div>
  `;

  const canvas = bodyEl.querySelector('#cmg-radio-wave');
  const ctx = canvas.getContext('2d');
  const mhzEl = bodyEl.querySelector('#cmg-radio-mhz');
  const statusEl = bodyEl.querySelector('#cmg-radio-status');
  const slider = bodyEl.querySelector('#cmg-radio-slider');
  const lockBtn = bodyEl.querySelector('#cmg-radio-lock');

  let phase = 0;

  const drawWave = () => {
    if (!document.body.contains(canvas)) return;
    const dist = Math.abs(currentFreq - targetFreq);
    const clarity = Math.max(0, 1 - dist / 4.2); // 0..1
    const isLocked = dist <= 0.42;
    radioAudio?.setClarity?.(clarity);

    if (isLocked !== locked) {
      locked = isLocked;
      lockBtn.disabled = !locked;
      lockBtn.classList.toggle('is-ready', locked);
      statusEl.textContent = locked ? 'СИГНАЛ ПОЙМАН!' : dist < 2.2 ? 'БЛИЗКО...' : 'ПОМЕХИ';
      statusEl.classList.toggle('is-locked', locked);
      if (locked) {
        audio?.playSlotSnap?.(4);
        haptic?.('success');
      }
    } else if (!locked) {
      statusEl.textContent = dist < 2.2 ? 'БЛИЗКО...' : 'ПОМЕХИ';
    }

    ctx.fillStyle = '#0D130E';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Сетка осциллографа
    ctx.strokeStyle = 'rgba(130, 190, 120, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 30; x < canvas.width; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, canvas.height / 2); ctx.lineTo(canvas.width, canvas.height / 2); ctx.stroke();

    // Волна
    ctx.strokeStyle = locked ? '#6EE7B7' : clarity > 0.45 ? '#F5C968' : '#C98A4B';
    ctx.lineWidth = locked ? 2.6 : 1.9;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 3) {
      const t = x / canvas.width;
      const pure = Math.sin(t * Math.PI * 6 + phase) * 24;
      const noise = (Math.random() - 0.5) * 44 * (1 - clarity);
      const y = canvas.height / 2 + pure * (0.35 + clarity * 0.65) + noise;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    phase += locked ? 0.14 : 0.22;
    rafId = requestAnimationFrame(drawWave);
  };

  slider.addEventListener('pointerdown', () => ensureRadioAudio());
  slider.addEventListener('input', () => {
    ensureRadioAudio();
    currentFreq = Number(slider.value);
    mhzEl.textContent = `${currentFreq.toFixed(1)} MHz`;
    if (Math.abs(currentFreq - lastClickFreq) >= 0.4) {
      lastClickFreq = currentFreq;
      audio?.playDialTick?.();
    }
  });

  lockBtn.addEventListener('click', () => {
    if (!locked) return;
    if (rafId) cancelAnimationFrame(rafId);
    radioAudio?.stop?.();
    audio?.playSafeUnlock?.();
    finishWin();
  });

  rafId = requestAnimationFrame(drawWave);
}

/* ==================== 10. СВЕРКА ДОКУМЕНТА (НАЙДИ ФАЛЬШИВКУ) ==================== */
const FORGERY_CITIES = [
  ['ЖЕНЕВА', 'ЖЕНАВА'],
  ['ВЕНА', 'ВЕМА'],
  ['ПАРИЖ', 'ПАРИШ'],
  ['ЛОНДОН', 'ЛАНДОН'],
  ['ПРАГА', 'ПРАКА'],
  ['МИЛАН', 'МИЛОН'],
];
const FORGERY_ICONS = [
  ['key', 'padlock'],
  ['ring', 'locket'],
  ['compass', 'sextant'],
  ['watch', 'hourglass'],
  ['waxstamp', 'letter'],
];

function _mountForgeryMinigame(bodyEl, { audio, haptic, finishWin, finishLose }) {
  const num = 1000 + Math.floor(Math.random() * 8800);
  const numStr = String(num);
  const forgedNumStr = numStr[0] + numStr[2] + numStr[1] + numStr[3];
  const finalForgedNum = forgedNumStr === numStr ? String(num + 11) : forgedNumStr;

  const year = 1924 + Math.floor(Math.random() * 6);
  const forgedYear = year === 1928 ? 1926 : year + 1;

  const [cityOrig, cityFake] = FORGERY_CITIES[Math.floor(Math.random() * FORGERY_CITIES.length)];
  const [iconOrig, iconFake] = FORGERY_ICONS[Math.floor(Math.random() * FORGERY_ICONS.length)];

  const fakeFieldIdx = Math.floor(Math.random() * 4); // 0=serial, 1=icon, 2=city, 3=year

  const origFields = [
    { label: 'СЕРИЯ', val: `№ ${numStr}` },
    { label: 'ГЕРБ', icon: iconOrig },
    { label: 'ГОРОД', val: cityOrig },
    { label: 'ГОД', val: `${year} г.` },
  ];

  const copyFields = origFields.map((f, idx) => {
    if (idx !== fakeFieldIdx) return { ...f, fake: false };
    if (idx === 0) return { label: 'СЕРИЯ', val: `№ ${finalForgedNum}`, fake: true };
    if (idx === 1) return { label: 'ГЕРБ', icon: iconFake, fake: true };
    if (idx === 2) return { label: 'ГОРОД', val: cityFake, fake: true };
    return { label: 'ГОД', val: `${forgedYear} г.`, fake: true };
  });

  const renderFieldContent = (f) =>
    f.icon
      ? `<span class="cmg-doc-icon">${getCharacterIcon(f.icon, '')}</span>`
      : `<strong class="cmg-doc-val tabular-nums">${f.val}</strong>`;

  bodyEl.innerHTML = `
    <p class="cmg-desc">Сравни <strong>Оригинал</strong> (слева) и <strong>Копию</strong> (справа). Нажми на <strong>поддельное поле</strong> в правом бланке:</p>
    <div class="cmg-forgery-desk">
      <div class="cmg-doc-sheet is-orig">
        <span class="cmg-doc-head">ОРИГИНАЛ</span>
        ${origFields.map((f) => `
          <div class="cmg-doc-field">
            <span class="cmg-doc-lbl">${f.label}</span>
            ${renderFieldContent(f)}
          </div>
        `).join('')}
      </div>
      <div class="cmg-doc-sheet is-copy">
        <span class="cmg-doc-head is-suspect">КОПИЯ</span>
        ${copyFields.map((f) => `
          <button type="button" class="cmg-doc-field is-clickable" data-fake="${f.fake}">
            <span class="cmg-doc-lbl">${f.label}</span>
            ${renderFieldContent(f)}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  bodyEl.querySelectorAll('.cmg-doc-field.is-clickable').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.fake === 'true') {
        btn.classList.add('is-caught');
        finishWin();
      } else {
        btn.classList.add('is-wrong');
        finishLose('Это поле подлинное — фальшивка ушла в архив!');
      }
    });
  });
}


/* ==================== 11. ТЕЛЕГРАФНЫЙ ПЕРЕХВАТ МОРЗЕ (ЭТАЛОННАЯ МИНИ-ИГРА) ==================== */
const MORSE_TABLE = [
  { ch: 'А', code: '· −' },
  { ch: 'В', code: '· − −' },
  { ch: 'Д', code: '− · ·' },
  { ch: 'Е', code: '·' },
  { ch: 'З', code: '− − · ·' },
  { ch: 'И', code: '· ·' },
  { ch: 'К', code: '− · −' },
  { ch: 'Л', code: '· − · ·' },
  { ch: 'М', code: '− −' },
  { ch: 'Н', code: '− ·' },
  { ch: 'О', code: '− − −' },
  { ch: 'Р', code: '· − ·' },
  { ch: 'С', code: '· · ·' },
  { ch: 'Т', code: '−' },
  { ch: 'Ф', code: '· · − ·' },
  { ch: 'Ш', code: '− − − −' },
];

const MORSE_CODES = ['СЕЙФ', 'СЛЕД', 'МОСТ', 'ДЕЛО', 'АРКА', 'ТОСТ', 'ВОСК', 'КРОТ', 'ШИФР', 'ТАЙН'];

function _mountWiretapCipherMinigame(bodyEl, { audio, haptic, finishWin, penalizeTime }) {
  const targetWord = MORSE_CODES[Math.floor(Math.random() * MORSE_CODES.length)];
  const targetChars = targetWord.split('');
  const uniqueTarget = Array.from(new Set(targetChars));
  const extraPool = MORSE_TABLE.filter((m) => !uniqueTarget.includes(m.ch)).sort(() => Math.random() - 0.5);
  const keyBook = [
    ...uniqueTarget.map((ch) => MORSE_TABLE.find((m) => m.ch === ch) || MORSE_TABLE[0]),
    ...extraPool.slice(0, Math.max(3, 8 - uniqueTarget.length)),
  ].sort((a, b) => a.ch.localeCompare(b.ch, 'ru'));

  let step = 0;

  bodyEl.innerHTML = `
    <p class="cmg-desc">Расшифруй <strong>4-буквенный код</strong> на телеграфной ленте по таблице Морзе (ошибка: −3 сек):</p>
    <div class="cmg-morse-tape is-4cols">
      ${targetChars.map((ch, i) => {
        const entry = MORSE_TABLE.find((m) => m.ch === ch) || MORSE_TABLE[0];
        return `
          <div class="cmg-morse-seg ${i === 0 ? 'is-active' : ''}" data-seg="${i}">
            <span class="cmg-morse-dots">${entry.code}</span>
            <span class="cmg-morse-letter" data-out="${i}">?</span>
          </div>
        `;
      }).join('')}
    </div>
    <div class="cmg-morse-book is-4cols">
      ${keyBook.map((m) => `
        <button type="button" class="cmg-morse-key" data-ch="${m.ch}">
          <strong>${m.ch}</strong>
          <span>${m.code}</span>
        </button>
      `).join('')}
    </div>
  `;

  const segs = bodyEl.querySelectorAll('.cmg-morse-seg');

  bodyEl.querySelectorAll('.cmg-morse-key').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = btn.dataset.ch;
      if (ch === targetChars[step]) {
        const outEl = bodyEl.querySelector(`[data-out="${step}"]`);
        if (outEl) outEl.textContent = ch;
        segs[step]?.classList.remove('is-active');
        segs[step]?.classList.add('is-decoded');
        audio?.playMorseBeep?.(0.95 + step * 0.12);
        haptic?.('success');
        step += 1;
        if (step >= targetChars.length) {
          finishWin();
        } else {
          segs[step]?.classList.add('is-active');
        }
      } else {
        btn.classList.add('is-wrong');
        setTimeout(() => btn.classList.remove('is-wrong'), 380);
        audio?.playError?.();
        haptic?.('warning');
        penalizeTime(3);
      }
    });
  });
}

/* ==================== 12. ХИМИЧЕСКАЯ ЭКСПЕРТИЗА РЕАГЕНТОВ (ЭТАЛОННАЯ МИНИ-ИГРА) ==================== */
const CHEM_REAGENTS = [
  { id: 'amber', name: 'Янтарь', code: 'Au', color: '#E2A83B' },
  { id: 'cobalt', name: 'Кобальт', code: 'Co', color: '#3B82C4' },
  { id: 'carmine', name: 'Кармин', code: 'Cr', color: '#C83A3A' },
  { id: 'emerald', name: 'Изумруд', code: 'Em', color: '#2FA66A' },
];

const CHEM_RECIPES = [
  { name: 'Яд «Чёрная орхидея»', drops: { carmine: 2, cobalt: 1, amber: 1 }, resultColor: '#7A358E', formula: '2×Cr + 1×Co + 1×Au' },
  { name: 'Симпатические чернила', drops: { amber: 2, emerald: 2 }, resultColor: '#8CA43C', formula: '2×Au + 2×Em' },
  { name: 'Снотворное «Туман»', drops: { cobalt: 2, emerald: 1, carmine: 1 }, resultColor: '#2E8E9E', formula: '2×Co + 1×Em + 1×Cr' },
  { name: 'Сургучный раствор', drops: { carmine: 2, amber: 2 }, resultColor: '#D46A2E', formula: '2×Cr + 2×Au' },
  { name: 'Проявитель плёнки', drops: { emerald: 2, carmine: 1, cobalt: 1 }, resultColor: '#4F7A68', formula: '2×Em + 1×Cr + 1×Co' },
];

function _mountChemicalLabMinigame(bodyEl, { audio, haptic, finishWin, finishLose }) {
  const recipe = CHEM_RECIPES[Math.floor(Math.random() * CHEM_RECIPES.length)];
  const current = { amber: 0, cobalt: 0, carmine: 0, emerald: 0 };
  let totalDrops = 0;
  const maxDrops = 4;

  bodyEl.innerHTML = `
    <p class="cmg-desc">Синтезируй эталонный реагент <strong>«${recipe.name}»</strong>: добавь точно 4 капли по формуле <strong>${recipe.formula}</strong>.</p>
    <div class="cmg-chem-bench">
      <div class="cmg-chem-target">
        <span class="cmg-chem-lbl">ЭТАЛОН</span>
        <div class="cmg-chem-vial">
          <div class="cmg-chem-liquid" style="height:82%;background:${recipe.resultColor}"><span class="cmg-chem-bubbles"></span></div>
        </div>
        <strong class="cmg-chem-formula tabular-nums">${recipe.formula}</strong>
      </div>
      <div class="cmg-chem-target">
        <span class="cmg-chem-lbl">ТВОЯ КОЛБА (<span id="cmg-chem-cnt" class="tabular-nums">0/4</span>)</span>
        <div class="cmg-chem-vial is-flask">
          <div class="cmg-chem-liquid" id="cmg-chem-mix" style="height:0%;background:#555"><span class="cmg-chem-bubbles"></span></div>
        </div>
        <span id="cmg-chem-readout" class="cmg-chem-formula tabular-nums">Пусто</span>
      </div>
    </div>
    <div class="cmg-chem-bottles">
      ${CHEM_REAGENTS.map((r) => `
        <button type="button" class="cmg-chem-bottle" data-rid="${r.id}" style="--reag:${r.color}">
          <span class="cmg-chem-drop-dot"></span>
          <strong>${r.code}</strong>
          <span>${r.name}</span>
        </button>
      `).join('')}
    </div>
    <div class="cmg-ana-actions">
      <button type="button" id="cmg-chem-check" class="cmg-mini-btn is-gold" disabled>Проверить реакцию</button>
      <button type="button" id="cmg-chem-reset" class="cmg-mini-btn">Слить колбу</button>
    </div>
  `;

  const mixEl = bodyEl.querySelector('#cmg-chem-mix');
  const cntEl = bodyEl.querySelector('#cmg-chem-cnt');
  const readoutEl = bodyEl.querySelector('#cmg-chem-readout');
  const checkBtn = bodyEl.querySelector('#cmg-chem-check');
  const resetBtn = bodyEl.querySelector('#cmg-chem-reset');

  const syncFlask = () => {
    cntEl.textContent = `${totalDrops}/${maxDrops}`;
    mixEl.style.height = `${Math.round((totalDrops / maxDrops) * 78)}%`;
    checkBtn.disabled = totalDrops < maxDrops;

    const parts = CHEM_REAGENTS.filter((r) => current[r.id] > 0).map((r) => `${current[r.id]}×${r.code}`);
    readoutEl.textContent = parts.length ? parts.join(' + ') : 'Пусто';

    // Смешиваем средний цвет RGB
    let rSum = 0, gSum = 0, bSum = 0;
    for (const r of CHEM_REAGENTS) {
      const k = current[r.id];
      if (!k) continue;
      const hex = r.color.replace('#', '');
      rSum += parseInt(hex.slice(0, 2), 16) * k;
      gSum += parseInt(hex.slice(2, 4), 16) * k;
      bSum += parseInt(hex.slice(4, 6), 16) * k;
    }
    if (totalDrops > 0) {
      mixEl.style.background = `rgb(${Math.round(rSum / totalDrops)}, ${Math.round(gSum / totalDrops)}, ${Math.round(bSum / totalDrops)})`;
    }
  };

  bodyEl.querySelectorAll('.cmg-chem-bottle').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (totalDrops >= maxDrops) return;
      const rid = btn.dataset.rid;
      current[rid] += 1;
      totalDrops += 1;
      audio?.playChemDrop?.(totalDrops);
      haptic?.('select');
      syncFlask();
    });
  });

  resetBtn.addEventListener('click', () => {
    for (const k of Object.keys(current)) current[k] = 0;
    totalDrops = 0;
    audio?.playPaperSlide?.(1.0);
    syncFlask();
  });

  checkBtn.addEventListener('click', () => {
    if (totalDrops < maxDrops) return;
    const isMatch = CHEM_REAGENTS.every((r) => (recipe.drops[r.id] || 0) === current[r.id]);
    if (isMatch) {
      mixEl.style.background = recipe.resultColor;
      audio?.playSafeUnlock?.();
      finishWin();
    } else {
      finishLose('Реакция дала неверный осадок — образец испорчен!');
    }
  });
}

/* ==================== 13. ВЗЛОМ ЦИЛИНДРОВОГО ЗАМКА (4 ШТИФТА — ЭТАЛОННАЯ МИНИ-ИГРА) ==================== */
function _mountLockpickTumblerMinigame(bodyEl, { audio, haptic, finishWin, penalizeTime }) {
  const pins = [
    { pos: 0.15, dir: 1, speed: 0.018, locked: false },
    { pos: 0.78, dir: -1, speed: 0.022, locked: false },
    { pos: 0.34, dir: 1, speed: 0.026, locked: false },
    { pos: 0.66, dir: -1, speed: 0.030, locked: false },
  ];
  let activeIdx = 0;
  let rafId = null;

  bodyEl.innerHTML = `
    <p class="cmg-desc">Поймай золотую прорезь каждого из <strong>4 штифтов</strong> точно на красной линии сдвига и нажми <strong>«ЗАФИКСИРОВАТЬ»</strong>:</p>
    <div class="cmg-lock-cylinder is-4pins" id="cmg-lock-cylinder">
      <div class="cmg-lock-shear-line" aria-hidden="true"><span>ЛИНИЯ СДВИГА</span></div>
      ${pins.map((_, i) => `
        <div class="cmg-lock-chamber ${i === 0 ? 'is-active' : ''}" data-pin="${i}">
          <div class="cmg-lock-spring" aria-hidden="true"></div>
          <div class="cmg-lock-pin" id="cmg-lock-pin-${i}">
            <span class="cmg-lock-notch"></span>
          </div>
          <span class="cmg-lock-num tabular-nums">#${i + 1}</span>
        </div>
      `).join('')}
    </div>
    <button type="button" id="cmg-lock-strike" class="cmg-radio-lock-btn is-ready">ЗАФИКСИРОВАТЬ ШТИФТ #1</button>
  `;

  const cylinder = bodyEl.querySelector('#cmg-lock-cylinder');
  const strikeBtn = bodyEl.querySelector('#cmg-lock-strike');
  const chambers = bodyEl.querySelectorAll('.cmg-lock-chamber');
  const pinEls = pins.map((_, i) => bodyEl.querySelector(`#cmg-lock-pin-${i}`));

  const stepAnim = () => {
    if (!document.body.contains(cylinder)) return;
    const p = pins[activeIdx];
    if (p && !p.locked) {
      p.pos += p.dir * p.speed;
      if (p.pos >= 0.92) { p.pos = 0.92; p.dir = -1; }
      if (p.pos <= 0.08) { p.pos = 0.08; p.dir = 1; }
      const el = pinEls[activeIdx];
      if (el) {
        el.style.top = `${Math.round(p.pos * 64)}%`;
        const inZone = Math.abs(p.pos - 0.5) <= 0.14;
        el.classList.toggle('in-sweetspot', inZone);
      }
    }
    rafId = requestAnimationFrame(stepAnim);
  };

  strikeBtn.addEventListener('click', () => {
    const p = pins[activeIdx];
    if (!p || p.locked) return;
    const inZone = Math.abs(p.pos - 0.5) <= 0.15;
    if (inZone) {
      p.locked = true;
      p.pos = 0.5;
      if (pinEls[activeIdx]) {
        pinEls[activeIdx].style.top = '32%';
        pinEls[activeIdx].classList.add('is-locked');
      }
      chambers[activeIdx]?.classList.remove('is-active');
      chambers[activeIdx]?.classList.add('is-locked');
      audio?.playLockPin?.(activeIdx + 1);
      haptic?.('success');
      activeIdx += 1;
      if (activeIdx >= pins.length) {
        if (rafId) cancelAnimationFrame(rafId);
        audio?.playSafeUnlock?.();
        finishWin();
      } else {
        chambers[activeIdx]?.classList.add('is-active');
        strikeBtn.textContent = `ЗАФИКСИРОВАТЬ ШТИФТ #${activeIdx + 1}`;
      }
    } else {
      cylinder.classList.add('is-jam');
      setTimeout(() => cylinder.classList.remove('is-jam'), 320);
      audio?.playError?.();
      haptic?.('warning');
      penalizeTime(2);
    }
  });

  rafId = requestAnimationFrame(stepAnim);
}
