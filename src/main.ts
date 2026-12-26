import './style.css';
import { BOONS, ENEMIES, LEVELS, LEYLINES, PLANT_ORDER, PLANTS, STAGE_ORDER, STAGES } from './game/config';
import { GameEngine } from './game/GameEngine';
import { BoonId, HudSnapshot, PlantId, StageId } from './game/types';

const gameStage = document.getElementById('game-stage')!;
const canvasContainer = document.getElementById('canvas-container')!;
const hud = document.getElementById('hud')!;
const sunValue = document.getElementById('sun-value')!;
const sunBank = document.querySelector('.sun-bank')!;
const ultBtn = document.getElementById('ult-btn')!;
const ultFill = document.getElementById('ult-fill')!;
const ultText = document.getElementById('ult-text')!;
const seedBar = document.getElementById('seed-bar')!;
const selectorHeading = document.getElementById('selector-heading')!;
const levelSelector = document.getElementById('level-selector')!;
const stageSelector = document.getElementById('stage-selector')!;
const levelPreview = document.getElementById('level-preview')!;
const stageTag = document.getElementById('stage-tag')!;
const moveBtn = document.getElementById('move-btn')!;
const moveCd = document.getElementById('move-cd')!;
const shovelBtn = document.getElementById('shovel-btn')!;
const boonOverlay = document.getElementById('boon-overlay')!;
const boonGrid = document.getElementById('boon-grid')!;
const boonRerollBtn = document.getElementById('boon-reroll-btn') as HTMLButtonElement;
const boonDeckSummary = document.getElementById('boon-deck-summary')!;
const prepBar = document.getElementById('prep-bar')!;
const prepTitle = document.getElementById('prep-title')!;
const prepFill = document.getElementById('prep-fill')!;
const skipPrepBtn = document.getElementById('skip-prep-btn') as HTMLButtonElement;
const activeDeckEl = document.getElementById('active-deck')!;
const waveLabel = document.getElementById('wave-label')!;
const waveProgress = document.getElementById('wave-progress')!;
const rendererBadge = document.getElementById('renderer-badge')!;
const comboBtn = document.getElementById('combo-btn')!;
const speedBtn = document.getElementById('speed-btn')!;
const bgmBtn = document.getElementById('bgm-btn')!;
const muteBtn = document.getElementById('mute-btn')!;
const fullscreenBtn = document.getElementById('fullscreen-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;
const plantTip = document.getElementById('plant-tip')!;
const bannerEl = document.getElementById('banner')!;

const titleOverlay = document.getElementById('title-overlay')!;
const titleBest = document.getElementById('title-best')!;
const modeCampaignBtn = document.getElementById('mode-campaign')!;
const modeEndlessBtn = document.getElementById('mode-endless')!;
const unlockAllBtn = document.getElementById('unlock-all-btn')!;
const pauseOverlay = document.getElementById('pause-overlay')!;
const comboOverlay = document.getElementById('combo-overlay')!;
const comboCloseBtn = document.getElementById('combo-close-btn')!;
const endOverlay = document.getElementById('end-overlay')!;
const endEmoji = document.getElementById('end-emoji')!;
const endTitle = document.getElementById('end-title')!;
const endDesc = document.getElementById('end-desc')!;
const recordPill = document.getElementById('record-pill')!;
const unlockCard = document.getElementById('unlock-card')!;
const unlockImg = document.getElementById('unlock-img') as HTMLImageElement;
const unlockName = document.getElementById('unlock-name')!;
const unlockDesc = document.getElementById('unlock-desc')!;
const statKills = document.getElementById('stat-kills')!;
const statScore = document.getElementById('stat-score')!;
const statBest = document.getElementById('stat-best')!;

const playBtn = document.getElementById('play-btn')!;
const resumeBtn = document.getElementById('resume-btn')!;
const restartPauseBtn = document.getElementById('restart-pause-btn')!;
const menuPauseBtn = document.getElementById('menu-pause-btn')!;
const nextLevelBtn = document.getElementById('next-level-btn')!;
const retryBtn = document.getElementById('retry-btn')!;
const menuEndBtn = document.getElementById('menu-end-btn')!;

const rotateOverlay = document.getElementById('rotate-overlay')!;
const rotateFullscreenBtn = document.getElementById('rotate-fullscreen-btn')!;
const rotateDismissBtn = document.getElementById('rotate-dismiss-btn')!;

const boonById = new Map(BOONS.map((b) => [b.id, b]));
const deckPillEls = new Map<BoonId, HTMLButtonElement>();
let lastSun = -1;
let lastDeckSig = '';
let lastTitleSig = '';
let lastWaveText = '';
let lastStageTagText = '';
let lastRendererText = '';
let lastUltText = '';
let lastTipText = '';
let inspectedBoonTip = '';
let inspectedBoonUntil = 0;
let bannerTimeout: number | undefined;
let portraitDismissed = false;
let comboModalOpen = false;
let pausedByComboModal = false;

async function toggleFullscreen(lockLandscape = false): Promise<void> {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (lockLandscape && screen.orientation && 'lock' in screen.orientation) {
        await (screen.orientation as unknown as { lock: (o: string) => Promise<void> }).lock('landscape').catch(() => {});
      }
    } else if (!lockLandscape) {
      await document.exitFullscreen();
    }
  } catch {
    // Graceful fallback on iOS Safari or restricted iframes
  }
}

