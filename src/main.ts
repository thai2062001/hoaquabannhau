import './style.css';
import { PLANT_ORDER, PLANTS, STAGE_ORDER, STAGES } from './game/config';
import { GameEngine } from './game/GameEngine';
import { HudSnapshot, PlantId, StageId } from './game/types';

const canvasContainer = document.getElementById('canvas-container')!;
const hud = document.getElementById('hud')!;
const sunValue = document.getElementById('sun-value')!;
const sunBank = document.querySelector('.sun-bank')!;
const seedBar = document.getElementById('seed-bar')!;
const stageSelector = document.getElementById('stage-selector')!;
const stageTag = document.getElementById('stage-tag')!;
const shovelBtn = document.getElementById('shovel-btn')!;
const waveLabel = document.getElementById('wave-label')!;
const waveProgress = document.getElementById('wave-progress')!;
const rendererBadge = document.getElementById('renderer-badge')!;
const speedBtn = document.getElementById('speed-btn')!;
const bgmBtn = document.getElementById('bgm-btn')!;
const muteBtn = document.getElementById('mute-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;
const plantTip = document.getElementById('plant-tip')!;
const bannerEl = document.getElementById('banner')!;

const titleOverlay = document.getElementById('title-overlay')!;
const titleBest = document.getElementById('title-best')!;
const modeCampaignBtn = document.getElementById('mode-campaign')!;
const modeEndlessBtn = document.getElementById('mode-endless')!;
const pauseOverlay = document.getElementById('pause-overlay')!;
const endOverlay = document.getElementById('end-overlay')!;
const endEmoji = document.getElementById('end-emoji')!;
const endTitle = document.getElementById('end-title')!;
const endDesc = document.getElementById('end-desc')!;
const recordPill = document.getElementById('record-pill')!;
const statKills = document.getElementById('stat-kills')!;
const statScore = document.getElementById('stat-score')!;
const statBest = document.getElementById('stat-best')!;

const playBtn = document.getElementById('play-btn')!;
const resumeBtn = document.getElementById('resume-btn')!;
const restartPauseBtn = document.getElementById('restart-pause-btn')!;
const menuPauseBtn = document.getElementById('menu-pause-btn')!;
const retryBtn = document.getElementById('retry-btn')!;
const menuEndBtn = document.getElementById('menu-end-btn')!;
const fullscreenBtn = document.getElementById('fullscreen-btn')!;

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
    // Reset dismiss state once user rotates back to landscape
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

function renderHud(snap: HudSnapshot): void {
  rendererBadge.textContent = snap.rendererName;
  const stageDef = STAGES[snap.stage];
  stageTag.textContent = `${stageDef.icon} ${stageDef.shortName}`;
  titleBest.textContent = String(snap.bestScore);

  modeCampaignBtn.classList.toggle('active', snap.variant === 'campaign');
  modeEndlessBtn.classList.toggle('active', snap.variant === 'endless');

  for (const id of STAGE_ORDER) {
    const el = stageEls.get(id);
    if (!el) continue;
    const isActive = id === snap.stage;
    el.classList.toggle('active', isActive);
    el.setAttribute('aria-checked', String(isActive));
  }

  if (snap.mode === 'title') {
    hud.classList.add('hidden');
    plantTip.classList.add('hidden');
    titleOverlay.classList.remove('hidden');
    pauseOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    return;
  }

  hud.classList.remove('hidden');
  titleOverlay.classList.add('hidden');
  pauseOverlay.classList.toggle('hidden', snap.mode !== 'paused');
  if (snap.mode === 'playing' || snap.mode === 'paused') {
    endOverlay.classList.add('hidden');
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

  waveLabel.textContent =
    snap.variant === 'endless' ? `∞ Đợt ${snap.wave}` : `Đợt ${snap.wave} / ${snap.totalWaves}`;
  waveProgress.style.width = `${Math.round(snap.waveProgress * 100)}%`;

  speedBtn.textContent = `${snap.speed}x`;
  speedBtn.classList.toggle('active', snap.speed === 2);
  bgmBtn.classList.toggle('active', snap.bgmEnabled && !snap.muted);
  muteBtn.textContent = snap.muted ? '🔇' : '🔊';
  shovelBtn.classList.toggle('selected', snap.shovelSelected);

  if (snap.shovelSelected) {
    plantTip.textContent = '⛏ Chế độ nhổ cây — Nhấp vào cây muốn tháo bỏ';
    plantTip.classList.remove('hidden');
  } else if (snap.selectedPlant) {
    const p = PLANTS[snap.selectedPlant];
    plantTip.textContent = `${p.name} (☀${p.cost}): ${p.desc}`;
    plantTip.classList.remove('hidden');
  } else {
    plantTip.classList.add('hidden');
  }

  for (const id of PLANT_ORDER) {
    const def = PLANTS[id];
    const ref = cardEls.get(id);
    if (!ref) continue;
    const ratio = snap.cooldowns[id] ?? 0;
    ref.btn.classList.toggle('selected', snap.selectedPlant === id);
    ref.btn.classList.toggle('unaffordable', snap.sun < def.cost);
    ref.btn.classList.toggle('cooling', ratio > 0);
    ref.cd.style.transform = `scaleY(${Math.max(0, Math.min(1, ratio))})`;
  }
}

async function bootstrap(): Promise<void> {
  const engine = new GameEngine(canvasContainer, {
    onHudUpdate: renderHud,
    onBanner: showBanner,
    onGameEnd: (win, stats) => {
      endEmoji.textContent = win ? '🌸' : '🌧';
      endTitle.textContent = win ? 'Chiến Thắng!' : 'Vườn Đã Bị Phá...';
      endDesc.textContent = win
        ? 'Tuyệt vời! Bạn đã bảo vệ trọn vẹn khu vườn!'
        : `Bạn đã trụ tới Đợt ${stats.waveReached}. Hãy nâng cấp đội hình và thử lại nhé!`;
      recordPill.classList.toggle('hidden', !stats.isNewRecord);
      statKills.textContent = String(stats.kills);
      statScore.textContent = String(stats.score);
      statBest.textContent = String(stats.bestScore);
      endOverlay.classList.remove('hidden');
    },
  });

  buildStageSelector(engine);
  buildSeedBar(engine);

  modeCampaignBtn.addEventListener('click', () => engine.setVariant('campaign'));
  modeEndlessBtn.addEventListener('click', () => engine.setVariant('endless'));
  playBtn.addEventListener('click', () => engine.startGame());
  resumeBtn.addEventListener('click', () => engine.setPaused(false));
  restartPauseBtn.addEventListener('click', () => engine.startGame());
  menuPauseBtn.addEventListener('click', () => engine.returnToTitle());
  retryBtn.addEventListener('click', () => engine.startGame());
  menuEndBtn.addEventListener('click', () => engine.returnToTitle());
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
    if (key === '1') engine.selectPlant('sun');
    else if (key === '2') engine.selectPlant('pea');
    else if (key === '3') engine.selectPlant('ice');
    else if (key === '4') engine.selectPlant('wasabi');
    else if (key === '5') engine.selectPlant('mortar');
    else if (key === '6') engine.selectPlant('bamboo');
    else if (key === '7') engine.selectPlant('lotus');
    else if (key === '8') engine.selectPlant('wall');
    else if (key === '9') engine.selectPlant('chili');
    else if (key === 'x') engine.toggleShovel();
    else if (key === 'escape' || key === 'p') engine.togglePause();
  });

  await engine.init();
}

void bootstrap();
