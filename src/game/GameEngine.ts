import {
  Application,
  Assets,
  Container,
  Graphics,
  Sprite,
  Text,
  Texture,
} from 'pixi.js';
import {
  BOONS,
  COLS,
  ENEMIES,
  getCellCenter,
  getCellPolygon,
  gridToWorld,
  LEVELS,
  MAX_BOON_LEVEL,
  MAX_PLANT_LEVEL,
  PLANT_ORDER,
  PLANTS,
  ROWS,
  rowScale,
  setActiveLawnQuad,
  SKY_SUN_VALUE,
  STAGES,
  WAVES,
  WORLD_H,
  WORLD_W,
  worldToCell,
} from './config';
import { sound } from './sound';
import {
  BoonId,
  BoonOffer,
  EndStats,
  EnemyId,
  GameMode,
  HudSnapshot,
  PlantId,
  PlayVariant,
  StageId,
  WaveSpawn,
} from './types';

type ElementKind = 'pea' | 'ice' | 'wasabi' | 'fire' | 'pierce' | 'blossom';

interface PlantEntity {
  id: number;
  type: PlantId;
  level: number; // 1..3
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  lastDrawnHp: number;
  timer: number;
  burstRemaining: number;
  burstTimer: number;
  shotCount: number;
  recoil: number;
  lungeX: number;
  bobPhase: number;
  fuseTimer: number;
  hitFlash: number;
  hasteTimer: number;
  stunTimer: number;
  container: Container;
  aura: Sprite;
  sprite: Sprite;
  shadow: Graphics;
  hpBar: Graphics;
  starText: Text;
}

interface EnemyEntity {
  id: number;
  type: EnemyId;
  row: number;
  colF: number;
  hp: number;
  maxHp: number;
  lastDrawnHp: number;
  speed: number;
  damage: number;
  knockbackVel: number;
  hitTilt: number;
  hitSquash: number;
  slowTimer: number;
  slowFactor: number;
  freezeTimer: number;
  blossomTimer: number;
  hitFlash: number;
  attacking: boolean;
  walkPhase: number;
  slamTimer: number; // Boss ground slam cooldown
  container: Container;
  sprite: Sprite;
  shadow: Graphics;
  hpBar: Graphics;
}

interface ProjectileEntity {
  kind: 'pea' | 'ice' | 'wasabi' | 'mortar';
  row: number;
  colF: number;
  damage: number;
  speed: number;
  knockback: number;
  isIce: boolean;
  isFire: boolean;
  pierceLeft: number;
  hitEnemyIds: number[];
  yOffsetBias: number;
  slowFactor: number;
  slowDuration: number;
  splashRadius: number;
  height: number;
  vy: number;
  gravity: number;
  trailTimer: number;
  sprite: Sprite;
  shadow?: Sprite;
}

interface RicochetBolt {
  kind: 'pea' | 'ice' | 'wasabi';
  isFire: boolean;
  damage: number;
  knockback: number;
  bouncesLeft: number;
  hitEnemyIds: number[];
  target: EnemyEntity;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  lastX: number;
  lastY: number;
  progress: number;
  duration: number;
  trailTimer: number;
  sprite: Sprite;
}

interface SunOrbEntity {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  value: number;
  age: number;
  lifetime: number;
  collecting: boolean;
  collectProgress: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  sparkTimer: number;
  container: Container;
  halo: Sprite;
  outerRays: Sprite;
  innerFlare: Sprite;
  orbiters: Sprite;
}

interface LanternEntity {
  row: number;
  colF: number;
  active: boolean;
  triggered: boolean;
  container: Container;
}

interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag?: number;
  life: number;
  maxLife: number;
  baseScale: number;
  expandScale: number;
  isRing: boolean;
  alignVelocity?: boolean;
  sprite: Sprite;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  sprite: Sprite;
}

interface AtmosphereParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  amp: number;
  rotSpeed: number;
  sprite: Graphics;
}

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onBanner: (text: string, durationMs?: number) => void;
  onGameEnd: (win: boolean, stats: EndStats) => void;
}

export class GameEngine {
  private app!: Application;
  private rootContainer = new Container();
  private bgLayer = new Container();
  private gridLayer = new Container();
  private shadowLayer = new Container();
  private entityLayer = new Container();
  private fxLayer = new Container();
  private sunLayer = new Container();
  private atmosphereLayer = new Container();

  private hoverGfx = new Graphics();
  private slashGfx = new Graphics();
  private screenFlashGfx = new Graphics();
  private ghostSprite: Sprite | null = null;
  private bgSprite: Sprite | null = null;
  private beamGfx: Graphics | null = null;
  private gridGuide: Graphics | null = null;
  private textures: Record<string, Texture> = {};
  private vfxTex: Record<string, Texture> = {};
  private fxPool: Sprite[] = [];
  private textTexCache = new Map<string, Texture>();

  private mode: GameMode = 'title';
  private stage: StageId = 'spring';
  private variant: PlayVariant = 'campaign';
  private levelId = 1;
  private unlockedLevel = 1;
  private activeWaves: WaveSpawn[] = LEVELS[0].waves;
  private rendererName = 'WebGL2';
  private speed: 1 | 2 = 1;
  private sun = 175;
  private score = 0;
  private kills = 0;
  private sunCollected = 0;
  private selectedPlant: PlantId | null = 'sun';
  private shovelSelected = false;
  private moveSelected = false;
  private moveSourceId: number | null = null;
  private moveCooldown = 0;
  private spirit = 35;
  private ultAiming = false;
  private ultDrawing = false;
  private slashPoints: Array<{ x: number; y: number }> = [];
  private slashFade = 0;
  private screenFlashAlpha = 0;
  private boonLevels: Partial<Record<BoonId, number>> = {};
  private boonOffers: BoonOffer[] = [];
  private boonRerollCost = 40;
  private sakuraRainTimer = 6.0;
  private lightningTimer = 5.5;
  private pendingWaveBanner = '';
  private cooldowns: Record<PlantId, number> = {
    sun: 0,
    pea: 0,
    ice: 0,
    wasabi: 0,
    mortar: 0,
    bamboo: 0,
    lotus: 0,
    wall: 0,
    chili: 0,
  };

  private nextId = 1;
  private plants: PlantEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private ricochetBolts: RicochetBolt[] = [];
  private sunOrbs: SunOrbEntity[] = [];
  private lanterns: LanternEntity[] = [];
  private particles: ParticleEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private atmosParticles: AtmosphereParticle[] = [];

  private skySunTimer = 3.5;
  private waveIndex = 0;
  private spawnedInWave = 0;
  private waveSpawnTimer = 2.6;
  private waveCooldownTimer = 0;
  private totalToSpawn = 0;
  private totalSpawned = 0;
  private screenShake = 0;
  private hitstopTimer = 0;
  private hudEmitTimer = 0;
  private elapsed = 0;

  private hoverCell: { row: number; col: number } | null = null;
  private callbacks: EngineCallbacks;
  private hostEl: HTMLElement;

  constructor(hostEl: HTMLElement, callbacks: EngineCallbacks) {
    this.hostEl = hostEl;
    this.callbacks = callbacks;
    this.unlockedLevel = this.loadUnlockedLevel();
    this.levelId = this.unlockedLevel;
    this.stage = this.getActiveLevel().stage;
    this.activeWaves = this.getActiveLevel().waves;
    this.totalToSpawn = this.activeWaves.reduce((acc, w) => acc + w.count, 0);
  }

  private loadUnlockedLevel(): number {
    try {
      const saved = Number(localStorage.getItem('hqbn_unlocked_level') || '1');
      return Math.max(1, Math.min(LEVELS.length, Number.isFinite(saved) ? saved : 1));
    } catch {
      return 1;
    }
  }

  private saveUnlockedLevel(lvl: number): void {
    this.unlockedLevel = Math.max(this.unlockedLevel, Math.min(LEVELS.length, lvl));
    try {
      localStorage.setItem('hqbn_unlocked_level', String(this.unlockedLevel));
    } catch {
      // ignore storage errors
    }
  }