function updateOrientationGuard(engine?: GameEngine): void {
  const isPortraitMobile = window.innerHeight > window.innerWidth && window.innerWidth <= 920;
  if (!isPortraitMobile) {
    portraitDismissed = false;
    rotateOverlay.classList.add('hidden');
    return;
  }

  if (!portraitDismissed) {
    rotateOverlay.classList.remove('hidden');
    if (engine) engine.setPaused(true);
  } else {
    rotateOverlay.classList.add('hidden');
  }
}

const cardEls = new Map<PlantId, { btn: HTMLButtonElement; cd: HTMLDivElement }>();
const stageEls = new Map<StageId, HTMLButtonElement>();
const levelEls = new Map<number, HTMLButtonElement>();

function buildLevelSelector(engine: GameEngine): void {
  levelSelector.innerHTML = '';
  for (const lvl of LEVELS) {
    const st = STAGES[lvl.stage];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `level-btn${lvl.elementalTrial ? ' level-trial' : ''}`;
    btn.id = `level-${lvl.id}`;
    btn.innerHTML = `
      <span class="level-num">${st.icon} ${lvl.shortTitle}</span>
      <span class="level-sub">${lvl.waves.length} đợt</span>
    `;
    btn.addEventListener('click', () => engine.setLevel(lvl.id));
    levelSelector.appendChild(btn);
    levelEls.set(lvl.id, btn);
  }
}

