import './style.css';
import { ENEMIES, LEVELS, PLANT_ORDER, PLANTS, STAGE_ORDER, STAGES } from './game/config';
import { GameEngine } from './game/GameEngine';
import { HudSnapshot, PlantId, StageId } from './game/types';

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
const waveLabel = document.getElementById('wave-label')!;
const waveProgress = document.getElementById('wave-progress')!;
const rendererBadge = document.getElementById('renderer-badge')!;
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

let lastSun = -1;
let bannerTimeout: number | undefined;
let portraitDismissed = false;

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
    btn.className = 'level-btn';
    btn.id = `level-${lvl.id}`;
    btn.innerHTML = `
      <span class="level-num">${st.icon} V${lvl.id}</span>
      <span class="level-sub">${lvl.availablePlants.length} cây</span>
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
      <span class="level-preview-pill">• Full 9 tướng • Sóng quái vô tận!</span>
    `;
    return;
  }

  const lvl = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, snap.levelId - 1))];
  const enemy = ENEMIES[lvl.featuredEnemy];
  const reward = lvl.unlockReward ? PLANTS[lvl.unlockReward] : null;
  levelPreview.innerHTML = `
    <span class="level-preview-pill"><strong>${lvl.title}</strong></span>
    <span class="level-preview-pill"><img src="${enemy.sprite}" alt="${enemy.name}" /> ${enemy.name}</span>
    ${
      reward
        ? `<span class="level-preview-pill">🎁 <img src="${reward.sprite}" alt="${reward.name}" /> Mở khóa ${reward.name}</span>`
        : `<span class="level-preview-pill">👑 Trận Chiến Cuối!</span>`
    }
  `;
}

function renderHud(snap: HudSnapshot): void {
  rendererBadge.textContent = snap.rendererName;
  const stageDef = STAGES[snap.stage];
  stageTag.textContent =
    snap.variant === 'endless' ? `${stageDef.icon} ${stageDef.shortName}` : `${stageDef.icon} V${snap.levelId}`;
  titleBest.textContent = String(snap.bestScore);

  modeCampaignBtn.classList.toggle('active', snap.variant === 'campaign');
  modeEndlessBtn.classList.toggle('active', snap.variant === 'endless');

  // Toggle between 8-Level Grid (Campaign) and 4-Season Picker (Endless)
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
      sub.textContent = locked ? '🔒 Khóa' : `${lvl.availablePlants.length} cây`;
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

  if (snap.mode === 'title') {
    hud.classList.add('hidden');
    plantTip.classList.add('hidden');
    boonOverlay.classList.add('hidden');
    gameStage.classList.remove('ult-active');
    titleOverlay.classList.remove('hidden');
    pauseOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    return;
  }

  hud.classList.remove('hidden');
  titleOverlay.classList.add('hidden');
  pauseOverlay.classList.toggle('hidden', snap.mode !== 'paused');
  boonOverlay.classList.toggle('hidden', snap.mode !== 'boon');
  if (snap.mode === 'playing' || snap.mode === 'paused' || snap.mode === 'boon') {
    endOverlay.classList.add('hidden');
  }

  // Render Omikuji Boon Draft cards when entering 'boon' mode
  if (snap.mode === 'boon' && snap.boonChoices.length > 0 && boonGrid.dataset.rendered !== snap.boonChoices.map((b) => b.id).join(',')) {
    boonGrid.dataset.rendered = snap.boonChoices.map((b) => b.id).join(',');
    boonGrid.innerHTML = '';
    for (const b of snap.boonChoices) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'boon-card';
      card.id = `boon-${b.id}`;
      card.innerHTML = `
        <span class="boon-tag">${b.tag}</span>
        <span class="boon-icon">${b.icon}</span>
        <strong>${b.name}</strong>
        <p>${b.desc}</p>
      `;
      card.addEventListener('click', () => {
        boonGrid.dataset.rendered = '';
        activeEngine?.chooseBoon(b.id);
      });
      boonGrid.appendChild(card);
    }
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

  // Anime Spirit Ultimate Gauge
  ultFill.style.width = `${snap.spirit}%`;
  const ultReady = snap.spirit >= 100;
  ultBtn.classList.toggle('ready', ultReady && !snap.ultAiming);
  ultBtn.classList.toggle('aiming', snap.ultAiming);
  gameStage.classList.toggle('ult-active', snap.ultAiming);
  ultText.textContent = snap.ultAiming ? '🌸 CHÉM!' : ultReady ? '⚡ BỘC PHÁT!' : `⚡ ${snap.spirit}%`;

  waveLabel.textContent =
    snap.variant === 'endless' ? `∞ Đợt ${snap.wave}` : `Đợt ${snap.wave} / ${snap.totalWaves}`;
  waveProgress.style.width = `${Math.round(snap.waveProgress * 100)}%`;

  speedBtn.textContent = `${snap.speed}x`;
  speedBtn.classList.toggle('active', snap.speed === 2);
  bgmBtn.classList.toggle('active', snap.bgmEnabled && !snap.muted);
  muteBtn.textContent = snap.muted ? '🔇' : '🔊';
  shovelBtn.classList.toggle('selected', snap.shovelSelected);
  moveBtn.classList.toggle('selected', snap.moveSelected);
  moveBtn.classList.toggle('cooling', snap.moveCooldown > 0);
  moveCd.style.transform = `scaleY(${Math.max(0, Math.min(1, snap.moveCooldown))})`;

  if (snap.ultAiming) {
    plantTip.textContent = '🌸 Vuốt ngang màn hình (hoặc bấm lại nút CHÉM) để tung Nhất Kiếm Anh Đào!';
    plantTip.classList.remove('hidden');
  } else if (snap.moveSelected) {
    plantTip.textContent = '⇄ Chạm vào 1 chiến binh, rồi chạm ô trống để dời — hoặc chạm chiến binh cùng loại để GHÉP CẤP MIỄN PHÍ!';
    plantTip.classList.remove('hidden');
  } else if (snap.shovelSelected) {
    plantTip.textContent = '⛏ Chế độ nhổ cây — Nhấp vào cây muốn tháo bỏ';
    plantTip.classList.remove('hidden');
  } else if (snap.selectedPlant) {
    const p = PLANTS[snap.selectedPlant];
    plantTip.textContent = `${p.name} (☀${p.cost}): ${p.desc}`;
    plantTip.classList.remove('hidden');
  } else {
    plantTip.classList.add('hidden');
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
  speedBtn.addEventListener('click', () => engine.toggleSpeed());
  bgmBtn.addEventListener('click', () => engine.toggleBgm());
  muteBtn.addEventListener('click', () => engine.toggleMute());
  fullscreenBtn.addEventListener('click', () => void toggleFullscreen(false));
  pauseBtn.addEventListener('click', () => engine.togglePause());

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
    } else if (key === 'm') engine.toggleMove();
    else if (key === 'x') engine.toggleShovel();
    else if (key === 'escape' || key === 'p') engine.togglePause();
  });

  await engine.init();
}

void bootstrap();