  public getActiveLevel() {
    return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, this.levelId - 1))];
  }

  public getAvailablePlants(): PlantId[] {
    if (this.variant === 'endless') {
      return PLANT_ORDER;
    }
    return this.getActiveLevel().availablePlants;
  }

  private getScoreKey(): string {
    return this.variant === 'endless' ? `hqbn_best_${this.stage}_endless` : `hqbn_best_lvl_${this.levelId}`;
  }

  public getBestScore(): number {
    try {
      return Number(localStorage.getItem(this.getScoreKey()) || '0') || 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(score: number): { bestScore: number; isNewRecord: boolean } {
    const prev = this.getBestScore();
    if (score > prev) {
      try {
        localStorage.setItem(this.getScoreKey(), String(score));
      } catch {
        // ignore storage quota errors
      }
      return { bestScore: score, isNewRecord: true };
    }
    return { bestScore: prev, isNewRecord: false };
  }

  private isMobile = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 960);

  private syncTickerFps(): void {
    if (!this.app) return;
    if (this.mode === 'playing') {
      // 0 = native display VSync (locked smooth 60 FPS on 60Hz phones, zero half-rate 30fps drops!)
      this.app.ticker.maxFPS = 0;
    } else {
      // Gentle 24 FPS on Title / Pause / End screens to keep phone cool
      this.app.ticker.maxFPS = 24;
    }
  }

  public async init(): Promise<void> {
    this.app = new Application();
    await this.app.init({
      width: WORLD_W,
      height: WORLD_H,
      preference: 'webgl',
      antialias: !this.isMobile,
      backgroundColor: 0x3b5832,
      resolution: this.isMobile
        ? Math.min(window.devicePixelRatio || 1, 1.35)
        : Math.min(window.devicePixelRatio || 1, 1.5),
      autoDensity: true,
    });
    this.syncTickerFps();

    const renderer = this.app.renderer as unknown as {
      gl?: WebGLRenderingContext | WebGL2RenderingContext;
    };
    if (typeof WebGL2RenderingContext !== 'undefined' && renderer.gl instanceof WebGL2RenderingContext) {
      this.rendererName = 'WebGL2';
    } else if (renderer.gl) {
      this.rendererName = 'WebGL';
    } else {
      this.rendererName = 'Canvas';
    }

    this.hostEl.appendChild(this.app.canvas);
    this.app.stage.addChild(this.rootContainer);
    this.slashGfx.blendMode = 'add';
    this.rootContainer.addChild(
      this.bgLayer,
      this.gridLayer,
      this.shadowLayer,
      this.entityLayer,
      this.fxLayer,
      this.sunLayer,
      this.atmosphereLayer,
      this.slashGfx,
      this.screenFlashGfx,
    );
    this.entityLayer.sortableChildren = true;

    await this.loadAssets();
    this.bakeVfxTextures();
    this.buildBackgroundAndGrid();
    this.buildAtmosphere();
    this.bindInput();
    this.setupVisibilityPause();

    this.app.ticker.add((ticker) => {
      const rawDt = Math.min(ticker.deltaMS / 1000, 0.05);
      this.update(rawDt);
    });

    this.emitHud();
  }

  private async loadAssets(): Promise<void> {
    const manifest: Record<string, string> = {
      bg_spring: STAGES.spring.bg,
      bg_autumn: STAGES.autumn.bg,
      bg_night: STAGES.night.bg,
      bg_winter: STAGES.winter.bg,
      lantern: './assets/torii_lantern.png',
      sun: PLANTS.sun.sprite,
      pea: PLANTS.pea.sprite,
      ice: PLANTS.ice.sprite,
      wasabi: PLANTS.wasabi.sprite,
      mortar: PLANTS.mortar.sprite,
      bamboo: PLANTS.bamboo.sprite,
      lotus: PLANTS.lotus.sprite,
      wall: PLANTS.wall.sprite,
      chili: PLANTS.chili.sprite,
      slime: ENEMIES.slime.sprite,
      kappa: ENEMIES.kappa.sprite,
      beetle: ENEMIES.beetle.sprite,
      ghost: ENEMIES.ghost.sprite,
      tanuki: ENEMIES.tanuki.sprite,
      boss: ENEMIES.boss.sprite,
    };

    await Promise.all(
      Object.entries(manifest).map(async ([key, url]) => {
        const tex = await Assets.load<Texture>(url);
        this.textures[key] = tex;
      }),
    );
  }

  /** Pre-bake all recurring particles, projectiles, auras & sun layers ONCE into GPU textures for zero-GC 60 FPS! */
  private bakeVfxTextures(): void {
    const bake = (key: string, draw: (g: Graphics) => void) => {
      const g = new Graphics();
      draw(g);
      this.vfxTex[key] = this.app.renderer.generateTexture({ target: g, resolution: 2 });
      g.destroy();
    };

    bake('dot', (g) => {
      g.circle(0, 0, 7);
      g.fill({ color: 0xffffff, alpha: 0.95 });
    });

    bake('spark', (g) => {
      g.moveTo(14, 0).lineTo(0, -2.8).lineTo(-10, 0).lineTo(0, 2.8).closePath();
      g.fill({ color: 0xffffff, alpha: 0.96 });
    });

    bake('ring', (g) => {
      g.circle(0, 0, 24);
      g.stroke({ color: 0xffffff, width: 5, alpha: 0.92 });
    });

    bake('star', (g) => {
      const sz = 28;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const rOut = i % 2 === 0 ? sz : sz * 0.78;
        g.moveTo(Math.cos(a - 0.22) * 4.5, Math.sin(a - 0.22) * 4.5)
          .lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut)
          .lineTo(Math.cos(a + 0.22) * 4.5, Math.sin(a + 0.22) * 4.5)
          .closePath();
        g.fill({ color: 0xffffff, alpha: 0.92 });
      }
      g.circle(0, 0, 6.5);
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    bake('streak', (g) => {
      g.moveTo(10, 0).lineTo(-14, -2.8).lineTo(-14, 2.8).closePath();
      g.fill({ color: 0xffffff, alpha: 0.7 });
    });

    bake('diamond', (g) => {
      g.moveTo(0, -5).lineTo(4, 0).lineTo(0, 5).lineTo(-4, 0).closePath();
      g.fill({ color: 0xffffff, alpha: 0.9 });
    });

    bake('muzzle', (g) => {
      g.moveTo(-12, -9).lineTo(18, 0).lineTo(-12, 9).lineTo(-4, 0).closePath();
      g.fill({ color: 0xffffff, alpha: 0.9 });
      g.circle(-2, 0, 5);
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    bake('spear_wave', (g) => {
      g.moveTo(-58, -18).lineTo(66, 0).lineTo(-58, 18).lineTo(-24, 0).closePath();
      g.fill({ color: 0xa6ff66, alpha: 0.92 });
      g.moveTo(-42, -6).lineTo(72, 0).lineTo(-42, 6).closePath();
      g.fill({ color: 0xffffff, alpha: 0.96 });
    });

    bake('aura', (g) => {
      g.ellipse(0, 0, 36, 14);
      g.stroke({ color: 0xffffff, width: 3.5, alpha: 0.88 });
    });

    bake('shadow_orb', (g) => {
      g.ellipse(0, 0, 12, 5);
      g.fill({ color: 0x241418, alpha: 0.3 });
    });

    // Weapon projectiles pre-baked into crisp GPU textures
    bake('proj_pea', (g) => {
      g.ellipse(0, 0, 18, 6.5);
      g.fill({ color: 0x9cff6b, alpha: 0.34 });
      g.moveTo(-15, 0).lineTo(12, 0);
      g.stroke({ color: 0xeaffd6, width: 3, cap: 'round' });
      g.moveTo(17, 0).lineTo(6, -5.5).lineTo(9, 0).lineTo(6, 5.5).closePath();
      g.fill({ color: 0x45d43d });
      g.stroke({ color: 0xffffff, width: 1.4 });
      g.moveTo(-10, 0).lineTo(-17, -5.5).lineTo(-13, 0).closePath();
      g.fill({ color: 0xa6ff6b });
      g.moveTo(-10, 0).lineTo(-17, 5.5).lineTo(-13, 0).closePath();
      g.fill({ color: 0xa6ff6b });
    });

    bake('proj_fire', (g) => {
      g.ellipse(0, 0, 20, 8);
      g.fill({ color: 0xff8c2b, alpha: 0.45 });
      g.moveTo(-16, 0).lineTo(13, 0);
      g.stroke({ color: 0xfff0b3, width: 3.4, cap: 'round' });
      g.moveTo(19, 0).lineTo(5, -6.5).lineTo(9, 0).lineTo(5, 6.5).closePath();
      g.fill({ color: 0xff4518 });
      g.stroke({ color: 0xfff5c0, width: 1.6 });
      g.moveTo(-9, 0).lineTo(-18, -6).lineTo(-12, 0).closePath();
      g.fill({ color: 0xffb732 });
      g.moveTo(-9, 0).lineTo(-18, 6).lineTo(-12, 0).closePath();
      g.fill({ color: 0xffb732 });
    });

    bake('proj_ice', (g) => {
      const rOuter = 12;
      const rInner = 5;
      g.circle(0, 0, rOuter + 3);
      g.fill({ color: 0x9cf2ff, alpha: 0.34 });
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const r = k % 2 === 0 ? rOuter : rInner;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill({ color: 0x45d2ff });
      g.stroke({ color: 0xf0fcff, width: 1.8 });
      g.circle(0, 0, 3.2);
      g.fill({ color: 0xffffff, alpha: 0.95 });
    });

    bake('proj_wasabi', (g) => {
      g.ellipse(0, 0, 17, 6.5);
      g.fill({ color: 0xd9ff70, alpha: 0.38 });
      g.moveTo(15, 0).lineTo(-4, -5.5).lineTo(-14, 0).lineTo(-4, 5.5).closePath();
      g.fill({ color: 0x8dff3b });
      g.stroke({ color: 0xf6ffdb, width: 1.8 });
      g.moveTo(9, 0).lineTo(-7, 0);
      g.stroke({ color: 0xffffff, width: 2.2 });
    });

    bake('proj_mortar', (g) => {
      const sz = 11.5;
      g.circle(0, 0, sz + 5.5);
      g.fill({ color: 0xffb7cf, alpha: 0.42 });
      g.circle(0, 0, sz);
      g.fill({ color: 0xff5a96 });
      g.stroke({ color: 0xfff0f5, width: 2.2 });
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        g.circle(Math.cos(a) * (sz * 0.48), Math.sin(a) * (sz * 0.48), sz * 0.26);
        g.fill({ color: 0xffe4f0, alpha: 0.9 });
      }
    });

    // Radiant Hikari Sun Orb 5 GPU-batched sprite layers
    bake('sun_halo', (g) => {
      g.circle(0, 0, 38);
      g.fill({ color: 0xffb300, alpha: 0.22 });
      g.circle(0, 0, 27);
      g.fill({ color: 0xffe066, alpha: 0.36 });
    });

    bake('sun_rays', (g) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const isLong = i % 2 === 0;
        const rIn = 14;
        const rOut = isLong ? 30 : 23;
        const halfW = isLong ? 0.14 : 0.11;
        g.moveTo(Math.cos(a - halfW) * rIn, Math.sin(a - halfW) * rIn)
          .lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut)
          .lineTo(Math.cos(a + halfW) * rIn, Math.sin(a + halfW) * rIn)
          .closePath();
        g.fill({ color: isLong ? 0xffe46b : 0xffb830, alpha: isLong ? 0.85 : 0.62 });
      }
    });

    bake('sun_core', (g) => {
      g.circle(0, 0, 17);
      g.fill({ color: 0xffa600 });
      g.circle(0, 0, 14.5);
      g.fill({ color: 0xffd53d });
      g.circle(-2, -2, 10.5);
      g.fill({ color: 0xfff08a });
      g.ellipse(-5.5, -5.5, 4.6, 2.8);
      g.fill({ color: 0xffffff, alpha: 0.92 });
      g.circle(5, 5.5, 2);
      g.fill({ color: 0xfff8cc, alpha: 0.75 });
      g.circle(0, 0, 17);
      g.stroke({ color: 0xfff8d6, width: 2.2, alpha: 0.95 });
    });

    bake('sun_flare', (g) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        g.moveTo(Math.cos(a - 0.18) * 3.5, Math.sin(a - 0.18) * 3.5)
          .lineTo(Math.cos(a) * 24, Math.sin(a) * 24)
          .lineTo(Math.cos(a + 0.18) * 3.5, Math.sin(a + 0.18) * 3.5)
          .closePath();
        g.fill({ color: 0xfff9d6, alpha: 0.72 });
      }
      g.circle(0, 0, 5.5);
      g.fill({ color: 0xffffff, alpha: 0.8 });
    });

    bake('sun_orbit', (g) => {
      g.circle(24, 0, 2.8);
      g.fill({ color: 0xfff3a8, alpha: 0.92 });
      g.circle(-21, 9, 2.1);
      g.fill({ color: 0xffd54f, alpha: 0.8 });
      g.circle(-6, -24, 1.8);
      g.fill({ color: 0xffffff, alpha: 0.85 });
      // Invisible balance point so bounding box stays centered at (0,0)
      g.circle(0, 0, 26);
      g.fill({ color: 0x000000, alpha: 0 });
    });
  }

  private acquireFxSprite(texKey: string, tint = 0xffffff, additive = false, parent: Container = this.fxLayer): Sprite {
    let sp = this.fxPool.pop();
    if (!sp) {
      sp = new Sprite(this.vfxTex[texKey]);
      sp.anchor.set(0.5);
    } else {
      sp.texture = this.vfxTex[texKey];
    }
    sp.tint = tint;
    sp.blendMode = additive ? 'add' : 'normal';
    sp.alpha = 1;
    sp.rotation = 0;
    sp.scale.set(1);
    sp.visible = true;
    if (sp.parent !== parent) {
      parent.addChild(sp);
    }
    return sp;
  }

  private releaseFxSprite(sp: Sprite): void {
    sp.visible = false;
    if (sp.parent) sp.parent.removeChild(sp);
    if (this.fxPool.length < 220) {
      this.fxPool.push(sp);
    } else {
      sp.destroy();
    }
  }

  private buildBackgroundAndGrid(): void {
    setActiveLawnQuad(STAGES[this.stage].lawnQuad);
    this.bgSprite = new Sprite(this.textures[`bg_${this.stage}`]);
    this.bgSprite.width = WORLD_W;
    this.bgSprite.height = WORLD_H;
    this.bgLayer.addChild(this.bgSprite);

    this.beamGfx = new Graphics();
    this.bgLayer.addChild(this.beamGfx);
    this.drawBeams();

    this.gridGuide = new Graphics();
    this.redrawGridGuide();
    this.gridLayer.addChild(this.gridGuide);
    this.gridLayer.addChild(this.hoverGfx);

    // Pre-draw full-screen flash rect ONCE (zero per-frame clear/fill!)
    this.screenFlashGfx.clear();
    this.screenFlashGfx.rect(0, 0, WORLD_W, WORLD_H);
    this.screenFlashGfx.fill({ color: 0xffe4f2, alpha: 1 });
    this.screenFlashGfx.alpha = 0;
    this.screenFlashGfx.visible = false;

    this.ghostSprite = new Sprite(this.textures.pea);
    this.ghostSprite.anchor.set(0.5, 0.92);
    this.ghostSprite.alpha = 0.56;
    this.ghostSprite.visible = false;
    this.gridLayer.addChild(this.ghostSprite);
  }

  private drawBeams(): void {
    if (!this.beamGfx) return;
    const def = STAGES[this.stage];
    this.beamGfx.clear();
    this.beamGfx.moveTo(150, 0).lineTo(430, 0).lineTo(970, 720).lineTo(540, 720).closePath();
    this.beamGfx.fill({ color: def.beamColor, alpha: def.beamAlpha });
    this.beamGfx.moveTo(560, 0).lineTo(760, 0).lineTo(1230, 720).lineTo(970, 720).closePath();
    this.beamGfx.fill({ color: def.beamColor, alpha: def.beamAlpha * 0.72 });
  }

  private redrawGridGuide(): void {
    if (!this.gridGuide) return;
    this.gridGuide.clear();
    const strokeCol = this.stage === 'winter' ? 0x6b9ac4 : this.stage === 'night' ? 0xd0e8ff : 0xffffff;
    const strokeAlpha = this.stage === 'winter' ? 0.18 : this.stage === 'night' ? 0.14 : 0.12;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const poly = getCellPolygon(r, c);
        this.gridGuide.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) this.gridGuide.lineTo(poly[i].x, poly[i].y);
        this.gridGuide.closePath();
        this.gridGuide.stroke({
          color: strokeCol,
          alpha: strokeAlpha,
          width: 1,
        });
      }
    }
  }

  private buildAtmosphere(): void {
    const old = this.atmosphereLayer.removeChildren();
    for (const c of old) c.destroy({ children: true });
    this.atmosParticles = [];

    const mode = STAGES[this.stage].atmosphere;
    const baseCount = mode === 'snow' ? 34 : mode === 'firefly' ? 24 : 20;
    const count = this.isMobile ? Math.round(baseCount * 0.55) : baseCount;

    for (let i = 0; i < count; i++) {
      const g = new Graphics();
      let p: AtmosphereParticle;

      if (mode === 'maple') {
        const colors = [0xe84830, 0xf27d29, 0xd93226, 0xf7a438];
        const col = colors[Math.floor(Math.random() * colors.length)];
        const s = 6 + Math.random() * 5;
        g.moveTo(0, -s).lineTo(s * 0.45, -s * 0.25).lineTo(s, 0).lineTo(s * 0.35, s * 0.45).lineTo(0, s * 0.9).lineTo(-s * 0.35, s * 0.45).lineTo(-s, 0).lineTo(-s * 0.45, -s * 0.25).closePath();
        g.fill({ color: col, alpha: 0.85 });
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -30 - Math.random() * 34,
          vy: 18 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2,
          amp: 20 + Math.random() * 24,
          rotSpeed: (Math.random() - 0.5) * 4.4,
          sprite: g,
        };
      } else if (mode === 'firefly') {
        g.circle(0, 0, 10 + Math.random() * 6);
        g.fill({ color: 0xffeb85, alpha: 0.22 });
        g.circle(0, 0, 3.2 + Math.random() * 1.8);
        g.fill({ color: 0xfff8c4, alpha: 0.95 });
        p = {
          x: Math.random() * WORLD_W,
          y: 80 + Math.random() * (WORLD_H - 120),
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 12,
          phase: Math.random() * Math.PI * 2,
          amp: 12 + Math.random() * 18,
          rotSpeed: 0,
          sprite: g,
        };
      } else if (mode === 'snow') {
        const r = 2 + Math.random() * 3.5;
        g.circle(0, 0, r * 1.8);
        g.fill({ color: 0xe6f6ff, alpha: 0.28 });
        g.circle(0, 0, r);
        g.fill({ color: 0xffffff, alpha: 0.92 });
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -14 - Math.random() * 18,
          vy: 28 + Math.random() * 30,
          phase: Math.random() * Math.PI * 2,
          amp: 16 + Math.random() * 16,
          rotSpeed: 0,
          sprite: g,
        };
      } else {
        const s = 4 + Math.random() * 5;
        g.ellipse(0, 0, s, s * 0.56);
        g.fill({ color: Math.random() > 0.35 ? 0xffb7c9 : 0xffd7e2, alpha: 0.8 });
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -24 - Math.random() * 26,
          vy: 14 + Math.random() * 20,
          phase: Math.random() * Math.PI * 2,
          amp: 14 + Math.random() * 20,
          rotSpeed: (Math.random() - 0.5) * 3.2,
          sprite: g,
        };
      }

      g.position.set(p.x, p.y);
      this.atmosphereLayer.addChild(g);
      this.atmosParticles.push(p);
    }
  }

  public setStage(stageId: StageId): void {
    this.stage = stageId;
    const def = STAGES[stageId];
    setActiveLawnQuad(def.lawnQuad);
    if (this.bgSprite) {
      this.bgSprite.texture = this.textures[`bg_${stageId}`];
    }
    this.drawBeams();
    this.redrawGridGuide();
    this.buildAtmosphere();
    this.updateHoverVisual();
    this.emitHud();
  }

  public setVariant(variant: PlayVariant): void {
    this.variant = variant;
    if (variant === 'campaign') {
      this.setStage(this.getActiveLevel().stage);
    }
    this.emitHud();
  }

  public setLevel(levelId: number): void {
    if (levelId < 1 || levelId > this.unlockedLevel) return;
    this.levelId = levelId;
    this.variant = 'campaign';
    const lvl = this.getActiveLevel();
    this.setStage(lvl.stage);
    this.emitHud();
  }

  public nextLevel(): void {
    if (this.levelId < LEVELS.length) {
      this.saveUnlockedLevel(this.levelId + 1);
      this.levelId++;
      this.variant = 'campaign';
      this.setStage(this.getActiveLevel().stage);
      this.startGame();
    }
  }

  public unlockAllLevels(): void {
    this.saveUnlockedLevel(LEVELS.length);
    this.emitHud();
  }

  private bindInput(): void {
    const canvas = this.app.canvas;
    const toWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * WORLD_W,
        y: ((clientY - rect.top) / rect.height) * WORLD_H,
      };
    };

    canvas.addEventListener('pointermove', (e) => {
      const pt = toWorld(e.clientX, e.clientY);

      if (this.mode === 'playing' && this.ultAiming && this.ultDrawing) {
        const last = this.slashPoints[this.slashPoints.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 14) {
          this.slashPoints.push(pt);
          this.redrawLiveSlash();
        }
        return;
      }

      this.hoverCell = worldToCell(pt.x, pt.y);
      this.updateHoverVisual();

      // Swipe/drag across sun orbs to collect them effortlessly on mobile
      if (this.mode === 'playing' && (e.buttons > 0 || e.pointerType === 'touch')) {
        for (let i = this.sunOrbs.length - 1; i >= 0; i--) {
          const orb = this.sunOrbs[i];
          if (orb.collecting) continue;
          const dx = pt.x - orb.x;
          const dy = pt.y - orb.y;
          if (dx * dx + dy * dy <= 64 * 64) {
            this.collectSun(orb);
          }
        }
      }
    });

    canvas.addEventListener('pointerup', () => {
      if (this.mode === 'playing' && this.ultAiming && this.ultDrawing) {
        this.ultDrawing = false;
        this.executeSakuraSlash();
      }
    });

    canvas.addEventListener('pointerleave', () => {
      if (this.mode === 'playing' && this.ultAiming && this.ultDrawing) {
        this.ultDrawing = false;
        this.executeSakuraSlash();
      }
      this.hoverCell = null;
      this.updateHoverVisual();
    });

    canvas.addEventListener('pointerdown', (e) => {
      sound.unlock();
      if (this.mode !== 'playing') return;
      const pt = toWorld(e.clientX, e.clientY);

      // Anime Ultimate: start drawing Sakura Katana Slash!
      if (this.ultAiming) {
        this.ultDrawing = true;
        this.slashPoints = [pt];
        this.redrawLiveSlash();
        return;
      }

      // Generous touch magnet radius for collecting sun orbs on mobile
      for (let i = this.sunOrbs.length - 1; i >= 0; i--) {
        const orb = this.sunOrbs[i];
        if (orb.collecting) continue;
        const dx = pt.x - orb.x;
        const dy = pt.y - orb.y;
        if (dx * dx + dy * dy <= 64 * 64) {
          this.collectSun(orb);
          return;
        }
      }

      const cell = worldToCell(pt.x, pt.y);
      if (!cell) return;

      if (this.shovelSelected) {
        this.removePlantAt(cell.row, cell.col);
        return;
      }

      if (this.moveSelected) {
        this.handleMoveOrSwap(cell.row, cell.col);
        return;
      }

      if (this.selectedPlant) {
        this.tryPlaceOrMergePlant(this.selectedPlant, cell.row, cell.col);
      } else {
        // Clicking a placed unit when no shop card is selected lets you pick it up to move/swap!
        const clicked = this.plants.find((p) => p.row === cell.row && p.col === cell.col);
        if (clicked && this.moveCooldown <= 0) {
          this.moveSelected = true;
          this.moveSourceId = clicked.id;
          this.updateHoverVisual();
          this.emitHud();
        }
      }
    });
  }

  private setupVisibilityPause(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'playing') this.setPaused(true);
        if (this.app) this.app.ticker.stop();
      } else {
        if (this.app) this.app.ticker.start();
      }
    });
  }

  // ==================== PUBLIC CONTROLS ====================
  public startGame(): void {
    sound.unlock();
    const levelDef = this.getActiveLevel();
    if (this.variant === 'campaign') {
      this.stage = levelDef.stage;
      this.activeWaves = levelDef.waves;
    } else {
      this.activeWaves = WAVES;
    }
    this.totalToSpawn = this.activeWaves.reduce((acc, w) => acc + w.count, 0);

    const stageDef = STAGES[this.stage];
    setActiveLawnQuad(stageDef.lawnQuad);
    if (this.bgSprite) {
      this.bgSprite.texture = this.textures[`bg_${this.stage}`];
    }
    this.drawBeams();
    this.redrawGridGuide();
    this.buildAtmosphere();

    this.clearEntities();
    this.mode = 'playing';
    this.sun = this.variant === 'campaign' ? levelDef.startingSun : stageDef.startingSun;
    this.score = 0;
    this.kills = 0;
    this.sunCollected = 0;
    this.speed = 1;
    this.selectedPlant = this.getAvailablePlants()[0] ?? 'sun';
    this.shovelSelected = false;
    this.moveSelected = false;
    this.moveSourceId = null;
    this.moveCooldown = 0;
    this.spirit = 40;
    this.ultAiming = false;
    this.ultDrawing = false;
    this.slashPoints = [];
    this.slashFade = 0;
    this.screenFlashAlpha = 0;
    this.slashGfx.clear();
    this.screenFlashGfx.alpha = 0;
    this.screenFlashGfx.visible = false;
    this.boonLevels = {};
    this.boonOffers = [];
    this.boonRerollCost = 40;
    this.sakuraRainTimer = 6.5;
    this.lightningTimer = 5.5;
    this.pendingWaveBanner = '';
    PLANT_ORDER.forEach((id) => {
      this.cooldowns[id] = 0;
    });

    this.waveIndex = 0;
    this.spawnedInWave = 0;
    this.waveSpawnTimer = 2.6;
    this.waveCooldownTimer = 0;
    this.totalSpawned = 0;
    this.skySunTimer = this.stage === 'night' ? 4.8 : 3.2;
    this.screenShake = 0;
    this.hitstopTimer = 0;

    this.spawnLanterns();
    sound.playWaveHorn();
    sound.startBgm();
    const header = this.variant === 'endless' ? `${stageDef.icon} ∞ Vô Tận` : `${stageDef.icon} ${levelDef.title}`;
    this.callbacks.onBanner(`${header} — ${this.activeWaves[0]?.label ?? 'Sẵn sàng!'}`, 2400);
    this.emitHud();
  }

  public returnToTitle(): void {
    sound.stopBgm();
    this.ultAiming = false;
    this.slashGfx.clear();
    this.screenFlashAlpha = 0;
    this.screenFlashGfx.alpha = 0;
    this.screenFlashGfx.visible = false;
    this.clearEntities();
    this.mode = 'title';
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (paused && this.mode === 'playing') {
      this.mode = 'paused';
      this.emitHud();
    } else if (!paused && this.mode === 'paused') {
      this.mode = 'playing';
      this.emitHud();
    }
  }

  public togglePause(): void {
    if (this.mode === 'playing') this.setPaused(true);
    else if (this.mode === 'paused') this.setPaused(false);
  }

  public toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.emitHud();
  }

  public toggleMute(): void {
    sound.toggleMute();
    this.emitHud();
  }

  public toggleBgm(): void {
    sound.unlock();
    sound.toggleBgm();
    this.emitHud();
  }

  public selectPlant(id: PlantId): void {
    if (!this.getAvailablePlants().includes(id)) return;
    sound.unlock();
    this.shovelSelected = false;
    this.moveSelected = false;
    this.moveSourceId = null;
    this.ultAiming = false;
    this.selectedPlant = this.selectedPlant === id ? null : id;
    this.updateHoverVisual();
    this.emitHud();
  }

  public toggleShovel(): void {
    sound.unlock();
    this.moveSelected = false;
    this.moveSourceId = null;
    this.ultAiming = false;
    this.shovelSelected = !this.shovelSelected;
    if (this.shovelSelected) this.selectedPlant = null;
    this.updateHoverVisual();
    this.emitHud();
  }

  public toggleMove(): void {
    sound.unlock();
    if (this.moveCooldown > 0 && !this.moveSelected) return;
    this.shovelSelected = false;
    this.ultAiming = false;
    this.moveSelected = !this.moveSelected;
    this.moveSourceId = null;
    if (this.moveSelected) this.selectedPlant = null;
    this.updateHoverVisual();
    this.emitHud();
  }

  public triggerUltimate(): void {
    sound.unlock();
    if (this.mode !== 'playing' || this.spirit < 100) return;
    if (this.ultAiming) {
      this.slashPoints = [
        { x: 260, y: 580 },
        { x: 640, y: 410 },
        { x: 1040, y: 240 },
      ];
      this.executeSakuraSlash();
      return;
    }
    this.ultAiming = true;
    this.ultDrawing = false;
    this.slashPoints = [];
    this.shovelSelected = false;
    this.moveSelected = false;
    this.moveSourceId = null;
    this.callbacks.onBanner('⚡ VUỐT TAY CHÉM NHẤT KIẾM ANH ĐÀO!', 2600);
    this.emitHud();
  }

  public getBoonLevel(id: BoonId): number {
    return this.boonLevels[id] ?? 0;
  }

  private getAegisHpMult(): number {
    const lv = this.getBoonLevel('iron_aegis');
    return lv === 3 ? 2.15 : lv === 2 ? 1.7 : lv === 1 ? 1.35 : 1;
  }

  private getPlantCooldownDuration(id: PlantId): number {
    const lv = this.getBoonLevel('swift_deploy');
    const mult = lv === 3 ? 0.42 : lv === 2 ? 0.58 : lv === 1 ? 0.75 : 1;
    return PLANTS[id].cooldown * mult;
  }

  private getMoveCooldownDuration(): number {
    const lv = this.getBoonLevel('swift_deploy');
    const mult = lv === 3 ? 0.28 : lv === 2 ? 0.5 : lv === 1 ? 0.7 : 1;
    return 3.2 * mult;
  }

  public chooseBoon(id: BoonId): void {
    if (this.mode !== 'boon') return;
    const prevLv = this.getBoonLevel(id);
    const nextLv = Math.min(MAX_BOON_LEVEL, prevLv + 1);
    this.boonLevels[id] = nextLv;
    sound.playBoonPick();

    if (id === 'golden_sun') {
      const bonusSun = nextLv === 3 ? 225 : nextLv === 2 ? 150 : 100;
      this.sun += bonusSun;
      this.sunCollected += bonusSun;
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.42, `+${bonusSun} ☀`, 0xffe066);
    } else if (id === 'iron_aegis') {
      const mult = this.getAegisHpMult();
      for (const p of this.plants) {
        const def = PLANTS[p.type];
        const newMax = Math.round(def.hp * (1 + (p.level - 1) * 0.5) * mult);
        const gain = Math.max(Math.round(newMax * 0.35), newMax - p.maxHp);
        p.maxHp = newMax;
        p.hp = Math.min(p.maxHp, p.hp + gain);
        p.lastDrawnHp = -1;
      }
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.42, `🛡 GIÁP THẦN Lv.${nextLv}!`, 0x90e0ff);
    } else if (nextLv >= 2) {
      const def = BOONS.find((b) => b.id === id);
      if (def) {
        this.spawnFloatingText(
          WORLD_W * 0.5,
          WORLD_H * 0.42,
          `${def.icon} ${nextLv === 3 ? 'CỰC Ý ★3!' : 'NÂNG CẤP ★2!'}`,
          nextLv === 3 ? 0xffd54f : 0x80f0ff,
        );
      }
    }

    this.boonOffers = [];
    this.mode = 'playing';
    if (this.pendingWaveBanner) {
      sound.playWaveHorn();
      this.callbacks.onBanner(this.pendingWaveBanner, 2400);
      this.pendingWaveBanner = '';
    }
    this.emitHud();
  }

  public rerollBoons(): void {
    if (this.mode !== 'boon' || this.sun < this.boonRerollCost) return;
    this.sun -= this.boonRerollCost;
    this.boonRerollCost += 20;
    sound.playSwap();
    this.dealBoonOffers();
    this.emitHud();
  }

  private gainSpirit(amount: number): void {
    if (this.spirit >= 100) return;
    const km = this.getBoonLevel('katana_mastery');
    const mult = km === 3 ? 2.1 : km === 2 ? 1.7 : km === 1 ? 1.35 : 1;
    this.spirit = Math.min(100, this.spirit + amount * mult);
  }

  private dealBoonOffers(): void {
    const prevIds = new Set(this.boonOffers.map((o) => o.def.id));
    const eligible = BOONS.filter((b) => this.getBoonLevel(b.id) < MAX_BOON_LEVEL);
    const upgradeable = eligible.filter((b) => this.getBoonLevel(b.id) > 0);
    const fresh = eligible.filter((b) => this.getBoonLevel(b.id) === 0);

    const shuffle = <T>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
    const picked: typeof BOONS = [];

    // Guarantee 1-2 Upgrade offers whenever the player owns upgradeable cards!
    const upgShuffled = shuffle(upgradeable.filter((b) => !prevIds.has(b.id)));
    const upgFallback = shuffle(upgradeable);
    const upgPool = upgShuffled.length > 0 ? upgShuffled : upgFallback;
    if (upgPool.length > 0) {
      picked.push(upgPool[0]);
      if (upgPool.length > 1 && Math.random() < 0.55) {
        picked.push(upgPool[1]);
      }
    }

    // Fill remaining slots from fresh/other eligible cards avoiding duplicates
    const remaining = shuffle([
      ...fresh.filter((b) => !prevIds.has(b.id)),
      ...eligible.filter((b) => !picked.includes(b)),
    ]);
    for (const b of remaining) {
      if (picked.length >= 3) break;
      if (!picked.includes(b)) picked.push(b);
    }

    this.boonOffers = shuffle(picked).map((def) => {
      const cur = this.getBoonLevel(def.id);
      return { def, currentLevel: cur, nextLevel: Math.min(MAX_BOON_LEVEL, cur + 1) };
    });
  }

  private openBoonDraft(nextBanner: string): void {
    this.boonOffers = [];
    this.boonRerollCost = 40;
    this.dealBoonOffers();
    if (this.boonOffers.length === 0) {
      // All 14 cards maxed! Grant a juicy Sun bonus instead and continue smoothly
      this.sun += 150;
      this.callbacks.onBanner(nextBanner, 2400);
      return;
    }
    this.pendingWaveBanner = nextBanner;
    this.mode = 'boon';
    sound.playBoonPick();
    this.emitHud();
  }

  private handleMoveOrSwap(row: number, col: number): void {
    if (this.moveCooldown > 0) return;
    const target = this.plants.find((p) => p.row === row && p.col === col);

    if (this.moveSourceId === null) {
      if (!target) return;
      this.moveSourceId = target.id;
      sound.playSwap();
      const pos = getCellCenter(row, col);
      this.spawnRing(pos.x, pos.y - 16, 0x70e4ff, 16, 2.1, 0.25);
      this.updateHoverVisual();
      this.emitHud();
      return;
    }

    const source = this.plants.find((p) => p.id === this.moveSourceId);
    if (!source) {
      this.moveSourceId = null;
      this.emitHud();
      return;
    }

    if (source.row === row && source.col === col) {
      this.moveSourceId = null;
      this.updateHoverVisual();
      this.emitHud();
      return;
    }

    // Direct Board Merge! Dragging/tapping onto identical hero upgrades it for FREE!
    if (target && target.type === source.type && target.level < MAX_PLANT_LEVEL && !PLANTS[target.type].isExplosive) {
      const def = PLANTS[target.type];
      target.level = Math.min(MAX_PLANT_LEVEL, target.level + 1);
      target.maxHp = Math.round(def.hp * (1 + (target.level - 1) * 0.5) * this.getAegisHpMult());
      target.hp = target.maxHp;
      target.lastDrawnHp = -1;
      target.recoil = 0.45;
      target.starText.text = target.level === 2 ? '★' : '★★';

      // Remove consumed source unit
      this.entityLayer.removeChild(source.container);
      source.container.destroy({ children: true });
      const sIdx = this.plants.indexOf(source);
      if (sIdx !== -1) this.plants.splice(sIdx, 1);

      const pos = getCellCenter(row, col);
      sound.playMerge();
      this.spawnRing(pos.x, pos.y - 18, 0xffd54f, 18, 3.4, 0.36);
      this.spawnBurst(pos.x, pos.y - 24, 0xffe57f, 16, 210);
      this.spawnFloatingText(pos.x, pos.y - 78, `GHÉP CẤP ${target.level} ${target.starText.text}`, 0xffe066);
    } else if (target) {
      const oldR = source.row;
      const oldC = source.col;
      this.relocatePlant(source, row, col);
      this.relocatePlant(target, oldR, oldC);
      sound.playSwap();
    } else {
      this.relocatePlant(source, row, col);
      sound.playSwap();
    }

    this.moveCooldown = this.getMoveCooldownDuration();
    this.moveSourceId = null;
    this.moveSelected = false;
    this.updateHoverVisual();
    this.emitHud();
  }

  private relocatePlant(p: PlantEntity, newRow: number, newCol: number): void {
    p.row = newRow;
    p.col = newCol;
    const pos = getCellCenter(newRow, newCol);
    const sc = rowScale(newRow);
    p.container.position.set(pos.x, pos.y + 8);
    p.container.zIndex = pos.y + 4;
    p.hpBar.position.set(0, -106 * sc);
    p.starText.position.set(0, -92 * sc);
    p.recoil = 0.3;
    this.spawnRing(pos.x, pos.y - 10, 0x80f0ff, 14, 2.2, 0.26);
    this.spawnBurst(pos.x, pos.y - 14, 0xb8f6ff, 8, 120);
  }

  private redrawLiveSlash(): void {
    this.slashGfx.clear();
    if (this.slashPoints.length < 2) return;
    this.slashGfx.moveTo(this.slashPoints[0].x, this.slashPoints[0].y);
    for (let i = 1; i < this.slashPoints.length; i++) {
      this.slashGfx.lineTo(this.slashPoints[i].x, this.slashPoints[i].y);
    }
    this.slashGfx.stroke({ color: 0xff5ca8, width: 22, alpha: 0.65, cap: 'round', join: 'round' });
    this.slashGfx.moveTo(this.slashPoints[0].x, this.slashPoints[0].y);
    for (let i = 1; i < this.slashPoints.length; i++) {
      this.slashGfx.lineTo(this.slashPoints[i].x, this.slashPoints[i].y);
    }
    this.slashGfx.stroke({ color: 0xffffff, width: 7, alpha: 0.98, cap: 'round', join: 'round' });
  }

  private executeSakuraSlash(): void {
    if (this.slashPoints.length < 2) {
      const p = this.slashPoints[0] ?? { x: WORLD_W * 0.5, y: WORLD_H * 0.52 };
      this.slashPoints = [
        { x: Math.max(180, p.x - 360), y: p.y + 65 },
        { x: Math.min(WORLD_W - 100, p.x + 360), y: p.y - 65 },
      ];
    }

    this.redrawLiveSlash();
    this.ultAiming = false;
    this.ultDrawing = false;
    this.spirit = 0;
    this.slashFade = 0.62;
    this.screenFlashAlpha = 0.55;
    this.screenShake = 22;
    this.hitstopTimer = 0.06;
    sound.playKatanaSlash();

    const km = this.getBoonLevel('katana_mastery');
    const slashDmg = km === 3 ? 850 : km === 2 ? 620 : km === 1 ? 460 : 340;
    const slashRange = km === 3 ? 225 : km === 2 ? 185 : km === 1 ? 158 : 145;

    for (let i = 0; i < this.slashPoints.length; i += Math.max(1, Math.floor(this.slashPoints.length / 7))) {
      const pt = this.slashPoints[i];
      this.spawnBurst(pt.x, pt.y, 0xff85c0, 5, 220);
      this.spawnRing(pt.x, pt.y, 0xffe4f0, 14, 3.0, 0.34);
    }

    let hitCount = 0;
    for (const e of this.enemies) {
      const epos = gridToWorld(e.row + 0.48, e.colF);
      const ex = epos.x;
      const ey = epos.y - 34;
      let minDist = Infinity;
      for (let i = 1; i < this.slashPoints.length; i++) {
        const a = this.slashPoints[i - 1];
        const b = this.slashPoints[i];
        const d = this.distToSegment(ex, ey, a.x, a.y, b.x, b.y);
        if (d < minDist) minDist = d;
      }
      if (minDist <= slashRange) {
        hitCount++;
        this.damageEnemy(e, slashDmg, 'fire', 0.78);
        this.spawnHitStar(ex, ey, 0xff85c0, 38);
        this.spawnFloatingText(ex, ey - 45, `-${slashDmg} 🌸`, 0xff70b8);
      }
    }

    this.callbacks.onBanner(
      hitCount > 0 ? `🌸 NHẤT KIẾM ANH ĐÀO! (Trúng ${hitCount} Yokai)` : '🌸 NHẤT KIẾM ANH ĐÀO!',
      1600,
    );
    this.emitHud();
  }

  private distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  private clearEntities(): void {
    // Release pooled sprites cleanly before clearing non-pooled entities
    for (const pr of this.projectiles) {
      this.releaseFxSprite(pr.sprite);
      if (pr.shadow) this.releaseFxSprite(pr.shadow);
    }
    for (const rb of this.ricochetBolts) {
      this.releaseFxSprite(rb.sprite);
    }
    for (const pt of this.particles) {
      this.releaseFxSprite(pt.sprite);
    }
    for (const ft of this.floatingTexts) {
      this.releaseFxSprite(ft.sprite);
    }
    for (const layer of [this.shadowLayer, this.entityLayer, this.fxLayer, this.sunLayer]) {
      const children = layer.removeChildren();
      for (const c of children) {
        if (!this.fxPool.includes(c as Sprite)) {
          c.destroy({ children: true });
        }
      }
    }
    this.plants = [];
    this.enemies = [];
    this.projectiles = [];
    this.ricochetBolts = [];
    this.sunOrbs = [];
    this.lanterns = [];
    this.particles = [];
    this.floatingTexts = [];
    this.hoverGfx.clear();
    if (this.ghostSprite) this.ghostSprite.visible = false;
  }

  private spawnLanterns(): void {
    for (let r = 0; r < ROWS; r++) {
      const container = new Container();
      const sc = rowScale(r);

      const shadow = new Graphics();
      shadow.ellipse(0, 4, 28 * sc, 9 * sc);
      shadow.fill({ color: 0x1a1510, alpha: 0.32 });
      container.addChild(shadow);

      const sprite = new Sprite(this.textures.lantern);
      sprite.anchor.set(0.5, 0.9);
      const scale = (68 * sc) / Math.max(1, this.textures.lantern.height);
      sprite.scale.set(scale);
      container.addChild(sprite);

      const pos = gridToWorld(r + 0.56, -0.35);
      container.position.set(pos.x, pos.y + 8);
      container.zIndex = pos.y + 2;
      this.entityLayer.addChild(container);

      this.lanterns.push({
        row: r,
        colF: -0.35,
        active: true,
        triggered: false,
        container,
      });
    }
  }

  private updateHoverVisual(): void {
    this.hoverGfx.clear();
    if (!this.ghostSprite) return;
    this.ghostSprite.visible = false;

    if (this.mode !== 'playing') return;

    // Highlight currently picked-up unit in Move/Swap mode
    if (this.moveSelected && this.moveSourceId !== null) {
      const src = this.plants.find((p) => p.id === this.moveSourceId);
      if (src) {
        const spoly = getCellPolygon(src.row, src.col);
        this.hoverGfx.moveTo(spoly[0].x, spoly[0].y);
        for (let i = 1; i < spoly.length; i++) this.hoverGfx.lineTo(spoly[i].x, spoly[i].y);
        this.hoverGfx.closePath();
        this.hoverGfx.fill({ color: 0x45d2ff, alpha: 0.36 });
        this.hoverGfx.stroke({ color: 0xffffff, alpha: 0.95, width: 3 });
      }
    }

    if (!this.hoverCell) return;
    const { row, col } = this.hoverCell;
    const poly = getCellPolygon(row, col);
    const existing = this.plants.find((p) => p.row === row && p.col === col);

    this.hoverGfx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) this.hoverGfx.lineTo(poly[i].x, poly[i].y);
    this.hoverGfx.closePath();

    if (this.shovelSelected) {
      this.hoverGfx.fill({ color: existing ? 0xff4c4c : 0xffffff, alpha: existing ? 0.34 : 0.12 });
      this.hoverGfx.stroke({ color: existing ? 0xff2b2b : 0xffffff, alpha: 0.78, width: 2.5 });
      return;
    }

    if (this.moveSelected) {
      const src = this.moveSourceId !== null ? this.plants.find((p) => p.id === this.moveSourceId) : null;
      const isBoardMerge = !!src && !!existing && existing.id !== src.id && existing.type === src.type && existing.level < MAX_PLANT_LEVEL;
      const color = isBoardMerge ? 0xffd54f : 0x56d8ff;
      this.hoverGfx.fill({ color, alpha: this.moveSourceId !== null || existing ? 0.34 : 0.12 });
      this.hoverGfx.stroke({ color: 0xffffff, alpha: 0.85, width: 2.5 });
      return;
    }

    if (this.selectedPlant) {
      const def = PLANTS[this.selectedPlant];
      const canMerge =
        !!existing &&
        existing.type === def.id &&
        existing.level < MAX_PLANT_LEVEL &&
        !def.isExplosive &&
        this.sun >= def.cost &&
        this.cooldowns[def.id] <= 0;
      const canPlace = !existing && this.sun >= def.cost && this.cooldowns[def.id] <= 0;

      if (canMerge) {
        // Golden upgrade highlight!
        this.hoverGfx.fill({ color: 0xffd54f, alpha: 0.42 });
        this.hoverGfx.stroke({ color: 0xfff59d, alpha: 0.95, width: 3.5 });
        return;
      }

      this.hoverGfx.fill({ color: canPlace ? 0xffe97d : 0xff5a5a, alpha: canPlace ? 0.3 : 0.25 });
      this.hoverGfx.stroke({ color: canPlace ? 0xffffff : 0xff2e2e, alpha: 0.85, width: 2.5 });

      if (!existing) {
        const center = getCellCenter(row, col);
        this.ghostSprite.texture = this.textures[def.id];
        this.ghostSprite.position.set(center.x, center.y + 8);
        this.ghostSprite.scale.set(rowScale(row) * this.getPlantScale(def.id));
        this.ghostSprite.alpha = canPlace ? 0.56 : 0.28;
        this.ghostSprite.visible = true;
      }
    }
  }

  private getPlantScale(id: PlantId): number {
    const tex = this.textures[id];
    const targetH =
      id === 'pea'
        ? 112
        : id === 'chili'
          ? 104
          : id === 'bamboo'
            ? 102
            : id === 'wasabi'
              ? 100
              : id === 'mortar'
                ? 98
                : id === 'wall' || id === 'ice'
                  ? 96
                  : 92;
    return targetH / Math.max(1, tex.height);
  }

  private getEnemyScale(id: EnemyId): number {
    const tex = this.textures[id];
    const targetH = id === 'boss' ? 132 : id === 'tanuki' ? 106 : id === 'beetle' ? 102 : 90;
    return (targetH / Math.max(1, tex.height)) * ENEMIES[id].scale;
  }

  private tryPlaceOrMergePlant(id: PlantId, row: number, col: number): void {
    const def = PLANTS[id];
    if (this.sun < def.cost || this.cooldowns[id] > 0) return;

    const existing = this.plants.find((p) => p.row === row && p.col === col);
    if (existing) {
      if (existing.type === id && existing.level < MAX_PLANT_LEVEL && !def.isExplosive) {
        this.sun -= def.cost;
        this.cooldowns[id] = this.getPlantCooldownDuration(id);
        existing.level++;
        existing.maxHp = Math.round(def.hp * (1 + (existing.level - 1) * 0.5) * this.getAegisHpMult());
        existing.hp = existing.maxHp;
        existing.lastDrawnHp = -1;
        existing.recoil = 0.42;
        existing.starText.text = existing.level === 2 ? '★' : '★★';

        const pos = getCellCenter(row, col);
        sound.playMerge();
        this.spawnRing(pos.x, pos.y - 18, 0xffd54f, 18, 3.2, 0.36);
        this.spawnBurst(pos.x, pos.y - 24, 0xffe57f, 16, 195);
        this.spawnFloatingText(pos.x, pos.y - 76, `CẤP ${existing.level} ${existing.starText.text}`, 0xffe066);
        this.updateHoverVisual();
        this.emitHud();
      }
      return;
    }

    this.sun -= def.cost;
    this.cooldowns[id] = this.getPlantCooldownDuration(id);

    const pos = getCellCenter(row, col);
    const sc = rowScale(row);
    const container = new Container();
    container.position.set(pos.x, pos.y + 8);
    container.zIndex = pos.y + 4;

    const shadow = new Graphics();
    shadow.ellipse(0, 0, 30 * sc, 11 * sc);
    shadow.fill({ color: 0x1a2812, alpha: 0.34 });
    container.addChild(shadow);

    // Pre-baked GPU Sprite aura (ZERO Graphics.clear() per frame!)
    const aura = new Sprite(this.vfxTex.aura);
    aura.anchor.set(0.5);
    aura.blendMode = 'add';
    aura.visible = false;
    container.addChild(aura);

    const sprite = new Sprite(this.textures[id]);
    sprite.anchor.set(0.5, 0.92);
    const baseScale = sc * this.getPlantScale(id);
    sprite.scale.set(baseScale * 1.24, baseScale * 0.72);
    container.addChild(sprite);

    const hpBar = new Graphics();
    hpBar.position.set(0, -106 * sc);
    container.addChild(hpBar);

    const starText = new Text({
      text: '',
      style: {
        fontFamily: 'Baloo 2, sans-serif',
        fontSize: 18,
        fontWeight: '800',
        fill: 0xffe066,
        stroke: { color: 0x5c2e00, width: 3.5 },
      },
    });
    starText.anchor.set(0.5);
    starText.position.set(0, -92 * sc);
    container.addChild(starText);

    const maxHp = Math.round(def.hp * this.getAegisHpMult());
    this.entityLayer.addChild(container);
    this.plants.push({
      id: this.nextId++,
      type: id,
      level: 1,
      row,
      col,
      hp: maxHp,
      maxHp,
      lastDrawnHp: maxHp,
      timer: id === 'sun' ? 2.2 : id === 'lotus' ? 1.5 : 0.45,
      burstRemaining: 0,
      burstTimer: 0,
      shotCount: 0,
      recoil: 0.32,
      lungeX: 0,
      bobPhase: Math.random() * Math.PI * 2,
      fuseTimer: def.isExplosive ? 0.5 : 0,
      hitFlash: 0,
      hasteTimer: 0,
      stunTimer: 0,
      container,
      aura,
      sprite,
      shadow,
      hpBar,
      starText,
    });

    sound.playPlant();
    this.spawnRing(pos.x, pos.y - 2, 0xc8ff9e, 14, 1.8, 0.25);
    this.spawnBurst(pos.x, pos.y - 10, 0x9bf075, 10, 135);
    this.updateHoverVisual();
    this.emitHud();
  }

  private removePlantAt(row: number, col: number): void {
    const idx = this.plants.findIndex((p) => p.row === row && p.col === col);
    if (idx === -1) return;
    const p = this.plants[idx];
    this.entityLayer.removeChild(p.container);
    p.container.destroy({ children: true });
    this.plants.splice(idx, 1);
    this.shovelSelected = false;
    sound.playShovel();
    const pos = getCellCenter(row, col);
    this.spawnBurst(pos.x, pos.y - 18, 0xd8c3a5, 10, 110);
    this.updateHoverVisual();
    this.emitHud();
  }

  private spawnEnemy(type: EnemyId, row?: number, hpMult = 1): void {
    const def = ENEMIES[type];
    const r = row ?? Math.floor(Math.random() * ROWS);
    const colF = COLS + 0.55;
    const pos = gridToWorld(r + 0.56, colF);
    const sc = rowScale(r);

    const container = new Container();
    container.position.set(pos.x, pos.y + 8);
    container.zIndex = pos.y + 8;

    const shadow = new Graphics();
    const sw = def.isFlying ? 22 : type === 'boss' ? 44 : 30;
    shadow.ellipse(0, 0, sw * sc, (def.isFlying ? 8 : 12) * sc);
    shadow.fill({ color: 0x1a1520, alpha: def.isFlying ? 0.22 : 0.36 });
    container.addChild(shadow);

    const sprite = new Sprite(this.textures[type]);
    sprite.anchor.set(0.5, 0.92);
    sprite.scale.set(sc * this.getEnemyScale(type));
    container.addChild(sprite);

    const hpBar = new Graphics();
    hpBar.position.set(0, (type === 'boss' ? -152 : -114) * sc);
    container.addChild(hpBar);

    const maxHp = Math.round(def.hp * hpMult);
    this.entityLayer.addChild(container);
    this.enemies.push({
      id: this.nextId++,
      type,
      row: r,
      colF,
      hp: maxHp,
      maxHp,
      lastDrawnHp: -1,
      speed: def.speed,
      damage: def.damage,
      knockbackVel: 0,
      hitTilt: 0,
      hitSquash: 0,
      slowTimer: 0,
      slowFactor: 1,
      freezeTimer: 0,
      blossomTimer: 0,
      hitFlash: 0,
      attacking: false,
      walkPhase: Math.random() * Math.PI * 2,
      slamTimer: def.isBoss ? 7.5 : 0,
      container,
      sprite,
      shadow,
      hpBar,
    });
  }

  private spawnSunOrb(x: number, y: number, targetY: number, value: number, popped = false): void {
    const container = new Container();

    // 5 GPU-batched pre-baked Sprite layers (ZERO Graphics rebuild overhead!)
    const halo = new Sprite(this.vfxTex.sun_halo);
    halo.anchor.set(0.5);
    halo.blendMode = 'add';

    const outerRays = new Sprite(this.vfxTex.sun_rays);
    outerRays.anchor.set(0.5);
    outerRays.blendMode = 'add';

    const core = new Sprite(this.vfxTex.sun_core);
    core.anchor.set(0.5);

    const innerFlare = new Sprite(this.vfxTex.sun_flare);
    innerFlare.anchor.set(0.5);
    innerFlare.blendMode = 'add';

    const orbiters = new Sprite(this.vfxTex.sun_orbit);
    orbiters.anchor.set(0.5);
    orbiters.blendMode = 'add';

    container.addChild(halo, outerRays, core, innerFlare, orbiters);
    container.position.set(x, y);
    container.scale.set(0.25);
    this.sunLayer.addChild(container);

    this.sunOrbs.push({
      x,
      y,
      targetY,
      vx: popped ? (Math.random() - 0.5) * 90 : 0,
      vy: popped ? -175 : 46,
      value,
      age: 0,
      lifetime: 10.5,
      collecting: false,
      collectProgress: 0,
      startX: x,
      startY: y,
      ctrlX: x,
      ctrlY: y,
      sparkTimer: 0,
      container,
      halo,
      outerRays,
      innerFlare,
      orbiters,
    });
  }

  private collectSun(orb: SunOrbEntity): void {
    orb.collecting = true;
    orb.collectProgress = 0;
    orb.startX = orb.x;
    orb.startY = orb.y;
    orb.ctrlX = orb.x * 0.55 + 42;
    orb.ctrlY = Math.min(orb.y, 120) - 90;
    const gsLv = this.getBoonLevel('golden_sun');
    const bonus = gsLv === 3 ? 50 : gsLv === 2 ? 30 : gsLv === 1 ? 15 : 0;
    const total = orb.value + bonus;
    this.sun += total;
    this.sunCollected += total;
    this.gainSpirit(3);
    sound.playSun();
    this.spawnHitStar(orb.x, orb.y, 0xfff08a, 18);
    this.spawnRing(orb.x, orb.y, 0xffe46b, 14, 2.5, 0.28);
    this.spawnImpactSparks(orb.x, orb.y, 0xffe87d, 5, 170);
    this.spawnFloatingText(orb.x, orb.y - 16, `+${total} ☀`, 0xffe566);
    this.emitHud();
  }

  private triggerBambooThrust(plant: PlantEntity): void {
    const def = PLANTS.bamboo;
    const dmg = Math.round((def.damage ?? 46) * (1 + (plant.level - 1) * 0.55));
    const range = (def.meleeRange ?? 1.85) + (plant.level - 1) * 0.2;
    const sc = rowScale(plant.row);
    const pos = getCellCenter(plant.row, plant.col);

    const slash = this.acquireFxSprite('spear_wave', 0xffffff, true);
    slash.position.set(pos.x + 68 * sc, pos.y - 34 * sc);
    slash.scale.set(sc);
    this.particles.push({
      x: pos.x + 68 * sc,
      y: pos.y - 34 * sc,
      vx: 360,
      vy: 0,
      gravity: 0,
      drag: 6,
      life: 0.16,
      maxLife: 0.16,
      baseScale: sc * 1.1,
      expandScale: 0,
      isRing: false,
      sprite: slash,
    });

    plant.lungeX = 28 * sc;
    plant.recoil = 0.32;
    sound.playSpear();

    let hitAny = false;
    for (const e of this.enemies) {
      if (e.row === plant.row && e.colF >= plant.col - 0.1 && e.colF <= plant.col + range + 0.45) {
        hitAny = true;
        this.damageEnemy(e, dmg, 'pierce', def.knockback ?? 0.24);
        const ep = gridToWorld(e.row + 0.4, e.colF);
        this.spawnHitStar(ep.x - 6, ep.y - 34, 0xb9ff7a, 24);
        this.spawnImpactSparks(ep.x, ep.y - 34, 0xb9ff7a, 7, 280, 0);
      }
    }
    if (hitAny) {
      this.screenShake = Math.max(this.screenShake, 3.6);
    }
  }

  private triggerLotusPulse(plant: PlantEntity): void {
    const def = PLANTS.lotus;
    const heal = Math.round((def.healAmount ?? 36) * (1 + (plant.level - 1) * 0.45));
    const pos = getCellCenter(plant.row, plant.col);

    sound.playHeal();
    plant.recoil = 0.25;
    this.spawnRing(pos.x, pos.y - 16, 0xffe57f, 22, 4.8, 0.52);
    this.spawnBurst(pos.x, pos.y - 26, 0xffd54f, 8, 105);

    for (const ally of this.plants) {
      if (Math.abs(ally.row - plant.row) <= 1 && Math.abs(ally.col - plant.col) <= 1) {
        ally.hasteTimer = Math.max(ally.hasteTimer, 3.8);
        if (ally.hp < ally.maxHp) {
          ally.hp = Math.min(ally.maxHp, ally.hp + heal);
          const ap = getCellCenter(ally.row, ally.col);
          this.spawnFloatingText(ap.x, ap.y - 68, `+${heal}`, 0x8ef58c);
        }
      }
    }
  }

  private triggerBossSlam(boss: EnemyEntity): void {
    const pos = gridToWorld(boss.row + 0.56, boss.colF);
    sound.playBossSlam();
    this.screenShake = 15;
    this.spawnRing(pos.x, pos.y - 10, 0xff5252, 26, 5.2, 0.45);
    this.spawnBurst(pos.x, pos.y - 12, 0xff8a65, 18, 240);
    this.callbacks.onBanner('👹 Boss Bí Ngô dậm đất!', 1400);

    for (const p of this.plants) {
      if (Math.abs(p.row - boss.row) <= 1 && Math.abs(p.col - boss.colF) <= 2.3) {
        p.stunTimer = Math.max(p.stunTimer, 1.8);
      }
    }

    const lanes = [boss.row - 1, boss.row + 1].filter((r) => r >= 0 && r < ROWS);
    for (const r of lanes) {
      this.spawnEnemy('slime', r, 0.85);
    }
  }

  private spawnProjectile(plant: PlantEntity, isSecondBurst = false, yOffsetBias = 0, isTwinExtra = false): void {
    const def = PLANTS[plant.type];
    const kind: ProjectileEntity['kind'] =
      plant.type === 'ice' ? 'ice' : plant.type === 'wasabi' ? 'wasabi' : plant.type === 'mortar' ? 'mortar' : 'pea';
    const isIce = kind === 'ice';
    const dmgScale = 1 + (plant.level - 1) * 0.55;
    let damage = Math.round((def.damage ?? 28) * dmgScale * (isTwinExtra ? 0.85 : 1));

    const colF = plant.col + 0.82;
    const sc = rowScale(plant.row);
    const pos = gridToWorld(plant.row + 0.42, colF);
    const lvScale = 1 + (plant.level - 1) * 0.16;

    if (kind === 'mortar') {
      const sprite = this.acquireFxSprite('proj_mortar', 0xffffff, false);
      sprite.scale.set(lvScale * sc);
      sprite.position.set(pos.x, pos.y - 54 * sc);

      const shadow = this.acquireFxSprite('shadow_orb', 0xffffff, false, this.shadowLayer);
      shadow.scale.set(sc);
      shadow.position.set(pos.x, pos.y + 8);

      // Direct loop (zero .filter().sort() allocation!)
      let target: EnemyEntity | null = null;
      for (const e of this.enemies) {
        if (e.row === plant.row && e.colF > plant.col + 0.4) {
          if (!target || e.colF < target.colF) target = e;
        }
      }
      const distCols = target ? Math.max(1.2, Math.min(8.2, target.colF - colF)) : 4.2;
      const flightTime = 0.72 + distCols * 0.055;
      const speed = distCols / flightTime;
      const gravity = 820;
      const vy = -0.5 * gravity * flightTime - 45;

      this.projectiles.push({
        kind,
        row: plant.row,
        colF,
        damage,
        speed,
        knockback: (def.knockback ?? 0.28) * (1 + (plant.level - 1) * 0.18),
        isIce: false,
        isFire: false,
        pierceLeft: 0,
        hitEnemyIds: [],
        yOffsetBias: 0,
        slowFactor: 1,
        slowDuration: 0,
        splashRadius: (def.splashRadius ?? 1.3) + (plant.level - 1) * 0.22,
        height: 44 * sc,
        vy,
        gravity,
        trailTimer: 0,
        sprite,
        shadow,
      });

      plant.recoil = 0.34;
      plant.lungeX = -10 * sc;
      this.screenShake = Math.max(this.screenShake, 2.4);
      this.spawnRing(pos.x, pos.y - 54 * sc, 0xffd0e0, 8, 2.4, 0.22);
      this.spawnBurst(pos.x, pos.y - 54 * sc, 0xffa6c4, 6, 130);
      sound.playShoot('mortar');
      return;
    }

    // Flame Enchant Card: every 4th/3rd/2nd shot becomes a blazing Fire Arrow/Bolt!
    plant.shotCount++;
    const flameLv = this.getBoonLevel('flame_enchant');
    const flameEvery = flameLv === 3 ? 2 : flameLv === 2 ? 3 : flameLv === 1 ? 4 : 0;
    const isFire = !isIce && flameEvery > 0 && plant.shotCount % flameEvery === 0;
    if (isFire) {
      const fMult = flameLv === 3 ? 1.95 : flameLv === 2 ? 1.65 : 1.4;
      damage = Math.round(damage * fMult);
    }

    // Pierce Wind Card: Matcha & Wasabi projectiles pierce extra enemies in the same lane!
    const pierceLv = this.getBoonLevel('pierce_wind');
    const pierceLeft = !isIce && pierceLv > 0 ? pierceLv : 0;

    const texKey = isFire ? 'proj_fire' : isIce ? 'proj_ice' : kind === 'wasabi' ? 'proj_wasabi' : 'proj_pea';
    const sprite = this.acquireFxSprite(texKey, 0xffffff, false);
    sprite.scale.set(lvScale * (isTwinExtra ? 0.88 : 1));
    const yOffset = (isSecondBurst ? 45 : 38) * sc + yOffsetBias;
    sprite.position.set(pos.x, pos.y - yOffset);

    this.projectiles.push({
      kind,
      row: plant.row,
      colF,
      damage,
      speed: def.projectileSpeed ?? 6.2,
      knockback: (def.knockback ?? 0.14) * (1 + (plant.level - 1) * 0.2) * (pierceLv === 3 ? 1.35 : 1),
      isIce,
      isFire,
      pierceLeft,
      hitEnemyIds: [],
      yOffsetBias,
      slowFactor: def.slowFactor ?? 1,
      slowDuration: def.slowDuration ?? 0,
      splashRadius: 0,
      height: 0,
      vy: 0,
      gravity: 0,
      trailTimer: 0,
      sprite,
    });

    if (!isTwinExtra) {
      const glowColor = isFire ? 0xff9238 : plant.level >= 2 ? 0xffe57f : isIce ? 0x9cf2ff : kind === 'wasabi' ? 0xd9ff70 : 0x9cff6b;
      plant.recoil = kind === 'wasabi' ? 0.3 : 0.25;
      plant.lungeX = -(kind === 'wasabi' ? 9 : 6) * sc;
      this.screenShake = Math.max(this.screenShake, kind === 'wasabi' ? 1.8 : 1.0);

      const muzzle = this.acquireFxSprite('muzzle', glowColor, true);
      muzzle.position.set(pos.x + 8, pos.y - yOffset);
      this.particles.push({
        x: pos.x + 8,
        y: pos.y - yOffset,
        vx: 75,
        vy: 0,
        gravity: 0,
        drag: 10,
        life: 0.1,
        maxLife: 0.1,
        baseScale: 1,
        expandScale: 0,
        isRing: false,
        sprite: muzzle,
      });
      this.spawnImpactSparks(pos.x + 8, pos.y - yOffset, glowColor, 3, 180, 0);
      sound.playShoot(kind);

      // Twin Volleys Card: chance to fire a parallel twin arrow/crystal/bolt!
      const twinLv = this.getBoonLevel('twin_volleys');
      const twinChance = twinLv === 3 ? 0.9 : twinLv === 2 ? 0.55 : twinLv === 1 ? 0.3 : 0;
      if (twinChance > 0 && Math.random() < twinChance) {
        this.spawnProjectile(plant, isSecondBurst, -13 * sc, true);
      }
    }
  }

  private triggerChiliExplosion(plant: PlantEntity): void {
    const def = PLANTS.chili;
    const center = getCellCenter(plant.row, plant.col);
    sound.playExplosion();
    this.screenShake = 22;
    this.hitstopTimer = 0.05;
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.36);

    this.spawnHitStar(center.x, center.y - 30, 0xfff08a, 54);
    this.spawnRing(center.x, center.y - 26, 0xfff5c0, 22, 6.8, 0.36);
    this.spawnRing(center.x, center.y - 26, 0xffd166, 28, 6.2, 0.44);
    this.spawnRing(center.x, center.y - 26, 0xff542e, 18, 5.2, 0.34);
    this.spawnImpactSparks(center.x, center.y - 30, 0xffd166, 16, 440);
    this.spawnBurst(center.x, center.y - 30, 0xff542e, 24, 340);
    this.spawnBurst(center.x, center.y - 30, 0xffd166, 16, 260);

    for (const enemy of this.enemies) {
      if (Math.abs(enemy.row - plant.row) <= 1 && Math.abs(enemy.colF - (plant.col + 0.5)) <= 1.95) {
        this.damageEnemy(enemy, def.damage ?? 500, 'fire', 0.65);
        const epos = gridToWorld(enemy.row + 0.4, enemy.colF);
        this.spawnFloatingText(epos.x, epos.y - 68, `-${def.damage}`, 0xff7043);
      }
    }

    const idx = this.plants.indexOf(plant);
    if (idx !== -1) {
      this.entityLayer.removeChild(plant.container);
      plant.container.destroy({ children: true });
      this.plants.splice(idx, 1);
    }
  }

  private damageEnemy(enemy: EnemyEntity, baseDmg: number, element: ElementKind, knockbackImpulse: number): void {
    const def = ENEMIES[enemy.type];
    let dmg = baseDmg;

    const ep = gridToWorld(enemy.row + 0.48, enemy.colF);

    // Crit Boon check (Lv.1: 25%/1.75x, Lv.2: 42%/2.0x, Lv.3: 62%/2.35x + 4% Spirit)
    const critLv = this.getBoonLevel('crit');
    const critChance = critLv === 3 ? 0.62 : critLv === 2 ? 0.42 : critLv === 1 ? 0.25 : 0;
    const isCrit = critChance > 0 && Math.random() < critChance;
    if (isCrit) {
      const critMult = critLv === 3 ? 2.35 : critLv === 2 ? 2.0 : 1.75;
      dmg = Math.round(dmg * critMult);
      if (critLv === 3) this.gainSpirit(4);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.02);
      this.screenShake = Math.max(this.screenShake, critLv >= 2 ? 5.2 : 3.8);
      this.spawnHitStar(ep.x, ep.y - 34, 0xffe84d, 30);
      this.spawnImpactSparks(ep.x, ep.y - 34, 0xffe84d, 6, 300);
      this.spawnFloatingText(ep.x, ep.y - 76, `⚡-${dmg}!`, 0xffe84d);
    }

    // ===== ELEMENTAL REACTIONS (Anime Combo System!) =====
    let triggeredReaction = false;
    if (element === 'fire' && enemy.slowTimer > 0) {
      triggeredReaction = true;
      const bonus = Math.round(dmg * 1.2);
      dmg += bonus;
      enemy.slowTimer = 0;
      enemy.slowFactor = 1;
      sound.playReaction('melt');
      this.gainSpirit(14);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);
      this.screenShake = Math.max(this.screenShake, 10);
      this.spawnHitStar(ep.x, ep.y - 32, 0xffae42, 40);
      this.spawnRing(ep.x, ep.y - 30, 0xfff3d0, 14, 4.4, 0.28);
      this.spawnRing(ep.x, ep.y - 30, 0xff7b29, 20, 4.2, 0.36);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0xffae42, 10, 340);
      this.spawnBurst(ep.x, ep.y - 32, 0xfff3e0, 8, 210);
      this.spawnFloatingText(ep.x, ep.y - 96, `🔥 TAN CHẢY! -${dmg}`, 0xff914d);
    } else if (element === 'pierce' && enemy.slowTimer > 0) {
      triggeredReaction = true;
      enemy.slowTimer = 0;
      enemy.freezeTimer = Math.max(enemy.freezeTimer, 1.65);
      dmg = Math.round(dmg * 1.45);
      sound.playReaction('shatter');
      this.gainSpirit(14);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);
      this.screenShake = Math.max(this.screenShake, 9);
      this.spawnHitStar(ep.x, ep.y - 32, 0x9ef6ff, 38);
      this.spawnRing(ep.x, ep.y - 30, 0xffffff, 14, 4.0, 0.26);
      this.spawnRing(ep.x, ep.y - 30, 0x70ecff, 18, 4.0, 0.35);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0x8ef4ff, 12, 360);
      this.spawnFloatingText(ep.x, ep.y - 96, '❄️ VỠ BĂNG!', 0x7beeff);
      for (const other of this.enemies) {
        if (other !== enemy && Math.abs(other.row - enemy.row) <= 1 && Math.abs(other.colF - enemy.colF) <= 1.4) {
          other.hp -= 45;
          other.hitFlash = 0.12;
          other.hitSquash = Math.max(other.hitSquash, 0.65);
          other.slowTimer = Math.max(other.slowTimer, 2.2);
          other.slowFactor = 0.5;
        }
      }
    } else if ((element === 'pea' || element === 'wasabi') && enemy.blossomTimer > 0) {
      triggeredReaction = true;
      enemy.blossomTimer = 0;
      sound.playReaction('vortex');
      this.gainSpirit(14);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.026);
      this.screenShake = Math.max(this.screenShake, 8.5);
      this.spawnHitStar(ep.x, ep.y - 32, 0xff94ca, 38);
      this.spawnRing(ep.x, ep.y - 30, 0xffe4f2, 16, 4.5, 0.28);
      this.spawnRing(ep.x, ep.y - 30, 0xff70b8, 22, 4.4, 0.38);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0xff9ed2, 12, 320);
      this.spawnFloatingText(ep.x, ep.y - 96, '🌸 BÃO PHẤN HOA!', 0xff85c0);
      for (const other of this.enemies) {
        if (Math.abs(other.row - enemy.row) <= 1 && Math.abs(other.colF - enemy.colF) <= 1.65) {
          other.hp -= 55;
          other.hitFlash = 0.12;
          other.hitSquash = Math.max(other.hitSquash, 0.7);
          other.knockbackVel = Math.max(other.knockbackVel, 2.6 * (1 - ENEMIES[other.type].knockbackResist));
        }
      }
    }

    enemy.hp -= dmg;
    enemy.hitFlash = isCrit || triggeredReaction ? 0.15 : 0.11;
    const impactWeight = triggeredReaction || element === 'fire' ? 1.0 : isCrit || element === 'blossom' || element === 'pierce' ? 0.8 : 0.52;
    enemy.hitSquash = Math.max(enemy.hitSquash, impactWeight * (1 - def.knockbackResist * 0.35));
    const effectiveImpulse = knockbackImpulse * (1 - def.knockbackResist);
    enemy.knockbackVel = Math.max(enemy.knockbackVel, effectiveImpulse * 5.6);
    enemy.hitTilt = 0.22 * (1 - def.knockbackResist * 0.45);

    if (element === 'ice') {
      enemy.slowTimer = Math.max(enemy.slowTimer, PLANTS.ice.slowDuration ?? 3.6);
      enemy.slowFactor = PLANTS.ice.slowFactor ?? 0.45;
    } else if (element === 'blossom') {
      enemy.blossomTimer = Math.max(enemy.blossomTimer, 5.0);
    }
  }

  private spawnHitStar(x: number, y: number, color: number, size: number): void {
    const maxP = this.isMobile ? 64 : 130;
    if (this.particles.length >= maxP) return;
    const sp = this.acquireFxSprite('star', color, true);
    sp.position.set(x, y);
    sp.rotation = (Math.random() - 0.5) * 0.8;
    const baseScale = size / 28;
    sp.scale.set(baseScale);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: 0.13,
      maxLife: 0.13,
      baseScale,
      expandScale: 0.55,
      isRing: true,
      sprite: sp,
    });
  }

  private spawnImpactSparks(
    x: number,
    y: number,
    color: number,
    count: number,
    speed: number,
    coneAngle?: number,
  ): void {
    const maxParticles = this.isMobile ? 64 : 130;
    const budget = maxParticles - this.particles.length;
    if (budget <= 0) return;
    const actualCount = Math.min(budget, this.isMobile ? Math.max(2, Math.ceil(count * 0.6)) : count);
    for (let i = 0; i < actualCount; i++) {
      const a = coneAngle !== undefined ? coneAngle + (Math.random() - 0.5) * 1.4 : Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.75) * speed;
      const sc = 0.65 + Math.random() * 0.65;
      const sp = this.acquireFxSprite('spark', color, true);
      sp.position.set(x, y);
      sp.rotation = a;
      sp.scale.set(sc);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        gravity: 240,
        drag: 5.5,
        life: 0.18 + Math.random() * 0.14,
        maxLife: 0.32,
        baseScale: sc,
        expandScale: 0,
        isRing: false,
        alignVelocity: true,
        sprite: sp,
      });
    }
  }

  private spawnRing(x: number, y: number, color: number, radius: number, expandScale: number, duration: number): void {
    const maxP = this.isMobile ? 64 : 130;
    if (this.particles.length >= maxP) return;
    const sp = this.acquireFxSprite('ring', color, true);
    sp.position.set(x, y);
    const baseScale = radius / 24;
    sp.scale.set(baseScale);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: duration,
      maxLife: duration,
      baseScale,
      expandScale,
      isRing: true,
      sprite: sp,
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number, speed: number): void {
    const maxParticles = this.isMobile ? 60 : 120;
    const budget = maxParticles - this.particles.length;
    if (budget <= 0) return;
    const actualCount = Math.min(budget, this.isMobile ? Math.max(1, Math.ceil(count * 0.55)) : count);
    for (let i = 0; i < actualCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.85) * speed;
      const sc = 0.45 + Math.random() * 0.65;
      const sp = this.acquireFxSprite('dot', color, false);
      sp.position.set(x, y);
      sp.scale.set(sc);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 70,
        gravity: 380,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
        baseScale: sc,
        expandScale: 0,
        isRing: false,
        sprite: sp,
      });
    }
  }

  /** Cached GPU texture floating text: ZERO per-hit Canvas2D uploads for rock-solid 60 FPS! */
  private spawnFloatingText(x: number, y: number, label: string, color: number): void {
    const maxTexts = this.isMobile ? 10 : 18;
    if (this.floatingTexts.length >= maxTexts) {
      const oldest = this.floatingTexts.shift();
      if (oldest) this.releaseFxSprite(oldest.sprite);
    }

    const key = `${label}|${color}`;
    let tex = this.textTexCache.get(key);
    if (!tex) {
      if (this.textTexCache.size >= 96) {
        const firstKey = this.textTexCache.keys().next().value;
        if (firstKey !== undefined) {
          const oldTex = this.textTexCache.get(firstKey);
          this.textTexCache.delete(firstKey);
          oldTex?.destroy(true);
        }
      }
      const tmp = new Text({
        text: label,
        style: {
          fontFamily: 'Baloo 2, sans-serif',
          fontSize: 22,
          fontWeight: '800',
          fill: color,
          stroke: { color: 0x2b190d, width: 4 },
        },
      });
      tex = this.app.renderer.generateTexture({ target: tmp, resolution: 1.5 });
      tmp.destroy();
      this.textTexCache.set(key, tex);
    }

    const sp = this.acquireFxSprite('dot', 0xffffff, false);
    sp.texture = tex;
    sp.position.set(x, y);
    sp.scale.set(1.38);
    this.floatingTexts.push({ x, y, vy: -58, life: 0.74, maxLife: 0.74, sprite: sp });
  }

  /** True curved flying anime Ricochet arrow/shard/bolt (replaces ugly straight beam!) */
  private spawnRicochetBolt(
    fromX: number,
    fromY: number,
    target: EnemyEntity,
    kind: 'pea' | 'ice' | 'wasabi',
    isFire: boolean,
    damage: number,
    knockback: number,
    bouncesLeft: number,
    hitEnemyIds: number[],
  ): void {
    const tPos = gridToWorld(target.row + 0.44, target.colF);
    const tx = tPos.x;
    const ty = tPos.y - 36;
    const dist = Math.hypot(tx - fromX, ty - fromY);
    const midX = (fromX + tx) * 0.5;
    const midY = (fromY + ty) * 0.5;
    // Curve gracefully upward/outward perpendicular to the line between enemies
    const arcLift = Math.min(72, Math.max(28, dist * 0.28));
    const ctrlX = midX + (fromY > ty ? 18 : -18);
    const ctrlY = midY - arcLift;

    const texKey = isFire ? 'proj_fire' : kind === 'ice' ? 'proj_ice' : kind === 'wasabi' ? 'proj_wasabi' : 'proj_pea';
    const sp = this.acquireFxSprite(texKey, 0xffffff, false);
    sp.position.set(fromX, fromY);
    sp.scale.set(0.95);
    sp.rotation = Math.atan2(ctrlY - fromY, ctrlX - fromX);

    this.ricochetBolts.push({
      kind,
      isFire,
      damage,
      knockback,
      bouncesLeft,
      hitEnemyIds,
      target,
      startX: fromX,
      startY: fromY,
      ctrlX,
      ctrlY,
      lastX: fromX,
      lastY: fromY,
      progress: 0,
      duration: Math.max(0.14, Math.min(0.28, dist / 950)),
      trailTimer: 0,
      sprite: sp,
    });
  }

  private findRicochetTarget(fromEnemy: EnemyEntity, excludeIds: number[]): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestDist = Infinity;
    for (const o of this.enemies) {
      if (o === fromEnemy || o.hp <= 0 || excludeIds.includes(o.id)) continue;
      const dr = Math.abs(o.row - fromEnemy.row);
      const dc = Math.abs(o.colF - fromEnemy.colF);
      if (dr <= 2 && dc <= 3.0) {
        const score = dr * 1.2 + dc;
        if (score < bestDist) {
          bestDist = score;
          best = o;
        }
      }
    }
    return best;
  }

  private updateRicochetBolts(dt: number): void {
    for (let i = this.ricochetBolts.length - 1; i >= 0; i--) {
      const rb = this.ricochetBolts[i];
      // Retarget cleanly if current target died mid-flight
      if (rb.target.hp <= 0 || !this.enemies.includes(rb.target)) {
        const next = this.findRicochetTarget(rb.target, rb.hitEnemyIds);
        if (next) {
          rb.target = next;
        } else {
          this.releaseFxSprite(rb.sprite);
          this.ricochetBolts.splice(i, 1);
          continue;
        }
      }

      rb.progress += dt / rb.duration;
      const t = Math.min(1, rb.progress);
      const inv = 1 - t;
      const tPos = gridToWorld(rb.target.row + 0.44, rb.target.colF);
      const endX = tPos.x;
      const endY = tPos.y - 36;

      const x = inv * inv * rb.startX + 2 * inv * t * rb.ctrlX + t * t * endX;
      const y = inv * inv * rb.startY + 2 * inv * t * rb.ctrlY + t * t * endY;
      const dx = x - rb.lastX;
      const dy = y - rb.lastY;
      rb.sprite.position.set(x, y);
      if (rb.kind === 'ice') {
        rb.sprite.rotation += dt * 13;
      } else if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        rb.sprite.rotation = Math.atan2(dy, dx);
      }

      // Sleek curved glowing trail sparkles along the arc
      rb.trailTimer -= dt;
      if (rb.trailTimer <= 0 && this.particles.length < (this.isMobile ? 58 : 120)) {
        rb.trailTimer = this.isMobile ? 0.045 : 0.025;
        const col = rb.isFire ? 0xff9a3d : rb.kind === 'ice' ? 0x8ef4ff : 0xc8ff6b;
        const tr = this.acquireFxSprite(rb.kind === 'ice' ? 'diamond' : 'streak', col, true);
        tr.position.set(x, y);
        tr.rotation = Math.atan2(dy, dx);
        tr.scale.set(0.85);
        this.particles.push({
          x,
          y,
          vx: -dx * 2,
          vy: -dy * 2,
          gravity: 0,
          life: 0.14,
          maxLife: 0.14,
          baseScale: 0.85,
          expandScale: 0,
          isRing: false,
          sprite: tr,
        });
      }

      rb.lastX = x;
      rb.lastY = y;

      if (t >= 1) {
        const elem: ElementKind = rb.isFire ? 'fire' : rb.kind === 'ice' ? 'ice' : rb.kind === 'wasabi' ? 'wasabi' : 'pea';
        const hitCol = rb.isFire ? 0xff8c2b : rb.kind === 'ice' ? 0x7ae8ff : 0xb4ff5c;
        this.damageEnemy(rb.target, rb.damage, elem, rb.knockback);
        this.spawnHitStar(x, y, hitCol, 22);
        this.spawnRing(x, y, hitCol, 8, 2.3, 0.18);
        this.spawnImpactSparks(x, y, hitCol, 5, 230, Math.atan2(dy, dx));
        sound.playHit(rb.kind === 'ice' ? 'ice' : 'normal');

        const nextExcluded = [...rb.hitEnemyIds, rb.target.id];
        if (rb.bouncesLeft > 1) {
          const nextTarget = this.findRicochetTarget(rb.target, nextExcluded);
          if (nextTarget) {
            this.spawnRicochetBolt(
              x,
              y,
              nextTarget,
              rb.kind,
              rb.isFire,
              rb.damage,
              rb.knockback,
              rb.bouncesLeft - 1,
              nextExcluded,
            );
          }
        }

        this.releaseFxSprite(rb.sprite);
        this.ricochetBolts.splice(i, 1);
      }
    }
  }

  /** Lightning Chain Card: heavenly thunderstrike onto highest-HP Yokai + chain shock! */
  private triggerLightningStrike(lv: number): void {
    const strikes = lv === 3 ? 2 : 1;
    const dmg = lv === 3 ? 230 : lv === 2 ? 165 : 110;
    const chains = lv === 3 ? 3 : lv === 2 ? 2 : 0;
    const hitIds: number[] = [];

    for (let s = 0; s < strikes; s++) {
      let best: EnemyEntity | null = null;
      for (const e of this.enemies) {
        if (e.hp > 0 && !hitIds.includes(e.id) && (!best || e.hp > best.hp)) {
          best = e;
        }
      }
      if (!best) break;
      hitIds.push(best.id);

      const pos = gridToWorld(best.row + 0.45, best.colF);
      const ex = pos.x;
      const ey = pos.y - 34;

      // Vertical sky lightning bolt segments using pooled streaks!
      for (let k = 0; k < 6; k++) {
        const ySeg = ey - k * 52;
        const bolt = this.acquireFxSprite('spark', k % 2 === 0 ? 0x9cf2ff : 0xfff380, true);
        bolt.position.set(ex + (k === 0 ? 0 : (Math.random() - 0.5) * 18), ySeg);
        bolt.rotation = Math.PI * 0.5 + (Math.random() - 0.5) * 0.35;
        bolt.scale.set(2.4, 1.8);
        this.particles.push({
          x: bolt.x,
          y: bolt.y,
          vx: 0,
          vy: 0,
          gravity: 0,
          life: 0.22,
          maxLife: 0.22,
          baseScale: 2.2,
          expandScale: 0,
          isRing: false,
          sprite: bolt,
        });
      }

      this.damageEnemy(best, dmg, 'pierce', 0.3);
      if (lv === 3) best.freezeTimer = Math.max(best.freezeTimer, 0.55);
      this.spawnHitStar(ex, ey, 0xfff380, 40);
      this.spawnRing(ex, ey, 0x80e8ff, 16, 4.2, 0.3);
      this.spawnImpactSparks(ex, ey, 0xfff380, 10, 320);
      this.spawnFloatingText(ex, ey - 60, `🌩-${dmg}`, 0x9ef6ff);
      this.screenShake = Math.max(this.screenShake, 7);
      sound.playReaction('shatter');

      // Chain lightning to nearby Yokai
      if (chains > 0) {
        let chained = 0;
        for (const other of this.enemies) {
          if (chained >= chains) break;
          if (other !== best && other.hp > 0 && Math.abs(other.row - best.row) <= 1 && Math.abs(other.colF - best.colF) <= 2.4) {
            chained++;
            const op = gridToWorld(other.row + 0.45, other.colF);
            this.damageEnemy(other, Math.round(dmg * 0.65), 'pierce', 0.2);
            this.spawnHitStar(op.x, op.y - 34, 0x9ef6ff, 26);
            this.spawnImpactSparks(op.x, op.y - 34, 0xfff380, 5, 220);
          }
        }
      }
    }
  }

  // ==================== MAIN UPDATE LOOP ====================
  private update(rawDt: number): void {
    this.elapsed += rawDt;
    this.updateAtmosphere(rawDt);

    if (this.slashFade > 0) {
      this.slashFade = Math.max(0, this.slashFade - rawDt);
      this.slashGfx.alpha = this.slashFade / 0.62;
      if (this.slashFade <= 0) {
        this.slashGfx.clear();
        this.slashGfx.alpha = 1;
      }
    }
    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - rawDt * 2.1);
      this.screenFlashGfx.visible = this.screenFlashAlpha > 0.01;
      this.screenFlashGfx.alpha = this.screenFlashAlpha;
    }

    if (this.mode !== 'playing') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      return;
    }

    const dt = rawDt * this.speed * (this.ultAiming ? 0.18 : 1);

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - rawDt * 48);
      this.rootContainer.position.set(
        (Math.random() - 0.5) * this.screenShake,
        (Math.random() - 0.5) * this.screenShake,
      );
    } else {
      this.rootContainer.position.set(0, 0);
    }

    if (this.moveCooldown > 0) {
      this.moveCooldown = Math.max(0, this.moveCooldown - dt);
    }

    for (const id of PLANT_ORDER) {
      if (this.cooldowns[id] > 0) {
        this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      }
    }

    // Sakura Rain Card (Lv.1-3)
    const rainLv = this.getBoonLevel('sakura_rain');
    if (rainLv > 0 && this.enemies.length > 0) {
      this.sakuraRainTimer -= dt;
      if (this.sakuraRainTimer <= 0) {
        this.sakuraRainTimer = rainLv === 3 ? 4.2 : rainLv === 2 ? 5.5 : 7.0;
        const count = Math.min(this.enemies.length, rainLv === 3 ? 5 : rainLv === 2 ? 3 : 2);
        const rDmg = rainLv === 3 ? 145 : rainLv === 2 ? 105 : 75;
        for (let k = 0; k < count; k++) {
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          if (!target) continue;
          const pos = gridToWorld(target.row + 0.45, target.colF);
          this.spawnHitStar(pos.x, pos.y - 24, 0xff94ca, 34);
          this.spawnRing(pos.x, pos.y - 12, 0xff85c0, 16, 3.6, 0.34);
          this.spawnImpactSparks(pos.x, pos.y - 24, 0xffb3d9, 7, 230);
          sound.playHit('mortar');
          this.damageEnemy(target, rDmg, 'blossom', 0.28);
          this.spawnFloatingText(pos.x, pos.y - 66, `-${rDmg} 🌸`, 0xff85c0);
        }
      }
    }

    // Lightning Chain Card (Lv.1-3)
    const lightLv = this.getBoonLevel('lightning_chain');
    if (lightLv > 0 && this.enemies.length > 0) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = lightLv === 3 ? 3.6 : lightLv === 2 ? 5.0 : 6.5;
        this.triggerLightningStrike(lightLv);
      }
    }

    this.skySunTimer -= dt;
    if (this.skySunTimer <= 0) {
      this.skySunTimer = STAGES[this.stage].skySunInterval + Math.random() * 1.8;
      const sx = 290 + Math.random() * 700;
      const sy = 250 + Math.random() * 310;
      this.spawnSunOrb(sx, -24, sy, SKY_SUN_VALUE, false);
    }

    this.updateWaves(dt);
    this.updatePlants(dt);
    this.updateProjectiles(dt);
    this.updateRicochetBolts(dt);
    this.updateEnemies(dt);
    this.updateLanterns(dt);
    this.updateSunOrbs(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.variant === 'campaign' && this.waveIndex >= this.activeWaves.length && this.enemies.length === 0) {
      this.mode = 'victory';
      sound.stopBgm();
      sound.playFanfare(true);
      const rec = this.saveBestScore(this.score);
      const lvl = this.getActiveLevel();
      const wasLocked = this.levelId >= this.unlockedLevel && this.levelId < LEVELS.length;
      if (this.levelId < LEVELS.length) {
        this.saveUnlockedLevel(this.levelId + 1);
      }
      this.callbacks.onGameEnd(true, {
        kills: this.kills,
        score: this.score,
        bestScore: rec.bestScore,
        isNewRecord: rec.isNewRecord,
        waveReached: this.activeWaves.length,
        sunCollected: this.sunCollected,
        levelId: this.levelId,
        unlockedPlant: wasLocked ? lvl.unlockReward : lvl.unlockReward,
        hasNextLevel: this.levelId < LEVELS.length,
      });
      this.emitHud();
      return;
    }

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateAtmosphere(dt: number): void {
    const mode = STAGES[this.stage].atmosphere;
    for (const p of this.atmosParticles) {
      p.phase += dt * (mode === 'firefly' ? 2.6 : 1.8);
      if (mode === 'firefly') {
        p.x += (p.vx + Math.cos(p.phase * 0.7) * 14) * dt;
        p.y += (p.vy + Math.sin(p.phase) * 12) * dt;
        p.sprite.alpha = 0.25 + (0.5 + 0.5 * Math.sin(p.phase * 1.4)) * 0.75;
        if (p.x < 20) p.x = WORLD_W - 20;
        if (p.x > WORLD_W - 20) p.x = 20;
        if (p.y < 60) p.y = WORLD_H - 60;
        if (p.y > WORLD_H - 60) p.y = 60;
      } else {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(p.phase) * p.amp * 0.45) * dt;
        p.sprite.rotation += p.rotSpeed * dt;
        p.sprite.alpha = mode === 'snow' ? 0.9 : 0.82;
        if (p.x < -20) p.x = WORLD_W + 20;
        if (p.y > WORLD_H + 20) {
          p.y = -20;
          p.x = Math.random() * WORLD_W;
        }
      }
      p.sprite.position.set(p.x, p.y);
    }
  }

  private updateWaves(dt: number): void {
    const waves = this.activeWaves;
    if (this.variant === 'campaign' && this.waveIndex >= waves.length) return;
    if (this.waveCooldownTimer > 0) {
      this.waveCooldownTimer -= dt;
      return;
    }

    const isEndlessExtra = this.waveIndex >= waves.length;
    const baseWave = waves[this.waveIndex % waves.length];
    const extraTier = Math.floor(this.waveIndex / waves.length);
    const waveCount = baseWave.count + extraTier * 3;
    const waveInterval = Math.max(1.35, baseWave.interval * Math.pow(0.9, extraTier));
    const hpMult = 1 + extraTier * 0.45 + (this.variant === 'campaign' ? (this.levelId - 1) * 0.04 : STAGES[this.stage].waveBonus * 0.06);

    this.waveSpawnTimer -= dt;
    if (this.waveSpawnTimer <= 0) {
      if (this.spawnedInWave < waveCount) {
        this.spawnEnemy(baseWave.enemy, undefined, hpMult);
        if (baseWave.mix && baseWave.mix.length > 0 && Math.random() < 0.55) {
          const extra = baseWave.mix[Math.floor(Math.random() * baseWave.mix.length)];
          this.spawnEnemy(extra, undefined, hpMult);
        }
        this.spawnedInWave++;
        this.totalSpawned++;
        this.waveSpawnTimer = waveInterval * (0.85 + Math.random() * 0.3);
      } else {
        this.waveIndex++;
        this.spawnedInWave = 0;
        this.waveCooldownTimer = 3.2;
        if (this.variant === 'endless' || this.waveIndex < waves.length) {
          const label = isEndlessExtra
            ? `∞ Đợt ${this.waveIndex + 1}: Địch mạnh hơn!`
            : (waves[this.waveIndex]?.label ?? `Đợt ${this.waveIndex + 1}!`);
          this.waveSpawnTimer = 1.4;
          this.openBoonDraft(label);
        }
      }
    }
  }

  private updatePlants(dt: number): void {
    const hasteLv = this.getBoonLevel('haste');
    const hasteBoon = hasteLv === 3 ? 1.65 : hasteLv === 2 ? 1.4 : hasteLv === 1 ? 1.2 : 1;

    for (let i = this.plants.length - 1; i >= 0; i--) {
      const p = this.plants[i];
      const def = PLANTS[p.type];
      const sc = rowScale(p.row);
      const levelScale = 1 + (p.level - 1) * 0.09;
      const baseScale = sc * this.getPlantScale(p.type) * levelScale;

      if (p.hasteTimer > 0) p.hasteTimer -= dt;
      if (p.stunTimer > 0) p.stunTimer -= dt;

      const rateMult = (1 + (p.level - 1) * 0.18) * (p.hasteTimer > 0 ? 1.35 : 1) * hasteBoon;

      p.bobPhase += dt * (p.hasteTimer > 0 ? 5.6 : 4.0);
      p.recoil = Math.max(0, p.recoil - dt * 1.9);
      p.lungeX *= Math.exp(-12 * dt);

      const squashX = 1 + p.recoil * 0.65;
      const squashY = 1 - p.recoil * 0.45 + Math.sin(p.bobPhase) * 0.036;
      p.sprite.scale.set(baseScale * squashX, baseScale * squashY);
      p.sprite.x = p.lungeX;

      // Zero-rebuild GPU Sprite aura (no Graphics.clear() every frame!)
      if (p.level >= 2 || p.hasteTimer > 0) {
        const pulse = 0.48 + 0.22 * Math.sin(this.elapsed * 5 + p.id);
        p.aura.visible = true;
        p.aura.tint = p.level === 3 ? 0xff9800 : 0xffdf6b;
        p.aura.alpha = pulse;
        p.aura.scale.set(sc * (0.95 + p.level * 0.08));
      } else if (p.aura.visible) {
        p.aura.visible = false;
      }

      if (p.stunTimer > 0) {
        p.sprite.tint = 0x99aaff;
        p.sprite.rotation = Math.sin(this.elapsed * 26) * 0.1;
      } else if (p.hitFlash > 0) {
        p.hitFlash -= dt;
        p.sprite.tint = 0xffaaaa;
        p.sprite.rotation = 0;
      } else {
        p.sprite.tint = 0xffffff;
        p.sprite.rotation = 0;
      }

      const roundedHp = Math.round(p.hp);
      if (roundedHp !== p.lastDrawnHp) {
        p.lastDrawnHp = roundedHp;
        p.hpBar.clear();
        if (p.hp < p.maxHp) {
          const ratio = Math.max(0, p.hp / p.maxHp);
          p.hpBar.roundRect(-24, 0, 48, 7, 3);
          p.hpBar.fill({ color: 0x2a1c12, alpha: 0.72 });
          p.hpBar.roundRect(-22, 1.5, 44 * ratio, 4, 2);
          p.hpBar.fill({ color: ratio > 0.45 ? 0x62d95c : 0xf05245 });
        }
      }

      if (p.hp <= 0) {
        const pos = getCellCenter(p.row, p.col);
        this.spawnBurst(pos.x, pos.y - 20, 0x7cb342, 10, 115);
        this.entityLayer.removeChild(p.container);
        p.container.destroy({ children: true });
        this.plants.splice(i, 1);
        continue;
      }

      if (p.stunTimer > 0) continue;

      if (def.isExplosive) {
        p.fuseTimer -= dt;
        p.sprite.rotation = Math.sin(this.elapsed * 46) * 0.16;
        p.sprite.tint = p.fuseTimer < 0.2 ? 0xffe066 : 0xffffff;
        if (p.fuseTimer <= 0) {
          this.triggerChiliExplosion(p);
        }
        continue;
      }

      if (p.burstRemaining > 0) {
        p.burstTimer -= dt;
        if (p.burstTimer <= 0) {
          p.burstRemaining--;
          p.burstTimer = 0.13;
          this.spawnProjectile(p, true);
        }
      }

      if (p.type === 'sun') {
        p.timer -= dt * rateMult;
        if (p.timer <= 0) {
          p.timer = def.sunInterval ?? 6.2;
          const pos = getCellCenter(p.row, p.col);
          const val = (def.sunValue ?? 25) + (p.level - 1) * 15;
          this.spawnSunOrb(pos.x, pos.y - 46, pos.y + 4, val, true);
          p.recoil = 0.3;
        }
      } else if (def.isHealer) {
        p.timer -= dt * rateMult;
        if (p.timer <= 0) {
          p.timer = def.healInterval ?? 3.2;
          this.triggerLotusPulse(p);
        }
      } else if (def.isMelee) {
        p.timer -= dt * rateMult;
        const range = (def.meleeRange ?? 1.85) + (p.level - 1) * 0.2;
        const hasTarget = this.enemies.some(
          (e) => e.row === p.row && e.colF >= p.col - 0.1 && e.colF <= p.col + range + 0.4,
        );
        if (hasTarget && p.timer <= 0) {
          p.timer = def.fireRate ?? 0.95;
          this.triggerBambooThrust(p);
        }
      } else if (def.fireRate) {
        p.timer -= dt * rateMult;
        const hasTarget = this.enemies.some((e) => e.row === p.row && e.colF > p.col + 0.2 && e.colF < COLS + 0.45);
        if (hasTarget && p.timer <= 0) {
          p.timer = def.fireRate;
          this.spawnProjectile(p, false);
          if ((def.burstCount ?? 1) > 1) {
            p.burstRemaining = (def.burstCount ?? 1) - 1;
            p.burstTimer = 0.13;
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const ricochetLv = this.getBoonLevel('ricochet');
    const flameLv = this.getBoonLevel('flame_enchant');

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.colF += pr.speed * dt;
      const sc = rowScale(pr.row);
      const groundPos = gridToWorld(pr.row + 0.42, pr.colF);

      if (pr.kind === 'mortar') {
        pr.vy += pr.gravity * dt;
        pr.height -= pr.vy * dt;
        pr.sprite.position.set(groundPos.x, groundPos.y - pr.height);
        pr.sprite.rotation += dt * 7;

        if (pr.shadow) {
          const shadowScale = Math.max(0.35, 1 - pr.height / 280) * sc;
          pr.shadow.position.set(groundPos.x, groundPos.y + 8);
          pr.shadow.scale.set(shadowScale);
        }

        pr.trailTimer -= dt;
        if (pr.trailTimer <= 0) {
          pr.trailTimer = this.isMobile ? 0.065 : 0.04;
          this.spawnBurst(pr.sprite.x, pr.sprite.y, 0xffbdd4, 1, 25);
        }

        if (pr.height <= 4) {
          this.spawnHitStar(groundPos.x, groundPos.y - 12, 0xff94ca, 44);
          this.spawnRing(groundPos.x, groundPos.y - 8, 0xfff0f6, 12, 4.2, 0.24);
          this.spawnRing(groundPos.x, groundPos.y - 8, 0xff6da8, 20, 4.0, 0.36);
          this.spawnImpactSparks(groundPos.x, groundPos.y - 12, 0xff9ec2, 10, 310);
          this.spawnBurst(groundPos.x, groundPos.y - 10, 0xffc2dc, 8, 210);
          sound.playHit('mortar');
          this.screenShake = Math.max(this.screenShake, 7.2);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.018);

          for (const e of this.enemies) {
            if (e.row === pr.row && Math.abs(e.colF - pr.colF) <= pr.splashRadius) {
              this.damageEnemy(e, pr.damage, 'blossom', pr.knockback);
              const ep = gridToWorld(e.row + 0.4, e.colF);
              this.spawnFloatingText(ep.x, ep.y - 62, `-${pr.damage}`, 0xff80ab);
            }
          }

          this.releaseFxSprite(pr.sprite);
          if (pr.shadow) this.releaseFxSprite(pr.shadow);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      pr.sprite.position.set(groundPos.x, groundPos.y - 38 * sc - pr.yOffsetBias);
      if (pr.isIce) pr.sprite.rotation += dt * 9;

      pr.trailTimer -= dt;
      if (pr.trailTimer <= 0 && this.particles.length < (this.isMobile ? 54 : 115)) {
        pr.trailTimer = this.isMobile ? 0.075 : 0.042;
        const trailCol = pr.isFire ? 0xff9a3d : pr.isIce ? 0x9cf2ff : pr.kind === 'wasabi' ? 0xcaff5c : 0x8dff6b;
        const tSp = this.acquireFxSprite(pr.isIce ? 'diamond' : 'streak', trailCol, true);
        tSp.position.set(pr.sprite.x - 10, pr.sprite.y);
        tSp.scale.set(0.85);
        this.particles.push({
          x: pr.sprite.x - 10,
          y: pr.sprite.y,
          vx: -30,
          vy: (Math.random() - 0.5) * 16,
          gravity: 0,
          life: 0.13,
          maxLife: 0.13,
          baseScale: 0.85,
          expandScale: 0,
          isRing: false,
          sprite: tSp,
        });
      }

      let consumed = false;
      for (const e of this.enemies) {
        if (e.row === pr.row && e.hp > 0 && Math.abs(e.colF - pr.colF) < 0.48 && !pr.hitEnemyIds.includes(e.id)) {
          pr.hitEnemyIds.push(e.id);
          const elem: ElementKind = pr.isFire ? 'fire' : pr.isIce ? 'ice' : pr.kind === 'wasabi' ? 'wasabi' : 'pea';
          const pierceDmgFactor = pr.hitEnemyIds.length > 1 ? (this.getBoonLevel('pierce_wind') === 3 ? 1.0 : this.getBoonLevel('pierce_wind') === 2 ? 0.9 : 0.8) : 1;
          const dealt = Math.round(pr.damage * pierceDmgFactor);
          this.damageEnemy(e, dealt, elem, pr.knockback);

          const edef = ENEMIES[e.type];
          sound.playHit(pr.isIce ? 'ice' : edef.isArmored ? 'armor' : 'normal');
          const hitCol = pr.isFire ? 0xff8c2b : pr.isIce ? 0x7ae8ff : pr.kind === 'wasabi' ? 0xc2ff4d : 0x7eff63;
          this.spawnHitStar(pr.sprite.x + 4, pr.sprite.y, hitCol, pr.isFire ? 28 : pr.kind === 'wasabi' ? 24 : 20);
          this.spawnRing(pr.sprite.x + 4, pr.sprite.y, hitCol, 7, 2.4, 0.17);
          this.spawnImpactSparks(pr.sprite.x + 4, pr.sprite.y, hitCol, 5, 250, 0);
          if (edef.isArmored) {
            this.spawnImpactSparks(pr.sprite.x, pr.sprite.y, 0xfff3a0, 3, 230, Math.PI);
          }

          // Flame Enchant Lv.2-3 mini splash around fire-enchanted shot!
          if (pr.isFire && flameLv >= 2) {
            this.spawnRing(pr.sprite.x, pr.sprite.y, 0xff702b, 14, 3.0, 0.24);
            const splashDmg = Math.round(dealt * 0.45);
            for (const o of this.enemies) {
              if (o !== e && o.hp > 0 && Math.abs(o.row - e.row) <= 1 && Math.abs(o.colF - e.colF) <= 1.2) {
                this.damageEnemy(o, splashDmg, 'fire', 0.14);
              }
            }
          }

          this.screenShake = Math.max(this.screenShake, pr.kind === 'wasabi' || pr.isFire ? 2.4 : 1.5);

          // Ricochet Card: spawn an ACTUAL curved flying anime arrow/shard/bolt arcing to nearby Yokai!
          if (ricochetLv > 0 && pr.hitEnemyIds.length === 1) {
            const nextTarget = this.findRicochetTarget(e, pr.hitEnemyIds);
            if (nextTarget) {
              const rMult = ricochetLv === 3 ? 1.0 : ricochetLv === 2 ? 0.85 : 0.7;
              const rKb = ricochetLv === 3 ? pr.knockback * 1.15 : pr.knockback * 0.65;
              this.spawnRicochetBolt(
                pr.sprite.x,
                pr.sprite.y,
                nextTarget,
                pr.kind,
                pr.isFire,
                Math.round(pr.damage * rMult),
                rKb,
                ricochetLv,
                [e.id],
              );
            }
          }

          if (pr.pierceLeft > 0) {
            pr.pierceLeft--;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (consumed || pr.colF > COLS + 1.15) {
        this.releaseFxSprite(pr.sprite);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number): void {
    const leechLv = this.getBoonLevel('leech');
    const frostNovaLv = this.getBoonLevel('frost_nova');
    const aegisLv = this.getBoonLevel('iron_aegis');

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const def = ENEMIES[e.type];
      const sc = rowScale(e.row);
      const baseScale = sc * this.getEnemyScale(e.type);

      if (e.hp <= 0) {
        const pos = gridToWorld(e.row + 0.56, e.colF);
        this.kills++;
        this.score += def.score;
        const spiritBonus = leechLv === 3 ? 16 : leechLv === 2 ? 11 : leechLv === 1 ? 7 : 0;
        this.gainSpirit(10 + spiritBonus);

        // Leech Card healing (zero array sort allocation on single target!)
        if (leechLv > 0 && this.plants.length > 0) {
          const healAmt = leechLv === 3 ? 55 : leechLv === 2 ? 36 : 20;
          if (leechLv === 3) {
            for (const ally of this.plants) {
              if (ally.row === e.row && ally.hp < ally.maxHp) {
                ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              }
            }
          } else {
            const count = leechLv === 2 ? 2 : 1;
            let healedIds: number[] = [];
            for (let h = 0; h < count; h++) {
              let lowest: PlantEntity | null = null;
              let minRatio = 1;
              for (const p of this.plants) {
                if (healedIds.includes(p.id)) continue;
                const r = p.hp / p.maxHp;
                if (r < minRatio) {
                  minRatio = r;
                  lowest = p;
                }
              }
              if (lowest) {
                lowest.hp = Math.min(lowest.maxHp, lowest.hp + healAmt);
                healedIds.push(lowest.id);
              }
            }
          }
        }

        // Frost Nova Card: killing a slowed/frozen Yokai bursts an icy shockwave!
        if (frostNovaLv > 0 && (e.slowTimer > 0 || e.freezeTimer > 0)) {
          const radCols = frostNovaLv === 3 ? 2.4 : frostNovaLv === 2 ? 1.85 : 1.5;
          const rowSpan = frostNovaLv === 3 ? 2 : 1;
          const novaDmg = frostNovaLv === 3 ? 120 : frostNovaLv === 2 ? 65 : 0;
          const freezeDur = frostNovaLv === 3 ? 1.8 : frostNovaLv === 2 ? 1.1 : 0;
          this.spawnRing(pos.x, pos.y - 30, 0x80ecff, 22, 4.8, 0.38);
          this.spawnImpactSparks(pos.x, pos.y - 30, 0x9ef6ff, 10, 290);
          sound.playReaction('shatter');
          for (const o of this.enemies) {
            if (o !== e && o.hp > 0 && Math.abs(o.row - e.row) <= rowSpan && Math.abs(o.colF - e.colF) <= radCols) {
              if (novaDmg > 0) o.hp -= novaDmg;
              o.slowTimer = Math.max(o.slowTimer, 3.6);
              o.slowFactor = 0.45;
              if (freezeDur > 0) o.freezeTimer = Math.max(o.freezeTimer, freezeDur);
              o.hitFlash = 0.12;
            }
          }
        }

        sound.playKill();
        const burstColor =
          e.type === 'slime' ? 0xb388ff : e.type === 'kappa' ? 0x66e07a : e.type === 'ghost' ? 0xe091ff : e.type === 'boss' ? 0xff7043 : 0xb0bec5;
        this.spawnHitStar(pos.x, pos.y - 34, 0xffffff, def.isBoss ? 58 : 34);
        this.spawnRing(pos.x, pos.y - 34, 0xffffff, 10, def.isBoss ? 5.2 : 3.2, 0.22);
        this.spawnRing(pos.x, pos.y - 34, burstColor, 16, def.isBoss ? 5.8 : 3.4, 0.34);
        this.spawnImpactSparks(pos.x, pos.y - 32, burstColor, def.isBoss ? 14 : 8, def.isBoss ? 360 : 250);
        this.spawnBurst(pos.x, pos.y - 32, burstColor, def.isBoss ? 14 : 8, 195);
        this.screenShake = Math.max(this.screenShake, def.isBoss ? 18 : def.isArmored ? 5.5 : 3.2);
        if (def.isBoss) {
          this.hitstopTimer = 0.06;
          this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.42);
        }
        this.spawnFloatingText(pos.x, pos.y - 70, `+${def.score}`, 0xfff3b0);
        if (def.sunDrop > 0) {
          this.spawnSunOrb(pos.x, pos.y - 38, pos.y + 4, def.sunDrop, true);
        }
        this.entityLayer.removeChild(e.container);
        e.container.destroy({ children: true });
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
      } else {
        e.slowFactor = 1;
      }
      if (e.freezeTimer > 0) e.freezeTimer -= dt;
      if (e.blossomTimer > 0) e.blossomTimer -= dt;

      if (def.isBoss && e.freezeTimer <= 0 && e.colF < COLS - 0.5) {
        e.slamTimer -= dt;
        if (e.slamTimer <= 0) {
          e.slamTimer = 8.5;
          this.triggerBossSlam(e);
        }
      }

      if (e.knockbackVel > 0.01) {
        e.colF += e.knockbackVel * dt;
        e.knockbackVel *= Math.exp(-9.5 * dt);
      } else {
        e.knockbackVel = 0;
      }
      e.hitTilt *= Math.exp(-10 * dt);
      e.hitSquash *= Math.exp(-15 * dt);
      if (e.hitSquash < 0.005) e.hitSquash = 0;

      const moveFactor = e.freezeTimer > 0 ? 0 : e.slowFactor;

      let blocker: PlantEntity | undefined;
      for (let pIdx = 0; pIdx < this.plants.length; pIdx++) {
        const p = this.plants[pIdx];
        if (p.row === e.row && e.colF - (p.col + 0.55) < 0.42 && e.colF > p.col - 0.15) {
          blocker = p;
          break;
        }
      }
      if (blocker) {
        e.attacking = true;
        if (moveFactor > 0) {
          blocker.hp -= e.damage * moveFactor * dt;
          blocker.hitFlash = 0.08;
          e.walkPhase += dt * 11 * moveFactor;
          e.sprite.rotation = Math.sin(e.walkPhase) * 0.12 - 0.08 + e.hitTilt;

          // Iron Aegis Lv.2-3 thorns reflect when Yokai attack Hiệp Sĩ Hạt Dẻ!
          if (aegisLv >= 2 && blocker.type === 'wall') {
            const reflectDps = aegisLv === 3 ? 75 : 35;
            e.hp -= reflectDps * dt;
            if (aegisLv === 3 && Math.random() < dt * 2.5) {
              e.knockbackVel = Math.max(e.knockbackVel, 1.4 * (1 - def.knockbackResist));
            }
          }
        }
      } else {
        e.attacking = false;
        e.colF -= e.speed * moveFactor * dt;
        e.walkPhase += dt * (e.type === 'kappa' ? 10 : 6.5) * moveFactor;
        e.sprite.rotation = Math.sin(e.walkPhase) * 0.075 + e.hitTilt;
      }

      const pos = gridToWorld(e.row + 0.56, e.colF);
      const floatY = def.isFlying ? -26 + Math.sin(this.elapsed * 3.4 + e.id) * 8 : Math.abs(Math.sin(e.walkPhase)) * -6;
      e.container.position.set(pos.x, pos.y + 8 + floatY);
      e.shadow.position.set(0, -floatY);
      e.container.zIndex = pos.y + 8;
      const sx = baseScale * (1 - e.hitSquash * 0.28);
      const sy = baseScale * (1 + e.hitSquash * 0.24);
      e.sprite.scale.set(sx, sy);

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.sprite.tint = 0xfff5d6;
        e.sprite.alpha = 0.78;
      } else {
        e.sprite.alpha = 1;
        e.sprite.tint =
          e.freezeTimer > 0
            ? 0x54d8ff
            : e.slowTimer > 0
              ? 0x8ae8ff
              : e.blossomTimer > 0
                ? 0xffb3dc
                : 0xffffff;
      }

      const roundedHp = Math.round(e.hp) + (e.slowTimer > 0 ? 100000 : 0);
      if (roundedHp !== e.lastDrawnHp) {
        e.lastDrawnHp = roundedHp;
        e.hpBar.clear();
        if (e.hp < e.maxHp || e.type === 'boss') {
          const w = e.type === 'boss' ? 76 : e.type === 'tanuki' ? 60 : 50;
          const ratio = Math.max(0, e.hp / e.maxHp);
          e.hpBar.roundRect(-w / 2, 0, w, 8, 3);
          e.hpBar.fill({ color: 0x261515, alpha: 0.82 });
          e.hpBar.roundRect(-w / 2 + 1.5, 1.5, (w - 3) * ratio, 5, 2);
          e.hpBar.fill({ color: e.slowTimer > 0 ? 0x52d6ff : 0xff5252 });
        }
      }

      if (e.colF <= -0.05) {
        const lantern = this.lanterns.find((l) => l.row === e.row && l.active);
        if (lantern && !lantern.triggered) {
          lantern.triggered = true;
          sound.playExplosion();
          this.screenShake = 11;
          this.callbacks.onBanner('Đèn Thần Torii kích hoạt!', 1500);
        } else if (e.colF <= -0.58) {
          this.mode = 'defeat';
          sound.stopBgm();
          sound.playFanfare(false);
          const rec = this.saveBestScore(this.score);
          this.callbacks.onGameEnd(false, {
            kills: this.kills,
            score: this.score,
            bestScore: rec.bestScore,
            isNewRecord: rec.isNewRecord,
            waveReached: this.waveIndex + 1,
            sunCollected: this.sunCollected,
            levelId: this.levelId,
            hasNextLevel: false,
          });
          this.emitHud();
          return;
        }
      }
    }
  }

  private updateLanterns(dt: number): void {
    for (const l of this.lanterns) {
      if (!l.active || !l.triggered) continue;
      l.colF += 7.8 * dt;
      const pos = gridToWorld(l.row + 0.56, l.colF);
      l.container.position.set(pos.x, pos.y + 8 + Math.sin(this.elapsed * 22) * 3);
      l.container.zIndex = pos.y + 12;

      for (const e of this.enemies) {
        if (e.row === l.row && Math.abs(e.colF - l.colF) < 0.78) {
          e.hp = 0;
        }
      }
      if (Math.random() < 0.65) {
        this.spawnBurst(pos.x - 16, pos.y - 12, 0xffd166, 2, 95);
      }

      if (l.colF > COLS + 1.45) {
        l.active = false;
        l.container.visible = false;
      }
    }
  }

  private updateSunOrbs(dt: number): void {
    for (let i = this.sunOrbs.length - 1; i >= 0; i--) {
      const orb = this.sunOrbs[i];
      orb.age += dt;

      const breathe = 0.92 + Math.sin(orb.age * 5.2) * 0.16;
      orb.halo.scale.set(breathe);
      orb.outerRays.rotation = orb.age * 0.85;
      orb.outerRays.scale.set(0.96 + Math.sin(orb.age * 4.1) * 0.07);
      orb.innerFlare.rotation = -orb.age * 1.65;
      orb.innerFlare.scale.set(0.84 + Math.sin(orb.age * 7.8) * 0.2);
      orb.orbiters.rotation = orb.age * 2.5;

      if (orb.collecting) {
        orb.collectProgress += dt * 2.75;
        const t = Math.min(1, orb.collectProgress);
        const ease = 1 - Math.pow(1 - t, 3);
        const inv = 1 - ease;
        const endX = 84;
        const endY = 44;
        orb.x = inv * inv * orb.startX + 2 * inv * ease * orb.ctrlX + ease * ease * endX;
        orb.y = inv * inv * orb.startY + 2 * inv * ease * orb.ctrlY + ease * ease * endY;
        orb.container.position.set(orb.x, orb.y);
        orb.container.scale.set(1.08 - ease * 0.56);
        orb.container.alpha = 1 - ease * 0.25;

        orb.sparkTimer -= dt;
        if (orb.sparkTimer <= 0 && this.particles.length < (this.isMobile ? 54 : 115)) {
          orb.sparkTimer = 0.05;
          const sp = this.acquireFxSprite('dot', 0xffe87d, true);
          sp.position.set(orb.x, orb.y);
          sp.scale.set(0.55);
          this.particles.push({
            x: orb.x,
            y: orb.y,
            vx: (Math.random() - 0.5) * 35,
            vy: (Math.random() - 0.5) * 35,
            gravity: 0,
            life: 0.22,
            maxLife: 0.22,
            baseScale: 0.55,
            expandScale: 0,
            isRing: false,
            sprite: sp,
          });
        }

        if (t >= 1) {
          this.spawnRing(endX, endY, 0xffe87d, 10, 2.4, 0.22);
          this.sunLayer.removeChild(orb.container);
          orb.container.destroy({ children: true });
          this.sunOrbs.splice(i, 1);
        }
        continue;
      }

      if (orb.y < orb.targetY || orb.vy < 0) {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        if (orb.vx !== 0) orb.vy += 450 * dt;
        if (orb.y > orb.targetY && orb.vy > 0) {
          orb.y = orb.targetY;
          orb.vx = 0;
          orb.vy = 0;
        }
      } else {
        orb.y = orb.targetY + Math.sin(orb.age * 3.8) * 4.2;
      }
      orb.container.position.set(orb.x, orb.y);

      if (orb.age < 0.34) {
        const p = orb.age / 0.34;
        const popScale = 1 + Math.sin(p * Math.PI) * 0.18 - (1 - p) * (1 - p) * 0.72;
        orb.container.scale.set(popScale);
      } else {
        orb.container.scale.set(1 + Math.sin(orb.age * 4.2) * 0.045);
      }

      orb.sparkTimer -= dt;
      if (orb.sparkTimer <= 0 && this.particles.length < (this.isMobile ? 48 : 95)) {
        orb.sparkTimer = this.isMobile ? 0.55 : 0.38;
        const ang = Math.random() * Math.PI * 2;
        const rx = orb.x + Math.cos(ang) * (12 + Math.random() * 10);
        const ry = orb.y + Math.sin(ang) * (12 + Math.random() * 10);
        const sp = this.acquireFxSprite('diamond', 0xfff3a8, true);
        sp.position.set(rx, ry);
        sp.scale.set(0.85);
        this.particles.push({
          x: rx,
          y: ry,
          vx: (Math.random() - 0.5) * 18,
          vy: -26 - Math.random() * 20,
          gravity: 0,
          life: 0.45,
          maxLife: 0.45,
          baseScale: 0.85,
          expandScale: 0,
          isRing: false,
          sprite: sp,
        });
      }

      if (orb.age >= 3.2 && orb.vy === 0) {
        this.collectSun(orb);
        continue;
      }
      if (orb.age >= orb.lifetime) {
        this.sunLayer.removeChild(orb.container);
        orb.container.destroy({ children: true });
        this.sunOrbs.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.releaseFxSprite(pt.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.drag) {
        const damp = Math.exp(-pt.drag * dt);
        pt.vx *= damp;
        pt.vy *= damp;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.sprite.position.set(pt.x, pt.y);
      if (pt.alignVelocity && (Math.abs(pt.vx) > 2 || Math.abs(pt.vy) > 2)) {
        pt.sprite.rotation = Math.atan2(pt.vy, pt.vx);
      }
      const t = pt.life / pt.maxLife;
      pt.sprite.alpha = t;
      if (pt.isRing) {
        pt.sprite.scale.set(pt.baseScale * (1 + (1 - t) * pt.expandScale));
      } else {
        pt.sprite.scale.set(pt.baseScale * Math.max(0.25, t));
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.releaseFxSprite(ft.sprite);
        this.floatingTexts.splice(i, 1);
        continue;
      }
      const elapsed = ft.maxLife - ft.life;
      ft.y += ft.vy * dt * (elapsed < 0.14 ? 1.35 : 0.85);
      ft.sprite.position.set(ft.x, ft.y);
      const pop = elapsed < 0.14 ? 1.38 - (elapsed / 0.14) * 0.38 : 1.0;
      ft.sprite.scale.set(pop);
      ft.sprite.alpha = Math.min(1, (ft.life / ft.maxLife) * 1.45);
    }
  }

  private emitHud(): void {
    this.syncTickerFps();
    const cdDiv = (id: PlantId) => Math.max(0.1, this.getPlantCooldownDuration(id));
    const cooldownRatios: Record<PlantId, number> = {
      sun: this.cooldowns.sun / cdDiv('sun'),
      pea: this.cooldowns.pea / cdDiv('pea'),
      ice: this.cooldowns.ice / cdDiv('ice'),
      wasabi: this.cooldowns.wasabi / cdDiv('wasabi'),
      mortar: this.cooldowns.mortar / cdDiv('mortar'),
      bamboo: this.cooldowns.bamboo / cdDiv('bamboo'),
      lotus: this.cooldowns.lotus / cdDiv('lotus'),
      wall: this.cooldowns.wall / cdDiv('wall'),
      chili: this.cooldowns.chili / cdDiv('chili'),
    };
    const progress =
      this.variant === 'endless'
        ? Math.min(1, (this.spawnedInWave % 10) / 10)
        : this.totalToSpawn > 0
          ? Math.min(1, this.totalSpawned / this.totalToSpawn)
          : 0;

    this.callbacks.onHudUpdate({
      mode: this.mode,
      stage: this.stage,
      variant: this.variant,
      levelId: this.levelId,
      unlockedLevel: this.unlockedLevel,
      availablePlants: this.getAvailablePlants(),
      sun: this.sun,
      score: this.score,
      bestScore: Math.max(this.score, this.getBestScore()),
      kills: this.kills,
      sunCollected: this.sunCollected,
      wave: this.variant === 'endless' ? this.waveIndex + 1 : Math.min(this.waveIndex + 1, this.activeWaves.length),
      totalWaves: this.activeWaves.length,
      waveProgress: progress,
      selectedPlant: this.selectedPlant,
      shovelSelected: this.shovelSelected,
      moveSelected: this.moveSelected,
      moveCooldown: Math.min(1, this.moveCooldown / Math.max(0.1, this.getMoveCooldownDuration())),
      spirit: Math.round(this.spirit),
      ultAiming: this.ultAiming,
      boonLevels: { ...this.boonLevels },
      boonOffers: this.boonOffers,
      boonRerollCost: this.boonRerollCost,
      speed: this.speed,
      muted: sound.muted,
      bgmEnabled: sound.bgmEnabled,
      cooldowns: cooldownRatios,
      rendererName: this.rendererName,
    });
  }
}