function buildStageSelector(engine: GameEngine): void {
  stageSelector.innerHTML = '';
  for (const id of STAGE_ORDER) {
    const def = STAGES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-card';
    btn.id = `stage-${id}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', id === 'spring' ? 'true' : 'false');
    btn.innerHTML = `
      <img src="${def.bg}" alt="${def.name}" />
      <span class="stage-card-name">${def.icon} ${def.shortName}</span>
    `;
    btn.addEventListener('click', () => engine.setStage(id));
    stageSelector.appendChild(btn);
    stageEls.set(id, btn);
  }
}

function buildSeedBar(engine: GameEngine): void {
  seedBar.innerHTML = '';
  for (const id of PLANT_ORDER) {
    const def = PLANTS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seed-card';
    btn.id = `seed-${id}`;
    btn.title = `${def.name} (${def.cost} nắng, phím ${def.hotkey}) — ${def.desc}`;
    btn.innerHTML = `
      <span class="seed-hotkey">${def.hotkey}</span>
      ${def.elementBadge ? `<span class="seed-elem" aria-hidden="true">${def.elementBadge}</span>` : ''}
      <img src="${def.sprite}" alt="${def.name}" />
      <span class="seed-cost">☀${def.cost}</span>
      <div class="seed-cooldown"></div>
    `;
    btn.addEventListener('click', () => engine.selectPlant(id));
    seedBar.appendChild(btn);
    cardEls.set(id, {
      btn,
      cd: btn.querySelector('.seed-cooldown') as HTMLDivElement,
    });
  }
}

function showBanner(text: string, durationMs = 2000): void {
  window.clearTimeout(bannerTimeout);
  bannerEl.textContent = text;
  bannerEl.classList.remove('hidden');
  bannerTimeout = window.setTimeout(() => {
    bannerEl.classList.add('hidden');
  }, durationMs);
}

function renderLevelPreview(snap: HudSnapshot): void {
  if (snap.variant === 'endless') {
    const st = STAGES[snap.stage];
    levelPreview.innerHTML = `
      <span class="level-preview-pill">${st.icon} <strong>${st.name}</strong></span>
      <span class="level-preview-pill">• Full 9 tướng • Đợt 3+ có 🛡 Giáp Nguyên Tố!</span>
    `;
    return;
  }

  const lvl = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, snap.levelId - 1))];
  const enemy = ENEMIES[lvl.featuredEnemy];
  const reward = lvl.unlockReward ? PLANTS[lvl.unlockReward] : null;
  levelPreview.innerHTML = `
    <span class="level-preview-pill"><strong>${lvl.title}</strong> (${lvl.waves.length} đợt)</span>
    <span class="level-preview-pill"><img src="${enemy.sprite}" alt="${enemy.name}" /> ${enemy.name}</span>
    <span class="level-preview-pill level-preview-counter">⚔️ ${enemy.traitName}: ${enemy.counterHint}</span>
    ${
      reward
        ? `<span class="level-preview-pill">🎁 <img src="${reward.sprite}" alt="${reward.name}" /> Mở ${reward.name}</span>`
        : `<span class="level-preview-pill">👑 Đại Chiến Cuối!</span>`
    }
    ${
      lvl.elementalTrial && lvl.elementalHint
        ? `<span class="level-preview-pill level-preview-trial">🧪 ${lvl.elementalHint}</span>`
        : ''
    }
  `;
}

function renderActiveDeck(boonLevels: Partial<Record<BoonId, number>>, recentProcs: BoonId[]): void {
  const entries = Object.entries(boonLevels).filter(([, lv]) => (lv ?? 0) > 0) as Array<[BoonId, number]>;
  const sig = entries.map(([id, lv]) => `${id}:${lv}`).join('|');

  if (sig !== lastDeckSig) {
    lastDeckSig = sig;
    deckPillEls.clear();
    if (entries.length === 0) {
      activeDeckEl.classList.add('hidden');
      activeDeckEl.innerHTML = '';
      return;
    }
    activeDeckEl.classList.remove('hidden');
    activeDeckEl.innerHTML = '';
    for (const [id, lv] of entries) {
      const def = boonById.get(id);
      if (!def) continue;
      const tierCls = lv === 3 ? 'deck-max' : lv === 2 ? 'deck-lv2' : '';
      const desc = def.tiers[Math.min(2, lv - 1)];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `deck-pill ${tierCls}`;
      btn.title = `${def.name} Lv.${lv}: ${desc}`;
      btn.innerHTML = `${def.icon}<small>★${lv}</small>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        inspectedBoonTip = `${def.icon} ${def.name} ★${lv}: ${desc}`;
        inspectedBoonUntil = performance.now() + 3600;
        plantTip.textContent = inspectedBoonTip;
        plantTip.classList.remove('hidden');
        lastTipText = inspectedBoonTip;
      });
      activeDeckEl.appendChild(btn);
      deckPillEls.set(id, btn);
    }
  }

  // Pulse active card pills live when they trigger in combat!
  if (deckPillEls.size > 0) {
    const procSet = recentProcs.length > 0 ? new Set(recentProcs) : null;
    for (const [id, el] of deckPillEls) {
      el.classList.toggle('proc', procSet ? procSet.has(id) : false);
    }
  }
}

