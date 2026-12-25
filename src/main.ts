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
const muteBtn = document.getElementById('mute-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;
const bannerEl = document.getElementById('banner')!;

const titleOverlay = document.getElementById('title-overlay')!;
const pauseOverlay = document.getElementById('pause-overlay')!;
const endOverlay = document.getElementById('end-overlay')!;
const endEmoji = document.getElementById('end-emoji')!;
const endTitle = document.getElementById('end-title')!;
const endDesc = document.getElementById('end-desc')!;
const statKills = document.getElementById('stat-kills')!;
const statScore = document.getElementById('stat-score')!;
const statSun = document.getElementById('stat-sun')!;

const playBtn = document.getElementById('play-btn')!;
const resumeBtn = document.getElementById('resume-btn')!;
const restartPauseBtn = document.getElementById('restart-pause-btn')!;
const menuPauseBtn = document.getElementById('menu-pause-btn')!;
const retryBtn = document.getElementById('retry-btn')!;
const menuEndBtn = document.getElementById('menu-end-btn')!;

let lastSun = -1;
let bannerTimeout: number | undefined;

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
    btn.title = `${def.name} (${def.cost} nắng, phím ${def.hotkey})`;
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

  for (const id of STAGE_ORDER) {
    const el = stageEls.get(id);
    if (!el) continue;
    const isActive = id === snap.stage;
    el.classList.toggle('active', isActive);
    el.setAttribute('aria-checked', String(isActive));
  }

  if (snap.mode === 'title') {
    hud.classList.add('hidden');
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

  waveLabel.textContent = `Đợt ${snap.wave} / ${snap.totalWaves}`;
  waveProgress.style.width = `${Math.round(snap.waveProgress * 100)}%`;

  speedBtn.textContent = `${snap.speed}x`;
  speedBtn.classList.toggle('active', snap.speed === 2);
  muteBtn.textContent = snap.muted ? '🔇' : '🔊';
  shovelBtn.classList.toggle('selected', snap.shovelSelected);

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
        : 'Đoàn quân Oni đã đột nhập vào hiên nhà. Hãy thử lại nhé!';
      statKills.textContent = String(stats.kills);
      statScore.textContent = String(stats.score);
      statSun.textContent = String(stats.sunCollected);
      endOverlay.classList.remove('hidden');
    },
  });

  buildStageSelector(engine);
  buildSeedBar(engine);

  playBtn.addEventListener('click', () => engine.startGame());
  resumeBtn.addEventListener('click', () => engine.setPaused(false));
  restartPauseBtn.addEventListener('click', () => engine.startGame());
  menuPauseBtn.addEventListener('click', () => engine.returnToTitle());
  retryBtn.addEventListener('click', () => engine.startGame());
  menuEndBtn.addEventListener('click', () => engine.returnToTitle());
  shovelBtn.addEventListener('click', () => engine.toggleShovel());
  speedBtn.addEventListener('click', () => engine.toggleSpeed());
  muteBtn.addEventListener('click', () => engine.toggleMute());
  pauseBtn.addEventListener('click', () => engine.togglePause());

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === '1') engine.selectPlant('sun');
    else if (key === '2') engine.selectPlant('pea');
    else if (key === '3') engine.selectPlant('ice');
    else if (key === '4') engine.selectPlant('wasabi');
    else if (key === '5') engine.selectPlant('mortar');
    else if (key === '6') engine.selectPlant('wall');
    else if (key === '7') engine.selectPlant('chili');
    else if (key === 'x') engine.toggleShovel();
    else if (key === 'escape' || key === 'p') engine.togglePause();
  });

  await engine.init();
}

void bootstrap();