function renderHud(snap: HudSnapshot): void {
  if (snap.rendererName !== lastRendererText) {
    lastRendererText = snap.rendererName;
    rendererBadge.textContent = snap.rendererName;
  }

  const stageDef = STAGES[snap.stage];
  const nextStageTag =
    snap.variant === 'endless' ? `${stageDef.icon} ${stageDef.shortName}` : `${stageDef.icon} V${snap.levelId}`;
  if (nextStageTag !== lastStageTagText) {
    lastStageTagText = nextStageTag;
    stageTag.textContent = nextStageTag;
  }

  // ONLY touch Title-screen DOM when actually on the Title screen (ZERO gameplay DOM thrash!)
  if (snap.mode === 'title') {
    const titleSig = `${snap.variant}|${snap.stage}|${snap.levelId}|${snap.unlockedLevel}|${snap.bestScore}`;
    if (titleSig !== lastTitleSig) {
      lastTitleSig = titleSig;
      titleBest.textContent = String(snap.bestScore);
      modeCampaignBtn.classList.toggle('active', snap.variant === 'campaign');
      modeEndlessBtn.classList.toggle('active', snap.variant === 'endless');
      levelSelector.classList.toggle('hidden', snap.variant !== 'campaign');
      stageSelector.classList.toggle('hidden', snap.variant !== 'endless');
      unlockAllBtn.classList.toggle('hidden', snap.variant !== 'campaign' || snap.unlockedLevel >= LEVELS.length);
      selectorHeading.textContent =
        snap.variant === 'campaign'
          ? `Chọn vòng chơi (Đã mở ${snap.unlockedLevel}/${LEVELS.length})`
          : 'Chọn bản đồ cho Chế độ Vô Tận';

      for (const lvl of LEVELS) {
        const btn = levelEls.get(lvl.id);
        if (!btn) continue;
        const locked = lvl.id > snap.unlockedLevel;
        btn.disabled = locked;
        btn.classList.toggle('locked', locked);
        btn.classList.toggle('active', snap.levelId === lvl.id);
        const sub = btn.querySelector('.level-sub') as HTMLElement;
        if (sub) {
          sub.textContent = locked ? '🔒 Khóa' : `${lvl.waves.length} đợt`;
        }
      }

      for (const id of STAGE_ORDER) {
        const el = stageEls.get(id);
        if (!el) continue;
        const isActive = id === snap.stage;
        el.classList.toggle('active', isActive);
        el.setAttribute('aria-checked', String(isActive));
      }

      renderLevelPreview(snap);
    }

    hud.classList.add('hidden');
    plantTip.classList.add('hidden');
    activeDeckEl.classList.add('hidden');
    prepBar.classList.add('hidden');
    boonOverlay.classList.add('hidden');
    gameStage.classList.remove('ult-active');
    titleOverlay.classList.remove('hidden');
    pauseOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    return;
  }

  hud.classList.remove('hidden');
  titleOverlay.classList.add('hidden');
  pauseOverlay.classList.toggle('hidden', snap.mode !== 'paused' || comboModalOpen);
  boonOverlay.classList.toggle('hidden', snap.mode !== 'boon');
  if (snap.mode === 'playing' || snap.mode === 'paused' || snap.mode === 'boon') {
    endOverlay.classList.add('hidden');
  }

  // Intermission Prep Phase Bar
  const showPrep = snap.mode === 'playing' && snap.prepActive;
  prepBar.classList.toggle('hidden', !showPrep);
  if (showPrep) {
    const secs = Math.ceil(snap.prepRemaining);
    prepTitle.textContent = `⏳ Nghỉ Chuẩn Bị Đợt ${snap.wave} • ${secs}s`;
    const pct = Math.max(0, Math.min(100, (snap.prepRemaining / Math.max(1, snap.prepTotal)) * 100));
    prepFill.style.width = `${pct.toFixed(1)}%`;
    skipPrepBtn.textContent = `⚔️ Gọi Đợt Ngay (+☀${snap.prepEarlyBonus})`;
  }

  renderActiveDeck(snap.boonLevels, snap.recentBoonProcs);

  // Render Upgradeable Omikuji Boon Draft Cards + Reroll Button
  if (snap.mode === 'boon' && snap.boonOffers.length > 0) {
    const offerSig = snap.boonOffers.map((o) => `${o.def.id}:${o.nextLevel}`).join(',');
    if (boonGrid.dataset.rendered !== offerSig) {
      boonGrid.dataset.rendered = offerSig;
      boonGrid.innerHTML = '';
      for (const offer of snap.boonOffers) {
        const { def, currentLevel, nextLevel } = offer;
        const isMaxUpgrade = nextLevel === 3;
        const isUpgrade = currentLevel > 0;
        const tierClass = isMaxUpgrade ? 'tier-lv3' : isUpgrade ? 'tier-lv2' : 'tier-new';
        const statusBadge = isMaxUpgrade
          ? '👑 ĐỘT PHÁ ★3 MAX'
          : isUpgrade
            ? `⬆ NÂNG CẤP Lv.${currentLevel} → Lv.${nextLevel}`
            : `✨ THẺ MỚI • ${def.tag}`;
        const stars = '★'.repeat(nextLevel) + '☆'.repeat(3 - nextLevel);
        const tierDesc = def.tiers[Math.min(2, nextLevel - 1)];

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `boon-card ${tierClass}`;
        card.id = `boon-${def.id}`;
        card.innerHTML = `
          <span class="boon-tag">${statusBadge}</span>
          <span class="boon-icon">${def.icon}</span>
          <div class="boon-body">
            <strong>${def.name}</strong>
            <div class="boon-stars" aria-label="Bậc ${nextLevel} trên 3">${stars}</div>
            <p>${tierDesc}</p>
          </div>
        `;
        card.addEventListener('click', () => {
          boonGrid.dataset.rendered = '';
          activeEngine?.chooseBoon(def.id);
        });
        boonGrid.appendChild(card);
      }
    }

    const ownedCount = Object.values(snap.boonLevels).filter((lv) => (lv ?? 0) > 0).length;
    const totalStars = Object.values(snap.boonLevels).reduce((acc, lv) => acc + (lv ?? 0), 0);
    boonDeckSummary.textContent = `Bộ bài: ${ownedCount} thẻ • ${totalStars}★ • Kho: ☀${snap.sun}`;
    boonRerollBtn.textContent = `🎲 Đổi 3 Thẻ (☀${snap.boonRerollCost})`;
    boonRerollBtn.disabled = snap.sun < snap.boonRerollCost;
  }

  if (snap.sun !== lastSun) {
    if (lastSun >= 0 && snap.sun > lastSun) {
      sunBank.classList.remove('pulse');
      void (sunBank as HTMLElement).offsetWidth;
      sunBank.classList.add('pulse');
    }
    lastSun = snap.sun;
    sunValue.textContent = String(snap.sun);
  }

  // Anime Spirit Ultimate Gauge (+ Katana Mastery visual flame rim!)
  ultFill.style.width = `${snap.spirit}%`;
  const ultReady = snap.spirit >= 100;
  ultBtn.classList.toggle('ready', ultReady && !snap.ultAiming);
  ultBtn.classList.toggle('aiming', snap.ultAiming);
  ultBtn.classList.toggle('mastery-active', (snap.boonLevels.katana_mastery ?? 0) > 0);
  gameStage.classList.toggle('ult-active', snap.ultAiming);
  const nextUltText = snap.ultAiming ? '🌸 CHÉM!' : ultReady ? '⚡ BỘC PHÁT!' : `⚡ ${snap.spirit}%`;
  if (nextUltText !== lastUltText) {
    lastUltText = nextUltText;
    ultText.textContent = nextUltText;
  }

  const nextWaveText = snap.prepActive
    ? `⏳ Nghỉ • Đợt ${snap.wave}`
    : snap.variant === 'endless'
      ? `∞ Đợt ${snap.wave}`
      : `Đợt ${snap.wave} / ${snap.totalWaves}`;
  if (nextWaveText !== lastWaveText) {
    lastWaveText = nextWaveText;
    waveLabel.textContent = nextWaveText;
  }
  waveProgress.style.width = `${Math.round(snap.waveProgress * 100)}%`;

  speedBtn.textContent = `${snap.speed}x`;
  speedBtn.classList.toggle('active', snap.speed === 2);
  bgmBtn.classList.toggle('active', snap.bgmEnabled && !snap.muted);
  muteBtn.textContent = snap.muted ? '🔇' : '🔊';
  shovelBtn.classList.toggle('selected', snap.shovelSelected);
  moveBtn.classList.toggle('selected', snap.moveSelected);
  moveBtn.classList.toggle('cooling', snap.moveCooldown > 0);
  moveBtn.classList.toggle('swift-active', snap.prepActive || (snap.boonLevels.swift_deploy ?? 0) > 0);
  moveCd.style.transform = `scaleY(${Math.max(0, Math.min(1, snap.moveCooldown))})`;

  const showingInspectedBoon = inspectedBoonTip && performance.now() < inspectedBoonUntil;
  let nextTip = '';
  let isLeylineTip = false;
  if (showingInspectedBoon) {
    nextTip = inspectedBoonTip;
  } else if (snap.ultAiming) {
    nextTip = '🌸 Vuốt ngang màn hình (hoặc bấm lại nút CHÉM) để tung Nhất Kiếm Anh Đào!';
  } else if (snap.hoveredLeyline) {
    const ley = LEYLINES[snap.hoveredLeyline];
    nextTip = `${ley.icon} ${ley.name}: ${ley.desc}`;
    isLeylineTip = true;
  } else if (snap.moveSelected) {
    nextTip = '⇄ Chạm vào 1 chiến binh, rồi chạm ô trống để dời — hoặc chạm chiến binh cùng loại để GHÉP CẤP MIỄN PHÍ!';
  } else if (snap.shovelSelected) {
    nextTip = '⛏ Chế độ nhổ cây — Nhấp vào cây muốn tháo bỏ';
  } else if (snap.selectedPlant) {
    const p = PLANTS[snap.selectedPlant];
    nextTip = `${p.name} (☀${p.cost}): ${p.desc}`;
  }
  plantTip.classList.toggle('leyline-tip', isLeylineTip);
  if (nextTip !== lastTipText) {
    lastTipText = nextTip;
    if (nextTip) {
      plantTip.textContent = nextTip;
      plantTip.classList.remove('hidden');
    } else {
      plantTip.classList.add('hidden');
    }
  }

  // Show only plants unlocked for the current level
  const unlockedSet = new Set(snap.availablePlants);
  for (const id of PLANT_ORDER) {
    const def = PLANTS[id];
    const ref = cardEls.get(id);
    if (!ref) continue;
    const visible = unlockedSet.has(id);
    ref.btn.classList.toggle('hidden', !visible);
    if (!visible) continue;
    const ratio = snap.cooldowns[id] ?? 0;
    ref.btn.classList.toggle('selected', snap.selectedPlant === id);
    ref.btn.classList.toggle('unaffordable', snap.sun < def.cost);
    ref.btn.classList.toggle('cooling', ratio > 0);
    ref.cd.style.transform = `scaleY(${Math.max(0, Math.min(1, ratio))})`;
  }
}

let activeEngine: GameEngine | null = null;

async function bootstrap(): Promise<void> {
  const engine = new GameEngine(canvasContainer, {
    onHudUpdate: renderHud,
    onBanner: showBanner,
    onGameEnd: (win, stats) => {
      endEmoji.textContent = win ? '🌸' : '🌧';
      endTitle.textContent = win ? `Hoàn Thành Vòng ${stats.levelId}!` : 'Vườn Đã Bị Phá...';
      endDesc.textContent = win
        ? 'Tuyệt vời! Bạn đã bảo vệ trọn vẹn khu vườn!'
        : `Bạn đã trụ tới Đợt ${stats.waveReached}. Hãy nâng cấp đội hình và thử lại nhé!`;
      recordPill.classList.toggle('hidden', !stats.isNewRecord);

      if (win && stats.unlockedPlant) {
        const reward = PLANTS[stats.unlockedPlant];
        unlockImg.src = reward.sprite;
        unlockImg.alt = reward.name;
        unlockName.textContent = reward.name;
        unlockDesc.textContent = reward.desc;
        unlockCard.classList.remove('hidden');
      } else {
        unlockCard.classList.add('hidden');
      }

      nextLevelBtn.classList.toggle('hidden', !(win && stats.hasNextLevel));
      statKills.textContent = String(stats.kills);
      statScore.textContent = String(stats.score);
      statBest.textContent = String(stats.bestScore);
      endOverlay.classList.remove('hidden');
    },
  });
  activeEngine = engine;

  buildLevelSelector(engine);
  buildStageSelector(engine);
  buildSeedBar(engine);

  modeCampaignBtn.addEventListener('click', () => engine.setVariant('campaign'));
  modeEndlessBtn.addEventListener('click', () => engine.setVariant('endless'));
  unlockAllBtn.addEventListener('click', () => engine.unlockAllLevels());
  playBtn.addEventListener('click', () => engine.startGame());
  resumeBtn.addEventListener('click', () => engine.setPaused(false));
  restartPauseBtn.addEventListener('click', () => engine.startGame());
  menuPauseBtn.addEventListener('click', () => engine.returnToTitle());
  nextLevelBtn.addEventListener('click', () => engine.nextLevel());
  retryBtn.addEventListener('click', () => engine.startGame());
  menuEndBtn.addEventListener('click', () => engine.returnToTitle());
  ultBtn.addEventListener('click', () => engine.triggerUltimate());
  moveBtn.addEventListener('click', () => engine.toggleMove());
  shovelBtn.addEventListener('click', () => engine.toggleShovel());
  boonRerollBtn.addEventListener('click', () => engine.rerollBoons());
  skipPrepBtn.addEventListener('click', () => engine.skipPrepPhase());
  const tabComboBtn = document.getElementById('tab-combo-btn')!;
  const tabYokaiBtn = document.getElementById('tab-yokai-btn')!;
  const comboPanel = document.getElementById('combo-panel')!;
  const yokaiPanel = document.getElementById('yokai-panel')!;
  const yokaiBestiaryGrid = document.getElementById('yokai-bestiary-grid')!;

  const yokaiOrder = ['slime', 'kappa', 'beetle', 'kitsune', 'ghost', 'tanuki', 'boss'] as const;
  yokaiBestiaryGrid.innerHTML = yokaiOrder
    .map((id) => {
      const e = ENEMIES[id];
      return `
        <div class="yokai-card">
          <img src="${e.sprite}" alt="${e.name}" />
          <div class="yokai-card-body">
            <div class="yokai-card-head">
              <div class="yokai-card-name">${e.name}</div>
            </div>
            <div class="yokai-card-trait">${e.traitName}</div>
            <div class="yokai-card-desc">${e.traitDesc}</div>
            <div class="yokai-card-counter">⚔️ ${e.counterHint}</div>
          </div>
        </div>
      `;
    })
    .join('');

  const switchGuideTab = (tab: 'combo' | 'yokai') => {
    const isCombo = tab === 'combo';
    tabComboBtn.classList.toggle('active', isCombo);
    tabComboBtn.setAttribute('aria-selected', String(isCombo));
    tabYokaiBtn.classList.toggle('active', !isCombo);
    tabYokaiBtn.setAttribute('aria-selected', String(!isCombo));
    comboPanel.classList.toggle('hidden', !isCombo);
    yokaiPanel.classList.toggle('hidden', isCombo);
  };
  tabComboBtn.addEventListener('click', () => switchGuideTab('combo'));
  tabYokaiBtn.addEventListener('click', () => switchGuideTab('yokai'));

  const toggleComboModal = (open?: boolean) => {
    const next = open ?? !comboModalOpen;
    comboModalOpen = next;
    comboOverlay.classList.toggle('hidden', !next);
    if (next) {
      if (engine.getMode() === 'playing') {
        pausedByComboModal = true;
        engine.setPaused(true);
      }
      // Keep Pause modal hidden while viewing Combo modal
      pauseOverlay.classList.add('hidden');
    } else if (pausedByComboModal) {
      pausedByComboModal = false;
      if (engine.getMode() === 'paused') engine.setPaused(false);
    }
  };

  comboBtn.addEventListener('click', () => toggleComboModal());
  comboCloseBtn.addEventListener('click', () => toggleComboModal(false));
  comboOverlay.addEventListener('click', (ev) => {
    if (ev.target === comboOverlay) toggleComboModal(false);
  });
  speedBtn.addEventListener('click', () => engine.toggleSpeed());
  bgmBtn.addEventListener('click', () => engine.toggleBgm());
  muteBtn.addEventListener('click', () => engine.toggleMute());
  fullscreenBtn.addEventListener('click', () => void toggleFullscreen(false));
  pauseBtn.addEventListener('click', () => {
    if (comboModalOpen) toggleComboModal(false);
    engine.togglePause();
  });

  rotateFullscreenBtn.addEventListener('click', () => {
    portraitDismissed = true;
    rotateOverlay.classList.add('hidden');
    void toggleFullscreen(true);
  });
  rotateDismissBtn.addEventListener('click', () => {
    portraitDismissed = true;
    rotateOverlay.classList.add('hidden');
  });

  window.addEventListener('resize', () => updateOrientationGuard(engine));
  window.addEventListener('orientationchange', () => updateOrientationGuard(engine));
  updateOrientationGuard(engine);

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const idx = Number(key) - 1;
    if (idx >= 0 && idx < PLANT_ORDER.length) {
      engine.selectPlant(PLANT_ORDER[idx]);
    } else if (key === ' ') {
      e.preventDefault();
      engine.triggerUltimate();
    } else if (key === 'enter') {
      engine.skipPrepPhase();
    } else if (key === 'c') {
      toggleComboModal();
    } else if (key === 'm') engine.toggleMove();
    else if (key === 'x') engine.toggleShovel();
    else if (key === 'escape' || key === 'p') {
      if (comboModalOpen) toggleComboModal(false);
      else engine.togglePause();
    }
  });

  await engine.init();
}

void bootstrap();
