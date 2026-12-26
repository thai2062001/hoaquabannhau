import {
  Application,
  Assets,
  BitmapFont,
  BitmapText,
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
  LEYLINES,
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
  LeylineKind,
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
  skillTimer: number;
  skillMax: number;
  burstRemaining: number;
  burstTimer: number;
  shotCount: number;
  recoil: number;
  lungeX: number;
  bobPhase: number;
  fuseTimer: number;
  hitFlash: number;
  hasteTimer: number;
  hasteFxTimer: number;
  stunTimer: number;
  container: Container;
  aura: Sprite;
  shieldSprite: Sprite;
  sprite: Sprite;
  shadow: Sprite;
  hpBg: Sprite;
  hpFill: Sprite;
  skillBg: Sprite;
  skillFill: Sprite;
  starText: Text;
}

interface LaneWaveEntity {
  kind: 'ezreal' | 'yasuo' | 'braum';
  row: number;
  colF: number;
  maxColF: number;
  speed: number;
  damage: number;
  knockback: number;
  stunDuration: number;
  element: ElementKind;
  hitEnemyIds: number[];
  trailTimer: number;
  sprite: Sprite;
}

interface WarpPortalEntity {
  row: number;
  colF: number;
  destRow: number;
  destColF: number;
  radius: number;
  damage: number;
  timer: number;
  maxTimer: number;
  warped: boolean;
  exitTimer: number;
  srcSprite: Sprite;
  dstSprite: Sprite;
}

interface GravityVortexEntity {
  row: number;
  colF: number;
  damage: number;
  timer: number;
  maxTimer: number;
  sprite: Sprite;
}

interface LaserBeamEntity {
  row: number;
  startColF: number;
  damage: number;
  timer: number;
  chargeTime: number;
  fired: boolean;
  sprite: Sprite;
}

interface LavaZoneEntity {
  row: number;
  colF: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  dps: number;
  sprite: Sprite;
}

interface EnemyEntity {
  id: number;
  type: EnemyId;
  row: number;
  colF: number;
  hp: number;
  maxHp: number;
  trailHp: number;
  trailDelay: number;
  lastDrawnHp: number;
  hpBarWidth: number;
  hpBarY: number;
  hpShake: number;
  hpTrailCrit: number;
  speed: number;
  damage: number;
  knockbackVel: number;
  hitTilt: number;
  hitSquash: number;
  slowTimer: number;
  slowFactor: number;
  freezeTimer: number;
  blossomTimer: number;
  voltTimer: number;
  shredTimer: number;
  burnTimer: number;
  burnDps: number;
  burnTickTimer: number;
  burnFxTimer: number;
  thornsFxTimer: number;
  hasWard: boolean;
  wardBrokenTimer: number;
  hitFlash: number;
  attacking: boolean;
  walkPhase: number;
  slamTimer: number; // Boss ground slam cooldown
  supportTimer: number; // Support Yokai (Kitsune Mage) aura pulse cooldown
  hasteTimer: number; // Temporary speed boost from Kitsune foxfire
  isMother?: boolean; // Slime Mẫu (V3+): splits into 2 fast Mini Slimes unless killed with Fire/Freeze/Explosive!
  isMini?: boolean; // Fast Mini Slime Oni
  frontShieldHp: number; // Bọ Giáp Samurai front iron shield (deflects 55% straight shots!)
  hasVaulted: boolean; // Kappa Ninja pole-vault leap over first non-Wall plant
  vaultTimer: number; // >0 while leaping over a plant
  vaultStartCol: number;
  vaultEndCol: number;
  groundedTimer: number; // Ma Lồng Đèn: >0 when revealed/grounded by Ice/Volt/Blossom/Fire!
  hasBlinked: boolean; // Hồ Ly Ảo Ảnh: blinks to adjacent lane once at <55% HP unless chilled/frozen
  blinkLockAnnounced: boolean;
  bombTimer: number; // Tanuki Trống Taiko: bombard cooldown
  bombWindup: number; // Tanuki Trống Taiko: >0 while beating drum before throwing bomb
  bossPhase: number; // Boss Bí Ngô Oni: 0 -> 1 at 65% HP, 1 -> 2 at 30% HP
  container: Container;
  sprite: Sprite;
  flashSprite: Sprite;
  shadow: Sprite;
  motherRing: Sprite;
  frontShieldSprite: Sprite;
  hpBg: Sprite;
  hpTrail: Sprite;
  hpFill: Sprite;
  wardIcon: Sprite;
  auraIcon: Sprite;
}

interface EnemyProjectileEntity {
  kind: 'taiko' | 'pumpkin';
  startX: number;
  startY: number;
  targetRow: number;
  targetCol: number;
  targetX: number;
  targetY: number;
  damage: number;
  stunDuration: number;
  progress: number;
  duration: number;
  arcHeight: number;
  trailTimer: number;
  sprite: Sprite;
  targetRing: Sprite;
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

interface SakuraMeteor {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetRow: number;
  targetColF: number;
  damage: number;
  progress: number;
  duration: number;
  trailTimer: number;
  sprite: Sprite;
}

interface SpiritOrb {
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  target: PlantEntity;
  healAmount: number;
  progress: number;
  duration: number;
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
  rotSpeed?: number;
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
  baseScale: number;
  sprite: Sprite;
}

interface DamageNumber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
  baseScale: number;
  text: BitmapText;
}

interface AtmosphereParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  amp: number;
  rotSpeed: number;
  sprite: Sprite;
}

interface LeylineTile {
  row: number;
  col: number;
  kind: LeylineKind;
  container: Container;
  rune: Sprite;
  glow: Sprite;
  phase: number;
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
  private leylineLayer = new Container();
  private shadowLayer = new Container();
  private entityLayer = new Container();
  private fxNormalLayer = new Container();
  private fxAddLayer = new Container();
  private sunLayer = new Container();
  private atmosphereLayer = new Container();

  private placementGuideGfx = new Graphics();
  private lastGuideSig = '';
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
  private lastTickerMode: GameMode | null = null;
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
  private boonProcAt: Partial<Record<BoonId, number>> = {};
  private sakuraRainTimer = 6.0;
  private lightningTimer = 5.5;
  private pendingWaveBanner = '';
  private prepTimer = 0;
  private prepTotal = 14;
  private prepNextWaveLabel = '';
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
  private enemiesByRow: EnemyEntity[][] = Array.from({ length: ROWS }, () => []);
  private projectiles: ProjectileEntity[] = [];
  private enemyProjectiles: EnemyProjectileEntity[] = [];
  private ricochetBolts: RicochetBolt[] = [];
  private sakuraMeteors: SakuraMeteor[] = [];
  private spiritOrbs: SpiritOrb[] = [];
  private laneWaves: LaneWaveEntity[] = [];
  private warpPortals: WarpPortalEntity[] = [];
  private gravityVortices: GravityVortexEntity[] = [];
  private laserBeams: LaserBeamEntity[] = [];
  private lavaZones: LavaZoneEntity[] = [];
  private sunOrbs: SunOrbEntity[] = [];
  private lanterns: LanternEntity[] = [];
  private leylines: LeylineTile[] = [];
  private particles: ParticleEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private damageNumbers: DamageNumber[] = [];
  private dmgNormalPool: BitmapText[] = [];
  private dmgCritPool: BitmapText[] = [];
  private atmosParticles: AtmosphereParticle[] = [];

  private skySunTimer = 3.5;
  private waveIndex = 0;
  private spawnedInWave = 0;
  private waveSpawnTimer = 4.2;
  private waveCooldownTimer = 0;
  private totalToSpawn = 0;
  private totalSpawned = 0;
  private screenShake = 0;
  private hitstopTimer = 0;
  private hitstopCooldown = 0;
  private smoothDt = 0.0166;
  private hudEmitTimer = 0;
  private elapsed = 0;

  private hoverCell: { row: number; col: number } | null = null;
  private hoveredLeyline: LeylineKind | null = null;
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
    if (!this.app || this.lastTickerMode === this.mode) return;
    this.lastTickerMode = this.mode;
    if (this.mode === 'playing') {
      // 0 = native display VSync (locked smooth 60 FPS on 60Hz phones, zero half-rate 30fps drops!)
      this.app.ticker.maxFPS = 0;
    } else {
      // Gentle 24 FPS on Title / Pause / End screens to keep phone cool
      this.app.ticker.maxFPS = 24;
    }
  }

  private getParticleCap(): number {
    const base = this.isMobile ? 54 : 115;
    // Adaptive 60 FPS budget: smoothly trims purely cosmetic particles if frame time rises above 19ms
    if (this.smoothDt > 0.021) return Math.round(base * 0.42);
    if (this.smoothDt > 0.0185) return Math.round(base * 0.68);
    return base;
  }

  private markBoonProc(id: BoonId): void {
    this.boonProcAt[id] = this.elapsed;
  }

  private triggerHitstop(duration: number): void {
    if (this.hitstopCooldown > 0) return;
    this.hitstopTimer = Math.max(this.hitstopTimer, duration);
    this.hitstopCooldown = 0.72;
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
      this.fxNormalLayer,
      this.fxAddLayer,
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
      this.smoothDt = this.smoothDt * 0.9 + rawDt * 0.1;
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
      kitsune: ENEMIES.kitsune.sprite,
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

  /** Pre-bake all recurring particles, projectiles, auras, 14 card VFX & atmosphere ONCE into GPU textures! */
  private bakeVfxTextures(): void {
    const bake = (key: string, draw: (g: Graphics) => void) => {
      const g = new Graphics();
      draw(g);
      this.vfxTex[key] = this.app.renderer.generateTexture({ target: g, resolution: 2 });
      g.destroy();
    };

    // Install GPU BitmapFonts ONCE for zero-overhead per-hit damage numbers at 60 FPS
    BitmapFont.install({
      name: 'dmg_normal',
      style: {
        fontFamily: 'Baloo 2, sans-serif',
        fontSize: 18,
        fontWeight: '800',
        fill: 0xffffff,
        stroke: { color: 0x261309, width: 3.5 },
      },
      chars: '0123456789+-!★⚡',
      resolution: 2,
    });
    BitmapFont.install({
      name: 'dmg_crit',
      style: {
        fontFamily: 'Baloo 2, sans-serif',
        fontSize: 26,
        fontWeight: '900',
        fill: 0xffe45e,
        stroke: { color: 0x521208, width: 5 },
      },
      chars: '0123456789+-!★⚡',
      resolution: 2,
    });

    bake('dot', (g) => {
      g.circle(0, 0, 7);
      g.fill({ color: 0xffffff, alpha: 0.95 });
    });

    bake('dust_puff', (g) => {
      g.circle(-5, 2, 7.5);
      g.circle(4, 3, 6.5);
      g.circle(0, -3, 7);
      g.fill({ color: 0xffffff, alpha: 0.58 });
    });

    bake('ice_shard', (g) => {
      g.moveTo(0, -9).lineTo(5, 0).lineTo(0, 9).lineTo(-5, 0).closePath();
      g.fill({ color: 0xd8fbff, alpha: 0.95 });
      g.moveTo(0, -6).lineTo(2.5, 0).lineTo(0, 6).lineTo(-2.5, 0).closePath();
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    // Crisp GPU Elemental Aura & Ward/Shred Badges (mounted beside enemy HP bars — ZERO rebuilds!)
    bake('aura_ice', (g) => {
      g.circle(0, 0, 10.5);
      g.fill({ color: 0x0b3a54, alpha: 0.92 });
      g.stroke({ color: 0x70ecff, width: 2.2 });
      g.moveTo(0, -6.5).lineTo(0, 6.5);
      g.moveTo(-5.8, -3.2).lineTo(5.8, 3.2);
      g.moveTo(-5.8, 3.2).lineTo(5.8, -3.2);
      g.stroke({ color: 0xd8fbff, width: 2, cap: 'round' });
    });

    bake('aura_fire', (g) => {
      g.circle(0, 0, 10.5);
      g.fill({ color: 0x4a1608, alpha: 0.92 });
      g.stroke({ color: 0xff8a3d, width: 2.2 });
      g.moveTo(0, -7).quadraticCurveTo(6.5, 0, 0, 6.5).quadraticCurveTo(-6.5, 0, 0, -7).closePath();
      g.fill({ color: 0xff6d24 });
      g.moveTo(0, -3).quadraticCurveTo(3.2, 1, 0, 5.2).quadraticCurveTo(-3.2, 1, 0, -3).closePath();
      g.fill({ color: 0xffe46b });
    });

    bake('aura_blossom', (g) => {
      g.circle(0, 0, 10.5);
      g.fill({ color: 0x4d1532, alpha: 0.92 });
      g.stroke({ color: 0xff94ca, width: 2.2 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        g.circle(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 2.8);
      }
      g.fill({ color: 0xffb3dc });
      g.circle(0, 0, 2.2);
      g.fill({ color: 0xfff3a8 });
    });

    bake('aura_volt', (g) => {
      g.circle(0, 0, 10.5);
      g.fill({ color: 0x3b3208, alpha: 0.92 });
      g.stroke({ color: 0xffe84d, width: 2.2 });
      g.moveTo(1.5, -7).lineTo(-4.5, 0.8).lineTo(0.2, 0.8).lineTo(-1.8, 7).lineTo(4.8, -1).lineTo(0.2, -1).closePath();
      g.fill({ color: 0xfff066 });
    });

    bake('aura_ward', (g) => {
      g.moveTo(0, -10.5).lineTo(9, -6).lineTo(7.5, 3.5).lineTo(0, 10.5).lineTo(-7.5, 3.5).lineTo(-9, -6).closePath();
      g.fill({ color: 0x5c36b5, alpha: 0.96 });
      g.stroke({ color: 0xd9c2ff, width: 2.2 });
      g.moveTo(0, -6.5).lineTo(4.5, -3.5).lineTo(3.5, 2).lineTo(0, 6).lineTo(-3.5, 2).lineTo(-4.5, -3.5).closePath();
      g.fill({ color: 0xb794ff, alpha: 0.85 });
    });

    bake('aura_shred', (g) => {
      g.moveTo(0, -10.5).lineTo(9, -6).lineTo(7.5, 3.5).lineTo(0, 10.5).lineTo(-7.5, 3.5).lineTo(-9, -6).closePath();
      g.fill({ color: 0x701a1a, alpha: 0.94 });
      g.stroke({ color: 0xffb84d, width: 2.2 });
      g.moveTo(-4, -6).lineTo(1, -1).lineTo(-2, 2).lineTo(4, 7);
      g.stroke({ color: 0xfff08a, width: 2.4, cap: 'round' });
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

    // Crit Card: crisp anime golden X-slash cross-cut
    bake('crit_slash', (g) => {
      g.moveTo(-34, -22).lineTo(0, -4).lineTo(34, 22).lineTo(0, 4).closePath();
      g.fill({ color: 0xffe44d, alpha: 0.94 });
      g.moveTo(-28, 22).lineTo(0, 4).lineTo(28, -22).lineTo(0, -4).closePath();
      g.fill({ color: 0xffffff, alpha: 0.96 });
      g.circle(0, 0, 7);
      g.fill({ color: 0xffffff, alpha: 1 });
    });

    // Pierce Wind Card: jade wind-blade crescent slicing through enemies
    bake('wind_slash', (g) => {
      g.moveTo(-8, -32)
        .quadraticCurveTo(22, 0, -8, 32)
        .quadraticCurveTo(6, 0, -8, -32)
        .closePath();
      g.fill({ color: 0x6dffb3, alpha: 0.9 });
      g.moveTo(-2, -24)
        .quadraticCurveTo(15, 0, -2, 24)
        .quadraticCurveTo(5, 0, -2, -24)
        .closePath();
      g.fill({ color: 0xffffff, alpha: 0.95 });
    });

    // Frost Nova Card: 6-point icy snowflake crystal burst
    bake('snowflake', (g) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        g.moveTo(0, 0).lineTo(c * 28, s * 28);
        g.stroke({ color: 0xdcf8ff, width: 3.4, cap: 'round' });
        const bx = c * 17;
        const by = s * 17;
        g.moveTo(bx, by).lineTo(bx + Math.cos(a + 0.6) * 9, by + Math.sin(a + 0.6) * 9);
        g.moveTo(bx, by).lineTo(bx + Math.cos(a - 0.6) * 9, by + Math.sin(a - 0.6) * 9);
        g.stroke({ color: 0x70ecff, width: 2.4, cap: 'round' });
      }
      g.circle(0, 0, 6);
      g.fill({ color: 0xffffff, alpha: 0.96 });
    });

    // Lightning Chain Card: jagged electric zig-zag segment (64px wide centered at 0,0)
    bake('lightning_seg', (g) => {
      const pts = [
        [-32, 0],
        [-20, -9],
        [-8, 8],
        [4, -10],
        [18, 7],
        [32, 0],
      ];
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.stroke({ color: 0x56d8ff, width: 9, alpha: 0.72, cap: 'round', join: 'round' });
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.stroke({ color: 0xfff8b0, width: 3.5, alpha: 0.98, cap: 'round', join: 'round' });
    });

    // Iron Aegis Card: translucent golden-cyan hexagonal barrier dome
    bake('aegis_shield', (g) => {
      const r = 38;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill({ color: 0x70e4ff, alpha: 0.14 });
      g.stroke({ color: 0xffe478, width: 3.2, alpha: 0.85 });
      g.circle(0, 0, r * 0.72);
      g.stroke({ color: 0x9cf2ff, width: 1.5, alpha: 0.45 });
    });

    // Leech Card: glowing pink-emerald homing Spirit Orb
    bake('spirit_orb', (g) => {
      g.circle(0, 0, 14);
      g.fill({ color: 0xff70b8, alpha: 0.36 });
      g.circle(0, 0, 8.5);
      g.fill({ color: 0x6dffb3, alpha: 0.92 });
      g.circle(-2, -2, 4);
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    // Swift Deploy Card: golden Japanese summoning magic circle
    bake('ofuda_seal', (g) => {
      g.circle(0, 0, 30);
      g.stroke({ color: 0xffe066, width: 3, alpha: 0.9 });
      g.circle(0, 0, 22);
      g.stroke({ color: 0x80f0ff, width: 2, alpha: 0.78 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14).lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
        g.stroke({ color: 0xfff5b8, width: 2.2, alpha: 0.9 });
      }
    });

    // MOBA Skill #1 — Ezreal Trueshot Barrage: giant blazing crescent energy wave!
    bake('ezreal_wave', (g) => {
      g.moveTo(-26, -54)
        .quadraticCurveTo(46, 0, -26, 54)
        .quadraticCurveTo(10, 0, -26, -54)
        .closePath();
      g.fill({ color: 0x56ffa8, alpha: 0.55 });
      g.moveTo(-16, -46)
        .quadraticCurveTo(40, 0, -16, 46)
        .quadraticCurveTo(14, 0, -16, -46)
        .closePath();
      g.fill({ color: 0xffe875, alpha: 0.88 });
      g.moveTo(-6, -34)
        .quadraticCurveTo(32, 0, -6, 34)
        .quadraticCurveTo(14, 0, -6, -34)
        .closePath();
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    // MOBA Skill #2 — Ryze Realm Warp: swirling arcane blue-violet teleport portal!
    bake('ryze_portal', (g) => {
      g.circle(0, 0, 44);
      g.fill({ color: 0x3b82f6, alpha: 0.24 });
      g.stroke({ color: 0x70e4ff, width: 4, alpha: 0.92 });
      g.circle(0, 0, 32);
      g.stroke({ color: 0xc084fc, width: 2.6, alpha: 0.85 });
      g.circle(0, 0, 18);
      g.fill({ color: 0x9cf2ff, alpha: 0.35 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18)
          .lineTo(Math.cos(a + 0.35) * 42, Math.sin(a + 0.35) * 42);
        g.stroke({ color: 0xe0f8ff, width: 2.2, alpha: 0.9 });
      }
    });

    // MOBA Skill #3 — Yasuo Steel Tempest: whirling jade wind tornado cyclone!
    bake('yasuo_tornado', (g) => {
      g.ellipse(0, 26, 18, 7);
      g.stroke({ color: 0x6dffb3, width: 4, alpha: 0.85 });
      g.ellipse(0, 8, 26, 9);
      g.stroke({ color: 0x9effc8, width: 4.5, alpha: 0.9 });
      g.ellipse(0, -12, 34, 11);
      g.stroke({ color: 0xffffff, width: 4.5, alpha: 0.95 });
      g.ellipse(0, -32, 42, 13);
      g.stroke({ color: 0x7effc0, width: 4, alpha: 0.82 });
      g.moveTo(-14, 30).quadraticCurveTo(22, 0, -24, -36);
      g.stroke({ color: 0xffffff, width: 3.2, alpha: 0.9 });
    });

    // MOBA Skill #4 — Orianna Sakura Shockwave: glowing pink-violet gravity vortex orb!
    bake('vortex_orb', (g) => {
      g.circle(0, 0, 36);
      g.fill({ color: 0xc026d3, alpha: 0.22 });
      g.stroke({ color: 0xff70b8, width: 3.5, alpha: 0.9 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8)
          .quadraticCurveTo(Math.cos(a + 0.7) * 26, Math.sin(a + 0.7) * 26, Math.cos(a + 1.1) * 36, Math.sin(a + 1.1) * 36);
        g.stroke({ color: 0xffb3dc, width: 3, alpha: 0.88 });
      }
      g.circle(0, 0, 12);
      g.fill({ color: 0x2e1065, alpha: 0.88 });
      g.stroke({ color: 0xffe4f2, width: 2.5 });
    });

    // MOBA Skill #5 — Lux Final Spark: blazing full-lane lime-gold plasma beam (128x28 anchored left-center via offset)!
    bake('lux_beam', (g) => {
      g.rect(-64, -14, 128, 28);
      g.fill({ color: 0x8dff3b, alpha: 0.42 });
      g.rect(-64, -8, 128, 16);
      g.fill({ color: 0xfff078, alpha: 0.85 });
      g.rect(-64, -3.5, 128, 7);
      g.fill({ color: 0xffffff, alpha: 1 });
    });

    // MOBA Skill #6 — Brand Volcanic Lava Ground Rune Zone (Chili afterburn)
    bake('lava_zone', (g) => {
      g.ellipse(0, 0, 68, 34);
      g.fill({ color: 0xff4518, alpha: 0.3 });
      g.stroke({ color: 0xffa62b, width: 4, alpha: 0.88 });
      g.ellipse(0, 0, 44, 21);
      g.fill({ color: 0xff8c2b, alpha: 0.28 });
      g.stroke({ color: 0xfff099, width: 2.2, alpha: 0.82 });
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
      g.ellipse(0, 0, 30, 11);
      g.fill({ color: 0x1a2015, alpha: 0.34 });
    });

    // Single-draw-call batched Atmosphere textures
    bake('atmos_sakura', (g) => {
      g.ellipse(0, 0, 7, 4);
      g.fill({ color: 0xffffff, alpha: 0.88 });
    });

    bake('atmos_maple', (g) => {
      const s = 8;
      g.moveTo(0, -s).lineTo(s * 0.45, -s * 0.25).lineTo(s, 0).lineTo(s * 0.35, s * 0.45).lineTo(0, s * 0.9).lineTo(-s * 0.35, s * 0.45).lineTo(-s, 0).lineTo(-s * 0.45, -s * 0.25).closePath();
      g.fill({ color: 0xffffff, alpha: 0.88 });
    });

    bake('atmos_firefly', (g) => {
      g.circle(0, 0, 12);
      g.fill({ color: 0xffeb85, alpha: 0.24 });
      g.circle(0, 0, 4);
      g.fill({ color: 0xfff8c4, alpha: 0.96 });
    });

    bake('atmos_snow', (g) => {
      g.circle(0, 0, 7);
      g.fill({ color: 0xe6f6ff, alpha: 0.28 });
      g.circle(0, 0, 3.8);
      g.fill({ color: 0xffffff, alpha: 0.94 });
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
      g.circle(0, 0, 26);
      g.fill({ color: 0x000000, alpha: 0 });
    });

    // Dynamic Randomized Leyline Tiles — 5 pre-baked GPU 2.5D magic rune textures (ZERO per-frame redraws!)
    bake('leyline_glow', (g) => {
      g.circle(0, 0, 52);
      g.fill({ color: 0xffffff, alpha: 0.16 });
      g.circle(0, 0, 38);
      g.fill({ color: 0xffffff, alpha: 0.28 });
      g.circle(0, 0, 22);
      g.fill({ color: 0xffffff, alpha: 0.36 });
    });

    bake('leyline_flame', (g) => {
      g.circle(0, 0, 44);
      g.fill({ color: 0x5c1404, alpha: 0.28 });
      g.stroke({ color: 0xff6b2b, width: 3.6, alpha: 0.95 });
      g.circle(0, 0, 34);
      g.stroke({ color: 0xffd166, width: 2.2, alpha: 0.88 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        g.moveTo(c * 34, s * 34).lineTo(c * 46, s * 46);
        g.stroke({ color: 0xffa63d, width: 2.6, cap: 'round' });
      }
      // Stylized twin-layer flame emblem core
      g.moveTo(0, -21).quadraticCurveTo(17, 2, 0, 20).quadraticCurveTo(-17, 2, 0, -21).closePath();
      g.fill({ color: 0xff5a1f, alpha: 0.92 });
      g.moveTo(0, -11).quadraticCurveTo(9, 4, 0, 15).quadraticCurveTo(-9, 4, 0, -11).closePath();
      g.fill({ color: 0xffe875, alpha: 0.98 });
    });

    bake('leyline_spirit', (g) => {
      g.circle(0, 0, 44);
      g.fill({ color: 0x2a0f5c, alpha: 0.28 });
      g.stroke({ color: 0xc070ff, width: 3.6, alpha: 0.95 });
      g.circle(0, 0, 33);
      g.stroke({ color: 0x70e8ff, width: 2.2, alpha: 0.88 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14)
          .quadraticCurveTo(Math.cos(a + 0.45) * 28, Math.sin(a + 0.45) * 28, Math.cos(a + 0.78) * 41, Math.sin(a + 0.78) * 41);
        g.stroke({ color: 0xdca6ff, width: 2.6, cap: 'round' });
      }
      g.circle(0, 0, 12);
      g.fill({ color: 0x80f0ff, alpha: 0.88 });
      g.circle(0, 0, 6);
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    bake('leyline_echo', (g) => {
      g.circle(0, 0, 44);
      g.fill({ color: 0x4d3400, alpha: 0.28 });
      g.stroke({ color: 0xffd54f, width: 3.6, alpha: 0.95 });
      g.circle(0, 0, 33);
      g.stroke({ color: 0xfff4a8, width: 2.2, alpha: 0.88 });
      // Twin-offset 4-point radiant star core (symbolizing double-cast Echo!)
      for (let k = 0; k < 2; k++) {
        const rot = k * (Math.PI / 4);
        const rOut = k === 0 ? 27 : 18;
        const rIn = k === 0 ? 7.5 : 5;
        for (let i = 0; i < 8; i++) {
          const a = rot + (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? rOut : rIn;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fill({ color: k === 0 ? 0xffd54f : 0xffffff, alpha: k === 0 ? 0.92 : 0.96 });
      }
    });

    bake('leyline_frost', (g) => {
      g.circle(0, 0, 44);
      g.fill({ color: 0x07364f, alpha: 0.3 });
      g.stroke({ color: 0x5eeaff, width: 3.6, alpha: 0.95 });
      g.circle(0, 0, 34);
      g.stroke({ color: 0xdcfaff, width: 2.2, alpha: 0.88 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        g.moveTo(0, 0).lineTo(c * 30, s * 30);
        g.stroke({ color: 0xe0fbff, width: 3, cap: 'round' });
        const bx = c * 18;
        const by = s * 18;
        g.moveTo(bx, by).lineTo(bx + Math.cos(a + 0.62) * 9, by + Math.sin(a + 0.62) * 9);
        g.moveTo(bx, by).lineTo(bx + Math.cos(a - 0.62) * 9, by + Math.sin(a - 0.62) * 9);
        g.stroke({ color: 0x70ecff, width: 2.4, cap: 'round' });
      }
      g.circle(0, 0, 7);
      g.fill({ color: 0xffffff, alpha: 0.98 });
    });

    // Yokai Counterplay Visual Telegraphs & Siege Projectiles (GPU-baked ONCE!)
    bake('enemy_shield', (g) => {
      // Ornate Samurai Iron-Gold Tower Shield held on the front-left of Bọ Giáp Samurai
      g.moveTo(-12, -24).lineTo(10, -20).lineTo(12, 16).lineTo(-4, 26).lineTo(-14, 14).closePath();
      g.fill({ color: 0x3b4454, alpha: 0.96 });
      g.stroke({ color: 0xffd54f, width: 3.2, alpha: 0.98 });
      g.moveTo(-8, -16).lineTo(5, -13).lineTo(6, 11).lineTo(-3, 18).lineTo(-9, 10).closePath();
      g.fill({ color: 0x627086, alpha: 0.85 });
      // Metallic sheen + gold samurai crest dot
      g.circle(-1, -1, 5.5);
      g.fill({ color: 0xffe46b, alpha: 0.96 });
      g.circle(-1, -1, 2.6);
      g.fill({ color: 0xd93829, alpha: 0.95 });
    });

    bake('slime_mother_ring', (g) => {
      g.ellipse(0, 0, 42, 17);
      g.fill({ color: 0x9b4dff, alpha: 0.22 });
      g.stroke({ color: 0xd799ff, width: 3.4, alpha: 0.92 });
      g.ellipse(0, 0, 30, 12);
      g.stroke({ color: 0xffb3ec, width: 2, alpha: 0.85 });
    });

    bake('taiko_bomb', (g) => {
      g.circle(0, 0, 20);
      g.fill({ color: 0xff5a1f, alpha: 0.36 });
      g.circle(0, 0, 14.5);
      g.fill({ color: 0xb81d24 });
      g.stroke({ color: 0xffd54f, width: 2.8 });
      g.circle(0, 0, 8);
      g.fill({ color: 0xfff0c2 });
      // Japanese tomoe/cross drum mark + bright fuse spark
      g.moveTo(-5, 0).lineTo(5, 0);
      g.moveTo(0, -5).lineTo(0, 5);
      g.stroke({ color: 0x3d1c0c, width: 2.2, cap: 'round' });
      g.circle(11, -12, 4.5);
      g.fill({ color: 0xfff59d, alpha: 0.98 });
    });

    bake('pumpkin_orb', (g) => {
      g.circle(0, 0, 25);
      g.fill({ color: 0xff4518, alpha: 0.38 });
      g.circle(0, 0, 17);
      g.fill({ color: 0xff6d1c });
      g.stroke({ color: 0xffe066, width: 3 });
      g.circle(-4, -3, 3.2);
      g.circle(5, -3, 3.2);
      g.fill({ color: 0xfff9b8 });
      g.moveTo(-7, 5).lineTo(0, 9).lineTo(7, 5);
      g.stroke({ color: 0xfff9b8, width: 2.4, cap: 'round' });
    });

    bake('bomb_target', (g) => {
      g.circle(0, 0, 44);
      g.fill({ color: 0xff2b2b, alpha: 0.24 });
      g.stroke({ color: 0xff4c4c, width: 4, alpha: 0.95 });
      g.circle(0, 0, 26);
      g.stroke({ color: 0xffe066, width: 2.4, alpha: 0.9 });
      g.moveTo(-48, 0).lineTo(-22, 0);
      g.moveTo(22, 0).lineTo(48, 0);
      g.moveTo(0, -48).lineTo(0, -22);
      g.moveTo(0, 22).lineTo(0, 48);
      g.stroke({ color: 0xff6b52, width: 3.2, cap: 'round' });
    });
  }

  private acquireFxSprite(texKey: string, tint = 0xffffff, additive = false, parent?: Container): Sprite {
    const targetParent = parent ?? (additive ? this.fxAddLayer : this.fxNormalLayer);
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
    if (sp.parent !== targetParent) {
      targetParent.addChild(sp);
    }
    return sp;
  }

  private releaseFxSprite(sp: Sprite): void {
    sp.visible = false;
    if (sp.parent) sp.parent.removeChild(sp);
    if (this.fxPool.length < 240) {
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
    this.gridLayer.addChild(this.leylineLayer);
    this.gridLayer.addChild(this.placementGuideGfx);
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
    const baseCount = mode === 'snow' ? 28 : mode === 'firefly' ? 20 : 18;
    const count = this.isMobile ? Math.round(baseCount * 0.55) : baseCount;
    const tex = this.vfxTex[`atmos_${mode}`] ?? this.vfxTex.atmos_sakura;
    const mapleColors = [0xe84830, 0xf27d29, 0xd93226, 0xf7a438];

    for (let i = 0; i < count; i++) {
      const sp = new Sprite(tex);
      sp.anchor.set(0.5);
      let p: AtmosphereParticle;

      if (mode === 'maple') {
        sp.tint = mapleColors[Math.floor(Math.random() * mapleColors.length)];
        sp.scale.set(0.75 + Math.random() * 0.55);
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -30 - Math.random() * 34,
          vy: 18 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2,
          amp: 20 + Math.random() * 24,
          rotSpeed: (Math.random() - 0.5) * 4.4,
          sprite: sp,
        };
      } else if (mode === 'firefly') {
        sp.blendMode = 'add';
        sp.scale.set(0.8 + Math.random() * 0.55);
        p = {
          x: Math.random() * WORLD_W,
          y: 80 + Math.random() * (WORLD_H - 120),
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 12,
          phase: Math.random() * Math.PI * 2,
          amp: 12 + Math.random() * 18,
          rotSpeed: 0,
          sprite: sp,
        };
      } else if (mode === 'snow') {
        sp.scale.set(0.55 + Math.random() * 0.75);
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -14 - Math.random() * 18,
          vy: 28 + Math.random() * 30,
          phase: Math.random() * Math.PI * 2,
          amp: 16 + Math.random() * 16,
          rotSpeed: 0,
          sprite: sp,
        };
      } else {
        sp.tint = Math.random() > 0.35 ? 0xffb7c9 : 0xffd7e2;
        sp.scale.set(0.65 + Math.random() * 0.65);
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -24 - Math.random() * 26,
          vy: 14 + Math.random() * 20,
          phase: Math.random() * Math.PI * 2,
          amp: 14 + Math.random() * 20,
          rotSpeed: (Math.random() - 0.5) * 3.2,
          sprite: sp,
        };
      }

      sp.position.set(p.x, p.y);
      this.atmosphereLayer.addChild(sp);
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
      const nextLey = this.hoverCell ? (this.getLeylineAt(this.hoverCell.row, this.hoverCell.col)?.kind ?? null) : null;
      if (nextLey !== this.hoveredLeyline) {
        this.hoveredLeyline = nextLey;
        this.emitHud();
      }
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
      if (this.hoveredLeyline !== null) {
        this.hoveredLeyline = null;
        this.emitHud();
      }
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
    this.boonProcAt = {};
    this.sakuraRainTimer = 6.5;
    this.lightningTimer = 5.5;
    this.pendingWaveBanner = '';
    this.prepTimer = 0;
    this.prepTotal = 14;
    this.prepNextWaveLabel = '';
    PLANT_ORDER.forEach((id) => {
      this.cooldowns[id] = 0;
    });

    this.waveIndex = 0;
    this.spawnedInWave = 0;
    this.waveSpawnTimer = 4.2;
    this.waveCooldownTimer = 0;
    this.totalSpawned = 0;
    this.skySunTimer = this.stage === 'night' ? 7.5 : 5.5;
    this.screenShake = 0;
    this.hitstopTimer = 0;
    this.hitstopCooldown = 0;

    this.spawnLanterns();
    this.spawnLeylines();
    this.hoveredLeyline = null;
    this.updateHoverVisual();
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
    this.prepTimer = 0;
    this.clearEntities();
    this.mode = 'title';
    this.emitHud();
  }

  public getMode(): GameMode {
    return this.mode;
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
    if (this.moveCooldown > 0 && this.prepTimer <= 0 && !this.moveSelected) return;
    this.shovelSelected = false;
    this.ultAiming = false;
    this.moveSelected = !this.moveSelected;
    this.moveSourceId = null;
    if (this.moveSelected) this.selectedPlant = null;
    this.updateHoverVisual();
    this.emitHud();
  }

  public getPrepEarlyBonus(): number {
    if (this.prepTimer <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, this.prepTimer / Math.max(1, this.prepTotal)));
    return Math.round(10 + ratio * 15);
  }

  public skipPrepPhase(): void {
    if (this.mode !== 'playing' || this.prepTimer <= 0) return;
    sound.unlock();
    const bonus = this.getPrepEarlyBonus();
    this.prepTimer = 0;
    this.waveSpawnTimer = 0.6;
    if (bonus > 0) {
      this.sun += bonus;
      this.sunCollected += bonus;
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.28, `+${bonus} ☀ Ra Trận Sớm!`, 0xffe066);
      sound.playSun();
    }
    sound.playWaveHorn();
    if (this.prepNextWaveLabel) {
      this.callbacks.onBanner(this.prepNextWaveLabel, 2200);
      this.prepNextWaveLabel = '';
    }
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
    if (this.prepTimer > 0) return 0; // FREE instant rearranging during Prep Phase!
    const lv = this.getBoonLevel('swift_deploy');
    const mult = lv === 3 ? 0.28 : lv === 2 ? 0.5 : lv === 1 ? 0.7 : 1;
    return 3.2 * mult;
  }

  private spawnOfudaSeal(x: number, y: number, scale = 1.2): void {
    if (this.particles.length >= this.getParticleCap()) return;
    const sp = this.acquireFxSprite('ofuda_seal', 0xffffff, true);
    sp.position.set(x, y);
    sp.scale.set(scale * 0.75);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      rotSpeed: 6.5,
      life: 0.44,
      maxLife: 0.44,
      baseScale: scale * 0.75,
      expandScale: 0.85,
      isRing: true,
      sprite: sp,
    });
  }

  private startPrepPhase(nextBanner: string): void {
    this.prepTotal = 14;
    this.prepTimer = 14;
    this.prepNextWaveLabel = nextBanner;
    this.moveCooldown = 0;
    this.waveSpawnTimer = 0.8;
    // Gently heal living heroes +15% on Wave Clear so frontline recovers during break!
    for (const p of this.plants) {
      if (p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.15));
        p.lastDrawnHp = -1;
      }
    }
    this.callbacks.onBanner('⏳ Nghỉ 14s: Sắp xếp, Ghép tướng & Chuẩn bị đợt mới!', 2100);
  }

  public chooseBoon(id: BoonId): void {
    if (this.mode !== 'boon') return;
    const prevLv = this.getBoonLevel(id);
    const nextLv = Math.min(MAX_BOON_LEVEL, prevLv + 1);
    this.boonLevels[id] = nextLv;
    this.markBoonProc(id);
    sound.playBoonPick();

    if (id === 'golden_sun') {
      const bonusSun = nextLv === 3 ? 140 : nextLv === 2 ? 95 : 60;
      this.sun += bonusSun;
      this.sunCollected += bonusSun;
      this.spawnRing(WORLD_W * 0.5, WORLD_H * 0.45, 0xffe46b, 26, 5.2, 0.45);
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.42, `+${bonusSun} ☀ ✨`, 0xffe066);
    } else if (id === 'iron_aegis') {
      const mult = this.getAegisHpMult();
      for (const p of this.plants) {
        const def = PLANTS[p.type];
        const newMax = Math.round(def.hp * (1 + (p.level - 1) * 0.5) * mult);
        const gain = Math.max(Math.round(newMax * 0.35), newMax - p.maxHp);
        p.maxHp = newMax;
        p.hp = Math.min(p.maxHp, p.hp + gain);
        p.lastDrawnHp = -1;
        const pos = getCellCenter(p.row, p.col);
        this.spawnRing(pos.x, pos.y - 24, 0xffe478, 18, 2.4, 0.34);
      }
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.42, `🛡 GIÁP THẦN Lv.${nextLv}!`, 0x90e0ff);
    } else if (id === 'haste') {
      for (const p of this.plants) {
        const pos = getCellCenter(p.row, p.col);
        this.spawnRing(pos.x, pos.y - 12, 0x56ffa8, 16, 2.5, 0.32);
      }
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.42, `🌪 THẦN PHONG Lv.${nextLv}!`, 0x6dffb3);
    } else if (id === 'swift_deploy') {
      for (const pid of PLANT_ORDER) this.cooldowns[pid] = 0;
      this.moveCooldown = 0;
      this.spawnOfudaSeal(WORLD_W * 0.5, WORLD_H * 0.45, 2.4);
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.42, `📜 TRIỆU HỒI THẦN TỐC Lv.${nextLv}!`, 0x80f0ff);
    } else {
      const def = BOONS.find((b) => b.id === id);
      if (def) {
        this.spawnRing(WORLD_W * 0.5, WORLD_H * 0.44, nextLv === 3 ? 0xffd54f : 0x80f0ff, 22, 4.2, 0.38);
        this.spawnFloatingText(
          WORLD_W * 0.5,
          WORLD_H * 0.42,
          `${def.icon} ${nextLv === 3 ? 'CỰC Ý ★3!' : nextLv === 2 ? 'NÂNG CẤP ★2!' : def.name}`,
          nextLv === 3 ? 0xffd54f : 0x80f0ff,
        );
      }
    }

    this.boonOffers = [];
    this.mode = 'playing';
    const nextBanner = this.pendingWaveBanner || `Đợt ${this.waveIndex + 1}!`;
    this.pendingWaveBanner = '';
    this.startPrepPhase(nextBanner);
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
      // All 14 cards maxed! Grant a juicy Sun bonus and enter prep phase smoothly
      this.sun += 150;
      this.startPrepPhase(nextBanner);
      this.emitHud();
      return;
    }
    this.pendingWaveBanner = nextBanner;
    this.mode = 'boon';
    sound.playBoonPick();
    this.emitHud();
  }

  private handleMoveOrSwap(row: number, col: number): void {
    if (this.moveCooldown > 0 && this.prepTimer <= 0) return;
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
      this.spawnBurst(pos.x, pos.y - 24, 0xffe57f, 14, 210);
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

    if (this.getBoonLevel('swift_deploy') > 0) {
      this.markBoonProc('swift_deploy');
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
    p.hpBg.position.set(0, -106 * sc);
    p.hpFill.position.set(-22, -106 * sc);
    p.skillBg.position.set(0, 11 * sc);
    p.skillFill.position.set(-18, 11 * sc);
    p.starText.position.set(0, -92 * sc);
    p.shieldSprite.position.set(0, -40 * sc);
    p.recoil = 0.3;
    if (this.getBoonLevel('swift_deploy') > 0) {
      this.spawnOfudaSeal(pos.x, pos.y - 6, sc * 1.15);
    }
    this.spawnRing(pos.x, pos.y - 10, 0x80f0ff, 14, 2.2, 0.26);
    this.spawnBurst(pos.x, pos.y - 14, 0xb8f6ff, 6, 120);
    this.announceLeylinePlacement(newRow, newCol);
  }

  private redrawLiveSlash(): void {
    this.slashGfx.clear();
    if (this.slashPoints.length < 2) return;
    const km = this.getBoonLevel('katana_mastery');
    const drawStroke = (color: number, width: number, alpha: number) => {
      this.slashGfx.moveTo(this.slashPoints[0].x, this.slashPoints[0].y);
      for (let i = 1; i < this.slashPoints.length; i++) {
        this.slashGfx.lineTo(this.slashPoints[i].x, this.slashPoints[i].y);
      }
      this.slashGfx.stroke({ color, width, alpha, cap: 'round', join: 'round' });
    };
    if (km > 0) {
      // Katana Mastery Card: dramatic triple-layer crimson + golden + blinding white aura blade!
      drawStroke(0xff2e63, 34 + km * 6, 0.55);
      drawStroke(0xffd54f, 18 + km * 3, 0.82);
      drawStroke(0xffffff, 8 + km, 1);
    } else {
      drawStroke(0xff5ca8, 22, 0.65);
      drawStroke(0xffffff, 7, 0.98);
    }
  }

  private executeSakuraSlash(): void {
    if (this.slashPoints.length < 2) {
      const p = this.slashPoints[0] ?? { x: WORLD_W * 0.5, y: WORLD_H * 0.52 };
      this.slashPoints = [
        { x: Math.max(180, p.x - 360), y: p.y + 65 },
        { x: Math.min(WORLD_W - 100, p.x + 360), y: p.y - 65 },
      ];
    }

    const km = this.getBoonLevel('katana_mastery');
    if (km > 0) this.markBoonProc('katana_mastery');

    this.redrawLiveSlash();
    this.ultAiming = false;
    this.ultDrawing = false;
    this.spirit = 0;
    this.slashFade = km > 0 ? 0.78 : 0.62;
    this.screenFlashAlpha = km > 0 ? 0.64 : 0.5;
    this.screenShake = km > 0 ? 25 : 20;
    this.triggerHitstop(0.05);
    sound.playKatanaSlash();

    const slashDmg = km === 3 ? 850 : km === 2 ? 620 : km === 1 ? 460 : 340;
    const slashRange = km === 3 ? 225 : km === 2 ? 185 : km === 1 ? 158 : 145;

    for (let i = 0; i < this.slashPoints.length; i += Math.max(1, Math.floor(this.slashPoints.length / 7))) {
      const pt = this.slashPoints[i];
      this.spawnBurst(pt.x, pt.y, km > 0 ? 0xffd54f : 0xff85c0, 5, 220);
      this.spawnRing(pt.x, pt.y, km > 0 ? 0xff5277 : 0xffe4f0, 16, km > 0 ? 3.8 : 3.0, 0.34);
      if (km > 0) {
        this.spawnCritSlash(pt.x, pt.y, 1.5 + km * 0.25);
      }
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
        this.damageEnemy(e, slashDmg, 'fire', 0.78, true);
        this.spawnHitStar(ex, ey, km > 0 ? 0xffd54f : 0xff85c0, 40);
        if (hitCount <= 6) {
          this.spawnFloatingText(ex, ey - 45, `-${slashDmg} 🌸`, km > 0 ? 0xffd54f : 0xff70b8);
        }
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
    for (const sm of this.sakuraMeteors) {
      this.releaseFxSprite(sm.sprite);
    }
    for (const so of this.spiritOrbs) {
      this.releaseFxSprite(so.sprite);
    }
    for (const lw of this.laneWaves) {
      this.releaseFxSprite(lw.sprite);
    }
    for (const wp of this.warpPortals) {
      this.releaseFxSprite(wp.srcSprite);
      this.releaseFxSprite(wp.dstSprite);
    }
    for (const gv of this.gravityVortices) {
      this.releaseFxSprite(gv.sprite);
    }
    for (const lb of this.laserBeams) {
      this.releaseFxSprite(lb.sprite);
    }
    for (const lz of this.lavaZones) {
      this.releaseFxSprite(lz.sprite);
    }
    for (const ep of this.enemyProjectiles) {
      this.releaseFxSprite(ep.sprite);
      this.releaseFxSprite(ep.targetRing);
    }
    for (const pt of this.particles) {
      this.releaseFxSprite(pt.sprite);
    }
    for (const ft of this.floatingTexts) {
      this.releaseFxSprite(ft.sprite);
    }
    for (const dn of this.damageNumbers) {
      this.releaseDamageText(dn);
    }
    for (const layer of [this.shadowLayer, this.entityLayer, this.fxNormalLayer, this.fxAddLayer, this.sunLayer]) {
      const children = layer.removeChildren();
      for (const c of children) {
        if (!this.fxPool.includes(c as Sprite)) {
          c.destroy({ children: true });
        }
      }
    }
    this.plants = [];
    this.enemies = [];
    for (let r = 0; r < ROWS; r++) this.enemiesByRow[r].length = 0;
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.ricochetBolts = [];
    this.sakuraMeteors = [];
    this.spiritOrbs = [];
    this.laneWaves = [];
    this.warpPortals = [];
    this.gravityVortices = [];
    this.laserBeams = [];
    this.lavaZones = [];
    this.sunOrbs = [];
    this.lanterns = [];
    this.particles = [];
    this.floatingTexts = [];
    this.damageNumbers = [];
    for (const c of this.leylineLayer.removeChildren()) {
      c.destroy({ children: true });
    }
    this.leylines = [];
    this.hoveredLeyline = null;
    this.placementGuideGfx.clear();
    this.lastGuideSig = '';
    this.hoverGfx.clear();
    if (this.ghostSprite) this.ghostSprite.visible = false;
  }

  private spawnLanterns(): void {
    for (let r = 0; r < ROWS; r++) {
      const container = new Container();
      const sc = rowScale(r);

      const shadow = new Sprite(this.vfxTex.shadow_orb);
      shadow.anchor.set(0.5);
      shadow.position.set(0, 4);
      shadow.scale.set(0.92 * sc, 0.85 * sc);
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

  /**
   * Spawns 4 randomized 2.5D rotating magic Leyline Rune Tiles on distinct rows each match
   * (1 Flame, 1 Spirit, 1 Echo, 1 Frost) so every match presents a fresh tactical puzzle!
   */
  private spawnLeylines(): void {
    for (const c of this.leylineLayer.removeChildren()) {
      c.destroy({ children: true });
    }
    this.leylines = [];

    const rows = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
    const specs: Array<{ kind: LeylineKind; colMin: number; colMax: number }> = [
      { kind: 'spirit', colMin: 0, colMax: 2 },
      { kind: 'flame', colMin: 1, colMax: 3 },
      { kind: 'echo', colMin: 1, colMax: 4 },
      { kind: 'frost', colMin: 5, colMax: 7 },
    ];

    specs.forEach((spec, idx) => {
      const row = rows[idx];
      const col = spec.colMin + Math.floor(Math.random() * (spec.colMax - spec.colMin + 1));
      const pos = getCellCenter(row, col);
      const sc = rowScale(row);
      const def = LEYLINES[spec.kind];

      // Flatten parent container so rotating child rune sprite renders with true 2.5D foreshortening!
      const container = new Container();
      container.position.set(pos.x, pos.y + 2);
      container.scale.set(sc * 0.98, sc * 0.58);

      const glow = new Sprite(this.vfxTex.leyline_glow);
      glow.anchor.set(0.5);
      glow.tint = def.color;
      glow.blendMode = 'add';
      glow.alpha = 0.48;
      container.addChild(glow);

      const rune = new Sprite(this.vfxTex[`leyline_${spec.kind}`]);
      rune.anchor.set(0.5);
      rune.alpha = 0.92;
      rune.rotation = Math.random() * Math.PI * 2;
      container.addChild(rune);

      this.leylineLayer.addChild(container);
      this.leylines.push({
        row,
        col,
        kind: spec.kind,
        container,
        rune,
        glow,
        phase: Math.random() * Math.PI * 2,
      });
    });
  }

  private getLeylineAt(row: number, col: number): LeylineTile | undefined {
    for (let i = 0; i < this.leylines.length; i++) {
      const l = this.leylines[i];
      if (l.row === row && l.col === col) return l;
    }
    return undefined;
  }

  private announceLeylinePlacement(row: number, col: number): void {
    const ley = this.getLeylineAt(row, col);
    if (!ley) return;
    const def = LEYLINES[ley.kind];
    const pos = getCellCenter(row, col);
    const label =
      ley.kind === 'flame'
        ? '🔥 HỎA MẠCH!'
        : ley.kind === 'spirit'
          ? '🌀 TỤ LINH ×1.75!'
          : ley.kind === 'echo'
            ? '⭐ SONG ẢNH!'
            : '❄️ SƯƠNG HÀN!';
    this.spawnRing(pos.x, pos.y - 8, def.color, 20, 3.0, 0.36);
    this.spawnBurst(pos.x, pos.y - 16, def.color, 10, 165);
    this.spawnFloatingText(pos.x, pos.y - 74, label, def.color);
  }

  private updateLeylines(dt: number): void {
    for (let i = 0; i < this.leylines.length; i++) {
      const l = this.leylines[i];
      l.phase += dt * 2.4;
      l.rune.rotation += dt * 0.48;
      l.glow.alpha = 0.36 + Math.sin(l.phase) * 0.16;
      const gScale = 0.96 + Math.sin(l.phase * 1.15) * 0.06;
      l.glow.scale.set(gScale);

      // Frontline Frost Leyline chills Yokai crossing over it (-40% speed + Ice aura for Melt/Superconduct!)
      if (l.kind === 'frost') {
        const lane = this.enemiesByRow[l.row];
        for (let j = 0; j < lane.length; j++) {
          const e = lane[j];
          if (Math.abs(e.colF - (l.col + 0.5)) < 0.62) {
            const wasSlowed = e.slowTimer > 0.3;
            e.slowTimer = Math.max(e.slowTimer, 2.4);
            e.slowFactor = Math.min(e.slowFactor, 0.6);
            if (!wasSlowed) {
              const ep = gridToWorld(e.row + 0.56, e.colF);
              this.spawnIceShards(ep.x, ep.y - 24, 3);
            }
          }
        }
      }
    }
  }

  /**
   * Highlights ALL valid empty slots, gold mergeable targets, and swap/shovel cells across the 5×9 perspective lawn
   * whenever the player selects a Spirit to buy, Move/Swap, or Shovel — cached so it redraws ONLY when state changes!
   */
  private updatePlacementGuide(): void {
    const active = this.mode === 'playing' && (this.selectedPlant !== null || this.moveSelected || this.shovelSelected);
    if (!active) {
      if (this.lastGuideSig !== '') {
        this.placementGuideGfx.clear();
        this.lastGuideSig = '';
      }
      return;
    }

    const canAfford =
      this.selectedPlant !== null
        ? this.sun >= PLANTS[this.selectedPlant].cost && this.cooldowns[this.selectedPlant] <= 0
        : true;
    let plantHash = '';
    for (let i = 0; i < this.plants.length; i++) {
      const p = this.plants[i];
      plantHash += `${p.row},${p.col},${p.type},${p.level};`;
    }
    const sig = `${this.selectedPlant ?? ''}|${this.moveSelected ? 1 : 0}|${this.moveSourceId ?? ''}|${this.shovelSelected ? 1 : 0}|${canAfford ? 1 : 0}|${this.stage}|${plantHash}`;
    if (sig === this.lastGuideSig) return;
    this.lastGuideSig = sig;

    const g = this.placementGuideGfx;
    g.clear();

    const occ: (PlantEntity | undefined)[][] = Array.from({ length: ROWS }, () => new Array(COLS));
    for (let i = 0; i < this.plants.length; i++) {
      const p = this.plants[i];
      occ[p.row][p.col] = p;
    }

    const drawTile = (
      row: number,
      col: number,
      fillColor: number,
      fillAlpha: number,
      strokeColor: number,
      strokeAlpha: number,
      strokeWidth: number,
      drawPlus = false,
    ) => {
      const poly = getCellPolygon(row, col);
      g.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) g.lineTo(poly[i].x, poly[i].y);
      g.closePath();
      if (fillAlpha > 0) g.fill({ color: fillColor, alpha: fillAlpha });
      if (strokeAlpha > 0) g.stroke({ color: strokeColor, alpha: strokeAlpha, width: strokeWidth });
      if (drawPlus) {
        const c = getCellCenter(row, col);
        const r = 6.5 * rowScale(row);
        g.moveTo(c.x - r, c.y).lineTo(c.x + r, c.y);
        g.moveTo(c.x, c.y - r * 0.72).lineTo(c.x, c.y + r * 0.72);
        g.stroke({ color: strokeColor, alpha: strokeAlpha * 0.85, width: 2 });
      }
    };

    if (this.selectedPlant) {
      const def = PLANTS[this.selectedPlant];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const existing = occ[r][c];
          if (!existing) {
            const ley = this.getLeylineAt(r, c);
            if (ley) {
              const lc = LEYLINES[ley.kind].color;
              drawTile(
                r,
                c,
                lc,
                canAfford ? 0.28 : 0.14,
                lc,
                canAfford ? 0.94 : 0.52,
                2.6,
                canAfford,
              );
            } else {
              // Open valid slot: crisp luminous jade-green tile + subtle '+' marker
              drawTile(
                r,
                c,
                canAfford ? 0x6bff91 : 0xffe49c,
                canAfford ? 0.16 : 0.08,
                canAfford ? 0xb4ffbe : 0xffe8a6,
                canAfford ? 0.68 : 0.36,
                1.9,
                canAfford,
              );
            }
          } else if (existing.type === def.id && existing.level < MAX_PLANT_LEVEL && !def.isExplosive) {
            // Mergeable Lv.2/Lv.3 target: glowing golden highlight!
            drawTile(r, c, 0xffd54f, canAfford ? 0.3 : 0.14, 0xfff59d, canAfford ? 0.92 : 0.48, 2.6, false);
          } else {
            // Occupied non-mergeable slot: faint muted red hint
            drawTile(r, c, 0xff4c4c, 0.08, 0xff6b6b, 0.22, 1.2, false);
          }
        }
      }
      return;
    }

    if (this.moveSelected) {
      const src = this.moveSourceId !== null ? this.plants.find((p) => p.id === this.moveSourceId) : null;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const existing = occ[r][c];
          if (!src) {
            if (existing) {
              drawTile(r, c, 0x45d2ff, 0.24, 0xb8f3ff, 0.82, 2.2, false);
            }
          } else {
            if (existing && existing.id === src.id) continue;
            if (!existing) {
              const ley = this.getLeylineAt(r, c);
              if (ley) {
                const lc = LEYLINES[ley.kind].color;
                drawTile(r, c, lc, 0.28, lc, 0.92, 2.6, true);
              } else {
                drawTile(r, c, 0x45d2ff, 0.16, 0x9ef0ff, 0.62, 1.8, true);
              }
            } else if (existing.type === src.type && existing.level < MAX_PLANT_LEVEL) {
              drawTile(r, c, 0xffd54f, 0.32, 0xfff59d, 0.92, 2.6, false);
            } else {
              drawTile(r, c, 0x90d8ff, 0.14, 0xd4f4ff, 0.48, 1.6, false);
            }
          }
        }
      }
      return;
    }

    if (this.shovelSelected) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (occ[r][c]) {
            drawTile(r, c, 0xff4c4c, 0.22, 0xff8a80, 0.82, 2.2, false);
          }
        }
      }
    }
  }

  private updateHoverVisual(): void {
    this.updatePlacementGuide();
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
    // All 9 Botanical Spirit PNGs are normalized to 256x256 with matching proportions
    const targetH = id === 'wall' ? 98 : id === 'lotus' ? 94 : 96;
    return targetH / Math.max(1, tex.height);
  }

  private getEnemyScale(id: EnemyId): number {
    const tex = this.textures[id];
    // Clean RPG visual size tiers across normalized 256x256 Yokai sprites
    const targetH =
      id === 'boss'
        ? 154
        : id === 'tanuki'
          ? 116
          : id === 'beetle'
            ? 106
            : id === 'kitsune'
              ? 100
              : id === 'ghost'
                ? 96
                : id === 'kappa'
                  ? 92
                  : 86;
    return targetH / Math.max(1, tex.height);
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
        if (this.getBoonLevel('swift_deploy') > 0) {
          this.markBoonProc('swift_deploy');
          this.spawnOfudaSeal(pos.x, pos.y - 6, rowScale(row) * 1.25);
        }
        this.spawnRing(pos.x, pos.y - 18, 0xffd54f, 18, 3.2, 0.36);
        this.spawnBurst(pos.x, pos.y - 24, 0xffe57f, 14, 195);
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

    const shadow = new Sprite(this.vfxTex.shadow_orb);
    shadow.anchor.set(0.5);
    shadow.scale.set(sc);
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

    // Iron Aegis visible hexagonal golden-cyan shield barrier (toggled when card owned)
    const shieldSprite = new Sprite(this.vfxTex.aegis_shield);
    shieldSprite.anchor.set(0.5);
    shieldSprite.blendMode = 'add';
    shieldSprite.position.set(0, -40 * sc);
    shieldSprite.visible = false;
    container.addChild(shieldSprite);

    // Zero-rebuild GPU Sprite HP Bar (ZERO Graphics.clear/roundRect churn!)
    const hpBg = new Sprite(Texture.WHITE);
    hpBg.anchor.set(0.5);
    hpBg.width = 48;
    hpBg.height = 7;
    hpBg.tint = 0x2a1c12;
    hpBg.alpha = 0.78;
    hpBg.position.set(0, -106 * sc);
    hpBg.visible = false;
    container.addChild(hpBg);

    const hpFill = new Sprite(Texture.WHITE);
    hpFill.anchor.set(0, 0.5);
    hpFill.width = 44;
    hpFill.height = 4;
    hpFill.tint = 0x62d95c;
    hpFill.position.set(-22, -106 * sc);
    hpFill.visible = false;
    container.addChild(hpFill);

    // Sleek MOBA Signature Skill Charge Bar beneath each spirit's feet!
    const skillMax = def.skillCooldown ?? 0;
    const hasSkillBar = skillMax > 0;
    const skillBg = new Sprite(Texture.WHITE);
    skillBg.anchor.set(0.5);
    skillBg.width = 38;
    skillBg.height = 4.5;
    skillBg.tint = 0x161f2e;
    skillBg.alpha = 0.72;
    skillBg.position.set(0, 11 * sc);
    skillBg.visible = hasSkillBar;
    container.addChild(skillBg);

    const skillFill = new Sprite(Texture.WHITE);
    skillFill.anchor.set(0, 0.5);
    skillFill.width = 14;
    skillFill.height = 2.6;
    skillFill.tint = 0x4de8ff;
    skillFill.position.set(-18, 11 * sc);
    skillFill.visible = hasSkillBar;
    container.addChild(skillFill);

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
      skillTimer: skillMax > 0 ? skillMax * 0.55 : 0,
      skillMax,
      burstRemaining: 0,
      burstTimer: 0,
      shotCount: 0,
      recoil: 0.32,
      lungeX: 0,
      bobPhase: Math.random() * Math.PI * 2,
      fuseTimer: def.isExplosive ? 0.5 : 0,
      hitFlash: 0,
      hasteTimer: 0,
      hasteFxTimer: 0.4 + Math.random() * 1.1,
      stunTimer: 0,
      container,
      aura,
      shieldSprite,
      sprite,
      shadow,
      hpBg,
      hpFill,
      skillBg,
      skillFill,
      starText,
    });

    sound.playPlant();
    if (this.getBoonLevel('swift_deploy') > 0) {
      this.markBoonProc('swift_deploy');
      this.spawnOfudaSeal(pos.x, pos.y - 4, sc * 1.2);
    }
    this.spawnRing(pos.x, pos.y - 2, 0xc8ff9e, 14, 1.8, 0.25);
    this.spawnBurst(pos.x, pos.y - 10, 0x9bf075, 8, 135);
    this.announceLeylinePlacement(row, col);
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
    this.spawnBurst(pos.x, pos.y - 18, 0xd8c3a5, 8, 110);
    this.updateHoverVisual();
    this.emitHud();
  }

  private spawnEnemy(
    type: EnemyId,
    row?: number,
    hpMult = 1,
    opts?: { colF?: number; isMini?: boolean; forceMother?: boolean },
  ): void {
    const def = ENEMIES[type];
    const r = row ?? Math.floor(Math.random() * ROWS);
    const colF = opts?.colF ?? COLS + 0.55;
    const pos = gridToWorld(r + 0.56, colF);
    const sc = rowScale(r);

    const isMini = !!opts?.isMini;
    const isMother =
      !isMini &&
      type === 'slime' &&
      (opts?.forceMother || ((this.variant === 'endless' || this.levelId >= 3) && Math.random() < 0.34));
    const sizeMult = isMother ? 1.18 : isMini ? 0.68 : 1;

    const container = new Container();
    container.position.set(pos.x, pos.y + 8);
    container.zIndex = pos.y + 8;

    const shadow = new Sprite(this.vfxTex.shadow_orb);
    shadow.anchor.set(0.5);
    const swRatio = (def.isFlying ? 0.74 : type === 'boss' ? 1.46 : 1.0) * sizeMult;
    shadow.scale.set(swRatio * sc, (def.isFlying ? 0.72 : 1.05) * sc * sizeMult);
    shadow.alpha = def.isFlying ? 0.65 : 1;
    container.addChild(shadow);

    // 🟣 Slime Mẫu purple ground halo ring (hidden on normal enemies)
    const motherRing = new Sprite(this.vfxTex.slime_mother_ring);
    motherRing.anchor.set(0.5);
    motherRing.blendMode = 'add';
    motherRing.position.set(0, 2);
    motherRing.scale.set(sc);
    motherRing.visible = isMother;
    container.addChild(motherRing);

    const sprite = new Sprite(this.textures[type]);
    sprite.anchor.set(0.5, 0.92);
    sprite.scale.set(sc * this.getEnemyScale(type) * sizeMult);
    container.addChild(sprite);

    // Zero-cost when idle: crisp arcade additive-white impact silhouette flash!
    const flashSprite = new Sprite(this.textures[type]);
    flashSprite.anchor.set(0.5, 0.92);
    flashSprite.scale.set(sc * this.getEnemyScale(type) * sizeMult);
    flashSprite.blendMode = 'add';
    flashSprite.visible = false;
    container.addChild(flashSprite);

    // 🛡 Bọ Giáp Samurai Front Iron Shield Sprite (visible while frontShieldHp > 0!)
    const frontShieldHp = !isMini && def.frontShieldHp ? Math.round(def.frontShieldHp * hpMult) : 0;
    const frontShieldSprite = new Sprite(this.vfxTex.enemy_shield);
    frontShieldSprite.anchor.set(0.5);
    frontShieldSprite.position.set(-28 * sc, -36 * sc);
    frontShieldSprite.scale.set(sc * 0.95);
    frontShieldSprite.visible = frontShieldHp > 0;
    container.addChild(frontShieldSprite);

    // Determine Elemental Ward (🛡 Giáp Kháng Thường) on Elemental Trial stages (V4–V8, Wave 2+ ramp!) & Endless Wave 3+
    let hasWard = false;
    if (!isMini) {
      if (this.variant === 'campaign') {
        const lvl = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, this.levelId - 1))];
        if (lvl.elementalTrial && this.waveIndex >= 1) {
          const waveRamp = this.waveIndex === 1 ? 0.65 : 1.0;
          hasWard = def.isBoss || def.isArmored || Math.random() < (lvl.wardChance ?? 0.6) * waveRamp;
        }
      } else if (this.waveIndex >= 2) {
        const endlessChance = Math.min(0.68, (this.waveIndex - 1) * 0.14);
        hasWard = def.isBoss || def.isArmored || Math.random() < endlessChance;
      }
    }

    // Zero-rebuild GPU Sprite HP Bar with delayed white-drain trail + Ward/Aura badges!
    const hpBarWidth = type === 'boss' ? 82 : type === 'tanuki' ? 64 : isMini ? 38 : 54;
    const hpY = (type === 'boss' ? -160 : isMini ? -88 : isMother ? -136 : -122) * sc;
    const hpBg = new Sprite(Texture.WHITE);
    hpBg.anchor.set(0.5);
    hpBg.width = hpBarWidth;
    hpBg.height = 10.5;
    hpBg.tint = 0x221010;
    hpBg.alpha = 0.9;
    hpBg.position.set(0, hpY);
    hpBg.visible = type === 'boss' || hasWard;
    container.addChild(hpBg);

    const hpTrail = new Sprite(Texture.WHITE);
    hpTrail.anchor.set(0, 0.5);
    hpTrail.width = hpBarWidth - 3;
    hpTrail.height = 6.5;
    hpTrail.tint = 0xffffff;
    hpTrail.position.set(-hpBarWidth * 0.5 + 1.5, hpY);
    hpTrail.visible = false;
    container.addChild(hpTrail);

    const hpFill = new Sprite(Texture.WHITE);
    hpFill.anchor.set(0, 0.5);
    hpFill.width = hpBarWidth - 3;
    hpFill.height = 6.5;
    hpFill.tint = hasWard ? 0xa584ff : 0xff4949;
    hpFill.position.set(-hpBarWidth * 0.5 + 1.5, hpY);
    hpFill.visible = type === 'boss' || hasWard;
    container.addChild(hpFill);

    const wardIcon = new Sprite(this.vfxTex.aura_ward);
    wardIcon.anchor.set(0.5);
    wardIcon.scale.set(0.76);
    wardIcon.position.set(-hpBarWidth * 0.5 - 11, hpY);
    wardIcon.visible = hasWard;
    container.addChild(wardIcon);

    const auraIcon = new Sprite(this.vfxTex.aura_ice);
    auraIcon.anchor.set(0.5);
    auraIcon.scale.set(0.76);
    auraIcon.position.set(hpBarWidth * 0.5 + 11, hpY);
    auraIcon.visible = false;
    container.addChild(auraIcon);

    const maxHp = isMini
      ? Math.round(44 * hpMult)
      : Math.round(def.hp * hpMult * (isMother ? 1.32 : 1));
    this.entityLayer.addChild(container);
    this.enemies.push({
      id: this.nextId++,
      type,
      row: r,
      colF,
      hp: maxHp,
      maxHp,
      trailHp: maxHp,
      trailDelay: 0,
      lastDrawnHp: -1,
      hpBarWidth,
      hpBarY: hpY,
      hpShake: 0,
      hpTrailCrit: 0,
      speed: isMini ? 0.54 : def.speed,
      damage: isMini ? 16 : def.damage,
      knockbackVel: 0,
      hitTilt: 0,
      hitSquash: 0,
      slowTimer: 0,
      slowFactor: 1,
      freezeTimer: 0,
      blossomTimer: 0,
      voltTimer: 0,
      shredTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      burnTickTimer: 0.45,
      burnFxTimer: 0,
      thornsFxTimer: 0,
      hasWard,
      wardBrokenTimer: 0,
      hitFlash: 0,
      attacking: false,
      walkPhase: Math.random() * Math.PI * 2,
      slamTimer: def.isBoss ? 7.5 : 0,
      supportTimer: def.isSupport ? 4.2 : 0,
      hasteTimer: 0,
      isMother,
      isMini,
      frontShieldHp,
      hasVaulted: false,
      vaultTimer: 0,
      vaultStartCol: colF,
      vaultEndCol: colF,
      groundedTimer: 0,
      hasBlinked: false,
      blinkLockAnnounced: false,
      bombTimer: def.canBombard ? 3.2 + Math.random() * 1.4 : 0,
      bombWindup: 0,
      bossPhase: 0,
      container,
      sprite,
      flashSprite,
      shadow,
      motherRing,
      frontShieldSprite,
      hpBg,
      hpTrail,
      hpFill,
      wardIcon,
      auraIcon,
    });
  }

  private spawnSunOrb(x: number, y: number, targetY: number, value: number, popped = false): void {
    const container = new Container();
    const gsLv = this.getBoonLevel('golden_sun');

    // 5 GPU-batched pre-baked Sprite layers (ZERO Graphics rebuild overhead!)
    const halo = new Sprite(this.vfxTex.sun_halo);
    halo.anchor.set(0.5);
    halo.blendMode = 'add';
    if (gsLv > 0) halo.tint = 0xffe45e;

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
    const bonus = gsLv === 3 ? 18 : gsLv === 2 ? 10 : gsLv === 1 ? 5 : 0;
    const total = orb.value + bonus;
    this.sun += total;
    this.sunCollected += total;
    this.gainSpirit(3);
    sound.playSun();
    this.spawnHitStar(orb.x, orb.y, 0xfff08a, gsLv > 0 ? 24 : 16);
    this.spawnRing(orb.x, orb.y, gsLv > 0 ? 0xffd54f : 0xffe46b, gsLv > 0 ? 15 : 12, gsLv > 0 ? 2.8 : 2.2, 0.24);
    this.spawnImpactSparks(orb.x, orb.y, 0xffe87d, gsLv > 0 ? 6 : 3, 165);
    if (gsLv > 0) {
      this.markBoonProc('golden_sun');
      this.spawnFloatingText(orb.x + 14, orb.y - 34, `+${total}☀`, 0xffe04d, 0.8);
    } else {
      this.spawnFloatingText(orb.x + 14, orb.y - 34, `+${total}☀`, 0xffe566, 0.74);
    }
    this.emitHud();
  }

  private triggerBambooThrust(plant: PlantEntity): void {
    const def = PLANTS.bamboo;
    const ley = this.getLeylineAt(plant.row, plant.col);
    const onFlame = ley?.kind === 'flame';
    const isEcho = ley?.kind === 'echo' && Math.random() < 0.35;
    const baseDmg = Math.round((def.damage ?? 46) * (1 + (plant.level - 1) * 0.55) * (onFlame ? 1.2 : 1));
    const dmg = isEcho ? Math.round(baseDmg * 1.65) : baseDmg;
    const range = (def.meleeRange ?? 2.25) + (plant.level - 1) * 0.2;
    const sc = rowScale(plant.row);
    const pos = getCellCenter(plant.row, plant.col);

    const slash = this.acquireFxSprite('spear_wave', onFlame ? 0xff9a44 : isEcho ? 0xffe45e : 0xffffff, true);
    slash.position.set(pos.x + 68 * sc, pos.y - 34 * sc);
    slash.scale.set(sc * (isEcho ? 1.22 : 1));
    this.particles.push({
      x: pos.x + 68 * sc,
      y: pos.y - 34 * sc,
      vx: 360,
      vy: 0,
      gravity: 0,
      drag: 6,
      life: 0.16,
      maxLife: 0.16,
      baseScale: sc * (isEcho ? 1.25 : 1.1),
      expandScale: 0,
      isRing: false,
      sprite: slash,
    });
    if (isEcho) {
      this.spawnRing(pos.x + 36 * sc, pos.y - 32 * sc, 0xffd54f, 12, 2.4, 0.2);
    }

    plant.lungeX = 28 * sc;
    plant.recoil = 0.32;
    sound.playSpear();

    let hitAny = false;
    const laneEnemies = this.enemiesByRow[plant.row];
    const hitElem: ElementKind = onFlame ? 'fire' : 'pierce';
    const sparkColor = onFlame ? 0xff9a44 : isEcho ? 0xffe45e : 0xb9ff7a;
    for (let i = 0; i < laneEnemies.length; i++) {
      const e = laneEnemies[i];
      if (e.colF >= plant.col - 0.1 && e.colF <= plant.col + range + 0.45) {
        // 👻 Airborne phasing Ma Lồng Đèn dodges low melee bamboo slashes until grounded by Ice/Volt/Blossom/Fire!
        if (ENEMIES[e.type].canPhase && e.groundedTimer <= 0 && !onFlame) {
          const ep = gridToWorld(e.row + 0.4, e.colF);
          this.spawnFloatingText(ep.x, ep.y - 86, '💨 BAY CAO!', 0xd8b4fe, 0.78);
          continue;
        }
        hitAny = true;
        this.damageEnemy(e, dmg, hitElem, def.knockback ?? 0.24, true);
        const ep = gridToWorld(e.row + 0.4, e.colF);
        this.spawnHitStar(ep.x - 6, ep.y - 34, sparkColor, isEcho ? 30 : 24);
        this.spawnImpactSparks(ep.x, ep.y - 34, sparkColor, isEcho ? 7 : 5, 280, 0);
      }
    }
    if (hitAny) {
      this.screenShake = Math.max(this.screenShake, isEcho ? 4.5 : 3.2);
    }
  }

  private triggerLotusPulse(plant: PlantEntity): void {
    const def = PLANTS.lotus;
    const heal = Math.round((def.healAmount ?? 36) * (1 + (plant.level - 1) * 0.45));
    const pos = getCellCenter(plant.row, plant.col);

    sound.playHeal();
    plant.recoil = 0.25;
    this.spawnRing(pos.x, pos.y - 16, 0xffe57f, 22, 4.8, 0.52);
    this.spawnBurst(pos.x, pos.y - 26, 0xffd54f, 6, 105);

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

  private pickBacklineBombTarget(preferRow: number): PlantEntity | null {
    if (this.plants.length === 0) return null;
    // Prefer backline non-Wall plants (col <= 4) on the same lane first, then any backline plant!
    const sameLane = this.plants.filter((p) => p.row === preferRow && p.type !== 'wall' && p.col <= 4);
    if (sameLane.length > 0) {
      sameLane.sort((a, b) => a.col - b.col);
      return sameLane[0];
    }
    const anyBackline = this.plants.filter((p) => p.type !== 'wall' && p.col <= 4);
    if (anyBackline.length > 0) {
      return anyBackline[Math.floor(Math.random() * anyBackline.length)];
    }
    return this.plants[Math.floor(Math.random() * this.plants.length)];
  }

  private triggerBossSlam(boss: EnemyEntity): void {
    const pos = gridToWorld(boss.row + 0.56, boss.colF);
    sound.playBossSlam();
    this.screenShake = 15;
    this.spawnRing(pos.x, pos.y - 10, 0xff5252, 26, 5.2, 0.45);
    this.spawnBurst(pos.x, pos.y - 12, 0xff8a65, 14, 240);
    this.callbacks.onBanner('👹 Boss Bí Ngô dậm đất!', 1400);

    for (const p of this.plants) {
      if (Math.abs(p.row - boss.row) <= 1 && Math.abs(p.col - boss.colF) <= 2.3) {
        p.stunTimer = Math.max(p.stunTimer, 1.8);
      }
    }

    const lanes = [boss.row - 1, boss.row + 1].filter((r) => r >= 0 && r < ROWS);
    for (const r of lanes) {
      this.spawnEnemy('slime', r, 0.85, { colF: Math.min(COLS - 0.2, boss.colF + 0.35), isMini: true });
    }
  }

  private triggerBossPhaseBurst(boss: EnemyEntity): void {
    const pos = gridToWorld(boss.row + 0.56, boss.colF);
    const sc = rowScale(boss.row);
    sound.playBossSlam();
    this.screenShake = 17;
    this.spawnRing(pos.x, pos.y - 24, 0xff4518, 28, 5.8, 0.48);
    this.spawnBurst(pos.x, pos.y - 32, 0xff914d, 16, 260);
    this.callbacks.onBanner(
      boss.bossPhase === 1
        ? '👹 BOSS CUỒNG NỘ (65% HP): Ném Cầu Lửa Bí Ngô — Né vòng đỏ!'
        : '🔥 BOSS BÙNG NỔ (30% HP): Triệu hồi & Cầu Lửa Tuyến Sau!',
      2000,
    );

    const lanes = [boss.row - 1, boss.row + 1].filter((r) => r >= 0 && r < ROWS);
    for (const r of lanes) {
      this.spawnEnemy('slime', r, 1.0, { colF: Math.min(COLS - 0.2, boss.colF - 0.15), isMini: true });
    }

    const target = this.pickBacklineBombTarget(boss.row);
    if (target) {
      this.spawnEnemyProjectile('pumpkin', pos.x - 14, pos.y - 76 * sc, target.row, target.col, 95, 1.2);
    }
  }

  private triggerKitsunePulse(kitsune: EnemyEntity): void {
    const pos = gridToWorld(kitsune.row + 0.56, kitsune.colF);
    this.spawnRing(pos.x, pos.y - 34, 0x66e8ff, 18, 4.2, 0.36);
    this.spawnRing(pos.x, pos.y - 34, 0xc77dff, 14, 3.3, 0.3);
    this.spawnImpactSparks(pos.x, pos.y - 36, 0x88f3ff, 6, 180, 0);
    let buffed = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const ally = this.enemies[i];
      if (ally.hp <= 0) continue;
      if (Math.abs(ally.row - kitsune.row) <= 1 && Math.abs(ally.colF - kitsune.colF) <= 2.1) {
        ally.hasteTimer = Math.max(ally.hasteTimer, 2.4);
        ally.hp = Math.min(ally.maxHp, ally.hp + 32);
        buffed++;
      }
    }
    if (buffed > 0) {
      this.spawnFloatingText(pos.x, pos.y - 84, `🦊 HỒ HỎA ×${buffed}`, 0x88f3ff);
    }
  }

  private spawnProjectile(plant: PlantEntity, isSecondBurst = false, yOffsetBias = 0, isTwinExtra = false): void {
    const def = PLANTS[plant.type];
    const kind: ProjectileEntity['kind'] =
      plant.type === 'ice' ? 'ice' : plant.type === 'wasabi' ? 'wasabi' : plant.type === 'mortar' ? 'mortar' : 'pea';
    const isIce = kind === 'ice';
    const dmgScale = 1 + (plant.level - 1) * 0.55;
    let damage = Math.round((def.damage ?? 28) * dmgScale * (isTwinExtra ? 0.85 : 1));

    const colF = plant.col + (isTwinExtra ? 0.94 : 0.82);
    const sc = rowScale(plant.row);
    const pos = gridToWorld(plant.row + 0.42, colF);
    const lvScale = 1 + (plant.level - 1) * 0.16;

    if (kind === 'mortar') {
      const sprite = this.acquireFxSprite('proj_mortar', 0xffffff, false);
      sprite.scale.set(lvScale * sc);
      sprite.position.set(pos.x, pos.y - 54 * sc);

      const shadow = this.acquireFxSprite('shadow_orb', 0xffffff, false, this.shadowLayer);
      shadow.scale.set(0.42 * sc);
      shadow.position.set(pos.x, pos.y + 8);

      let target: EnemyEntity | null = null;
      const laneEnemies = this.enemiesByRow[plant.row];
      for (let i = 0; i < laneEnemies.length; i++) {
        const e = laneEnemies[i];
        if (e.colF > plant.col + 0.4 && (!target || e.colF < target.colF)) {
          target = e;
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
      this.screenShake = Math.max(this.screenShake, 2.2);
      this.spawnRing(pos.x, pos.y - 54 * sc, 0xffd0e0, 8, 2.4, 0.22);
      this.spawnBurst(pos.x, pos.y - 54 * sc, 0xffa6c4, 4, 130);
      sound.playShoot('mortar');
      return;
    }

    // Flame Enchant Card OR Flame Leyline Tile (🔥 Ô Hỏa Mạch): infuses shots with blazing Fire!
    plant.shotCount++;
    const ley = this.getLeylineAt(plant.row, plant.col);
    const onFlameLeyline = ley?.kind === 'flame';
    const flameLv = this.getBoonLevel('flame_enchant');
    const flameEvery = flameLv === 3 ? 2 : flameLv === 2 ? 3 : flameLv === 1 ? 4 : 0;
    const isCardFire = !isIce && flameEvery > 0 && plant.shotCount % flameEvery === 0;
    const isFire = !isIce && (isCardFire || onFlameLeyline);
    if (isCardFire) {
      const fMult = flameLv === 3 ? 1.95 : flameLv === 2 ? 1.65 : 1.4;
      damage = Math.round(damage * fMult);
      this.markBoonProc('flame_enchant');
    }
    if (onFlameLeyline) {
      damage = Math.round(damage * 1.2);
    }

    // Pierce Wind Card: Matcha & Wasabi projectiles pierce extra enemies in the same lane!
    const pierceLv = this.getBoonLevel('pierce_wind');
    const pierceLeft = !isIce && pierceLv > 0 ? pierceLv : 0;

    const texKey = isFire ? 'proj_fire' : isIce ? 'proj_ice' : kind === 'wasabi' ? 'proj_wasabi' : 'proj_pea';
    const sprite = this.acquireFxSprite(texKey, isTwinExtra ? 0xfff5b0 : 0xffffff, false);
    sprite.scale.set(lvScale * (isTwinExtra ? 0.92 : 1));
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
      this.screenShake = Math.max(this.screenShake, kind === 'wasabi' ? 1.6 : 0.9);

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
        baseScale: isFire ? 1.25 : 1,
        expandScale: 0,
        isRing: false,
        sprite: muzzle,
      });
      this.spawnImpactSparks(pos.x + 8, pos.y - yOffset, glowColor, isFire ? 4 : 2, 180, 0);
      sound.playShoot(kind);

      // Twin Volleys Card: visibly fires a gleaming parallel twin arrow/crystal/bolt + golden twin flash!
      const twinLv = this.getBoonLevel('twin_volleys');
      const twinChance = twinLv === 3 ? 0.9 : twinLv === 2 ? 0.55 : twinLv === 1 ? 0.3 : 0;
      if (twinChance > 0 && Math.random() < twinChance) {
        this.markBoonProc('twin_volleys');
        this.spawnRing(pos.x + 8, pos.y - yOffset - 8 * sc, 0xffe875, 7, 2.0, 0.15);
        this.spawnProjectile(plant, isSecondBurst, -15 * sc, true);
      }

      // Echo Leyline Tile (⭐ Ô Song Ảnh): 35% chance for a gleaming golden Echo extra shot!
      if (ley?.kind === 'echo' && Math.random() < 0.35) {
        this.spawnRing(pos.x + 8, pos.y - yOffset + 6 * sc, 0xffd54f, 9, 2.2, 0.18);
        this.spawnProjectile(plant, isSecondBurst, 11 * sc, true);
      }
    }
  }

  private triggerChiliExplosion(plant: PlantEntity): void {
    const def = PLANTS.chili;
    const center = getCellCenter(plant.row, plant.col);
    sound.playExplosion();
    this.screenShake = 20;
    this.triggerHitstop(0.045);
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.34);

    this.spawnHitStar(center.x, center.y - 30, 0xfff08a, 54);
    this.spawnRing(center.x, center.y - 26, 0xfff5c0, 22, 6.8, 0.36);
    this.spawnRing(center.x, center.y - 26, 0xffd166, 28, 6.2, 0.44);
    this.spawnRing(center.x, center.y - 26, 0xff542e, 18, 5.2, 0.34);
    this.spawnImpactSparks(center.x, center.y - 30, 0xffd166, 12, 420);
    this.spawnBurst(center.x, center.y - 30, 0xff542e, 18, 320);

    for (const enemy of this.enemies) {
      if (Math.abs(enemy.row - plant.row) <= 1 && Math.abs(enemy.colF - (plant.col + 0.5)) <= 1.95) {
        this.damageEnemy(enemy, def.damage ?? 500, 'fire', 0.65, true);
      }
    }

    // Brand-style Volcanic Lava Zone left burning on the ground for 4.5s!
    const lavaSp = this.acquireFxSprite('lava_zone', 0xffffff, true, this.shadowLayer);
    const lsc = rowScale(plant.row);
    lavaSp.position.set(center.x, center.y + 4);
    lavaSp.scale.set(1.45 * lsc);
    this.lavaZones.push({
      row: plant.row,
      colF: plant.col + 0.5,
      life: 4.5,
      maxLife: 4.5,
      tickTimer: 0.25,
      dps: 60,
      sprite: lavaSp,
    });
    this.spawnFloatingText(center.x, center.y - 96, '🌋 ĐỊA NGỤC HỎA TRẬN!', 0xff7043);

    const idx = this.plants.indexOf(plant);
    if (idx !== -1) {
      this.entityLayer.removeChild(plant.container);
      plant.container.destroy({ children: true });
      this.plants.splice(idx, 1);
    }
  }

  private damageEnemy(
    enemy: EnemyEntity,
    baseDmg: number,
    element: ElementKind,
    knockbackImpulse: number,
    bypassFrontShield = false,
  ): void {
    const def = ENEMIES[enemy.type];
    let dmg = baseDmg;

    const ep = gridToWorld(enemy.row + 0.48, enemy.colF);

    // Innate 10% base Crit (1.65x) + Crit Boon stacking (Lv.1: 32%/1.85x, Lv.2: 48%/2.15x, Lv.3: 66%/2.5x + 4% Spirit)
    // ZERO hitstop on regular crits so late-game stays silky 60 FPS!
    const critLv = this.getBoonLevel('crit');
    const critChance = critLv === 3 ? 0.66 : critLv === 2 ? 0.48 : critLv === 1 ? 0.32 : 0.1;
    const isCrit = Math.random() < critChance;
    if (isCrit) {
      if (critLv > 0) this.markBoonProc('crit');
      const critMult = critLv === 3 ? 2.5 : critLv === 2 ? 2.15 : critLv === 1 ? 1.85 : 1.65;
      dmg = Math.round(dmg * critMult);
      if (critLv === 3) this.gainSpirit(4);
      sound.playCritHit();
      this.screenShake = Math.max(this.screenShake, critLv >= 2 ? 5.2 : 3.8);
      this.spawnCritSlash(ep.x, ep.y - 34, critLv >= 2 ? 1.32 : 1.08);
      this.spawnHitStar(ep.x, ep.y - 34, 0xffffff, 26);
      this.spawnHitStar(ep.x, ep.y - 34, 0xffe84d, 36);
      this.spawnRing(ep.x, ep.y - 34, 0xffe45e, 14, 3.6, 0.24);
      this.spawnImpactSparks(ep.x + 6, ep.y - 34, 0xffe84d, 6, 340, 0);
    }

    // ===== ELEMENTAL REACTIONS 2.0 (6 Bidirectional Anime Combos!) =====
    let triggeredReaction = false;
    const hasIce = enemy.slowTimer > 0;
    const hasFire = enemy.burnTimer > 0;
    const hasVolt = enemy.voltTimer > 0;
    const hasBlossom = enemy.blossomTimer > 0;

    if ((element === 'fire' && hasIce) || (element === 'ice' && hasFire)) {
      // 1) 🔥 TAN CHẢY! (Băng ↔ Lửa — 2 chiều, 2.15× ST + nổ hơi nóng!)
      triggeredReaction = true;
      dmg = Math.round(dmg * 2.15);
      enemy.slowTimer = 0;
      enemy.slowFactor = 1;
      enemy.burnTimer = 0;
      sound.playReaction('melt');
      this.gainSpirit(14);
      this.screenShake = Math.max(this.screenShake, 9.5);
      this.spawnHitStar(ep.x, ep.y - 32, 0xffae42, 42);
      this.spawnRing(ep.x, ep.y - 30, 0xfff3d0, 14, 4.6, 0.28);
      this.spawnRing(ep.x, ep.y - 30, 0xff7b29, 20, 4.4, 0.36);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0xffae42, 9, 340);
      this.spawnFloatingText(ep.x, ep.y - 106, '🔥 TAN CHẢY!', 0xff914d);
    } else if (element === 'pierce' && hasIce) {
      // 2) ❄️ VỠ BĂNG! (Băng + Măng Trúc/Phong — 1.55× ST + Đóng băng 1.7s + nổ mảnh băng 65% ST!)
      triggeredReaction = true;
      enemy.slowTimer = 0;
      enemy.freezeTimer = Math.max(enemy.freezeTimer, 1.7);
      dmg = Math.round(dmg * 1.55);
      const aoeDmg = Math.max(38, Math.round(dmg * 0.65));
      sound.playReaction('shatter');
      this.gainSpirit(14);
      this.screenShake = Math.max(this.screenShake, 8.5);
      this.spawnHitStar(ep.x, ep.y - 32, 0x9ef6ff, 40);
      this.spawnFrostSnowflake(ep.x, ep.y - 32, 1.4);
      this.spawnIceShards(ep.x, ep.y - 32, 6);
      this.spawnRing(ep.x, ep.y - 30, 0x70ecff, 18, 4.2, 0.35);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0x8ef4ff, 8, 340);
      this.spawnFloatingText(ep.x, ep.y - 106, '❄️ VỠ BĂNG!', 0x7beeff);
      for (const other of this.enemies) {
        if (other !== enemy && other.hp > 0 && Math.abs(other.row - enemy.row) <= 1 && Math.abs(other.colF - enemy.colF) <= 1.55) {
          other.hp -= aoeDmg;
          other.trailDelay = Math.max(other.trailDelay, 0.22);
          other.hitFlash = 0.14;
          other.hitSquash = Math.max(other.hitSquash, 0.65);
          other.slowTimer = Math.max(other.slowTimer, 2.6);
          other.slowFactor = 0.48;
          if (other.hasWard && other.wardBrokenTimer <= 0) {
            other.wardBrokenTimer = 6.5;
            other.shredTimer = Math.max(other.shredTimer, 6.5);
          }
        }
      }
    } else if ((element === 'wasabi' && hasIce) || (element === 'ice' && hasVolt)) {
      // 3) ⚡ SIÊU DẪN! (Băng ↔ Lôi Quất — 1.45× ST + giật sét lan 3 địch + Phá Giáp +35% ST 5.5s!)
      triggeredReaction = true;
      enemy.slowTimer = 0;
      enemy.voltTimer = 0;
      enemy.shredTimer = Math.max(enemy.shredTimer, 5.5);
      dmg = Math.round(dmg * 1.45);
      const chainDmg = Math.max(36, Math.round(dmg * 0.6));
      sound.playReaction('superconduct');
      this.gainSpirit(14);
      this.screenShake = Math.max(this.screenShake, 8);
      this.spawnHitStar(ep.x, ep.y - 32, 0xb8f3ff, 40);
      this.spawnRing(ep.x, ep.y - 30, 0x7beeff, 18, 4.4, 0.34);
      this.spawnRing(ep.x, ep.y - 30, 0xffe45e, 14, 3.8, 0.28);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0x9cf4ff, 8, 340);
      this.spawnFloatingText(ep.x, ep.y - 106, '⚡ SIÊU DẪN!', 0x9cf4ff);
      let chained = 0;
      for (const other of this.enemies) {
        if (
          other !== enemy &&
          other.hp > 0 &&
          chained < 3 &&
          Math.abs(other.row - enemy.row) <= 1 &&
          Math.abs(other.colF - enemy.colF) <= 2.2
        ) {
          chained++;
          other.hp -= chainDmg;
          other.shredTimer = Math.max(other.shredTimer, 5.5);
          if (other.hasWard && other.wardBrokenTimer <= 0) {
            other.wardBrokenTimer = 6.5;
          }
          other.trailDelay = Math.max(other.trailDelay, 0.24);
          other.hitFlash = 0.14;
          const op = gridToWorld(other.row + 0.48, other.colF);
          this.spawnLightningArc(ep.x, ep.y - 34, op.x, op.y - 34, 1.15);
        }
      }
    } else if ((element === 'wasabi' && hasFire) || (element === 'fire' && hasVolt)) {
      // 4) 💥 QUÁ TẢI! (Lửa ↔ Lôi Quất — 1.65× ST + nổ sấm lửa diện rộng 1.85 ô + hất văng mạnh!)
      triggeredReaction = true;
      enemy.burnTimer = 0;
      enemy.voltTimer = 0;
      dmg = Math.round(dmg * 1.65);
      const blastDmg = Math.max(55, Math.round(dmg * 1.05));
      sound.playReaction('overload');
      this.gainSpirit(16);
      this.screenShake = Math.max(this.screenShake, 11.5);
      this.spawnHitStar(ep.x, ep.y - 32, 0xffe066, 46);
      this.spawnRing(ep.x, ep.y - 30, 0xff5a2b, 22, 5.2, 0.38);
      this.spawnRing(ep.x, ep.y - 30, 0xffe45e, 16, 4.6, 0.3);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0xffb732, 10, 380);
      this.spawnFloatingText(ep.x, ep.y - 106, '💥 QUÁ TẢI!', 0xff6e40);
      for (const other of this.enemies) {
        if (other !== enemy && other.hp > 0 && Math.abs(other.row - enemy.row) <= 1 && Math.abs(other.colF - enemy.colF) <= 1.85) {
          other.hp -= blastDmg;
          other.trailDelay = Math.max(other.trailDelay, 0.26);
          other.hitFlash = 0.15;
          other.hitSquash = Math.max(other.hitSquash, 0.78);
          other.knockbackVel = Math.max(other.knockbackVel, 3.2 * (1 - ENEMIES[other.type].knockbackResist));
          if (other.hasWard && other.wardBrokenTimer <= 0) {
            other.wardBrokenTimer = 6.5;
            other.shredTimer = Math.max(other.shredTimer, 6.5);
          }
        }
      }
    } else if ((element === 'fire' && hasBlossom) || (element === 'blossom' && hasFire)) {
      // 5) 🌺 HỎA HOA! (Lửa ↔ Phấn Hoa — 1.6× ST + nổ lửa hồng + Thiêu Đốt DoT mạnh 38 ST/s!)
      triggeredReaction = true;
      enemy.blossomTimer = 0;
      enemy.burnTimer = Math.max(enemy.burnTimer, 4.2);
      enemy.burnDps = Math.max(enemy.burnDps, 38);
      dmg = Math.round(dmg * 1.6);
      const aoeDmg = Math.max(45, Math.round(dmg * 0.65));
      sound.playReaction('bloom_burn');
      this.gainSpirit(14);
      this.screenShake = Math.max(this.screenShake, 8.5);
      this.spawnHitStar(ep.x, ep.y - 32, 0xff80ab, 42);
      this.spawnRing(ep.x, ep.y - 30, 0xff5252, 18, 4.6, 0.34);
      this.spawnRing(ep.x, ep.y - 30, 0xff94ca, 22, 4.8, 0.4);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0xff8a65, 9, 320);
      this.spawnFloatingText(ep.x, ep.y - 106, '🌺 HỎA HOA!', 0xff6e99);
      for (const other of this.enemies) {
        if (other !== enemy && other.hp > 0 && Math.abs(other.row - enemy.row) <= 1 && Math.abs(other.colF - enemy.colF) <= 1.65) {
          other.hp -= aoeDmg;
          other.burnTimer = Math.max(other.burnTimer, 3.5);
          other.burnDps = Math.max(other.burnDps, 32);
          other.trailDelay = Math.max(other.trailDelay, 0.22);
          other.hitFlash = 0.14;
          if (other.hasWard && other.wardBrokenTimer <= 0) {
            other.wardBrokenTimer = 6.5;
            other.shredTimer = Math.max(other.shredTimer, 6.5);
          }
        }
      }
    } else if ((element === 'pea' || element === 'pierce' || element === 'wasabi') && hasBlossom) {
      // 6) 🌸 BÃO PHẤN HOA! (Phấn Hoa + Trà Xanh/Phong/Lôi — 1.4× ST + nổ xoáy 75% ST + đẩy lùi + lây ấn Phấn Hoa!)
      triggeredReaction = true;
      enemy.blossomTimer = 0;
      dmg = Math.round(dmg * 1.4);
      const aoeDmg = Math.max(46, Math.round(dmg * 0.75));
      sound.playReaction('vortex');
      this.gainSpirit(14);
      this.screenShake = Math.max(this.screenShake, 7.5);
      this.spawnHitStar(ep.x, ep.y - 32, 0xff94ca, 38);
      this.spawnRing(ep.x, ep.y - 30, 0xffe4f2, 16, 4.5, 0.28);
      this.spawnRing(ep.x, ep.y - 30, 0xff70b8, 22, 4.4, 0.38);
      this.spawnImpactSparks(ep.x, ep.y - 32, 0xff9ed2, 8, 300);
      this.spawnFloatingText(ep.x, ep.y - 106, '🌸 BÃO PHẤN HOA!', 0xff85c0);
      let spreadCount = 0;
      for (const other of this.enemies) {
        if (other !== enemy && other.hp > 0 && Math.abs(other.row - enemy.row) <= 1 && Math.abs(other.colF - enemy.colF) <= 1.7) {
          other.hp -= aoeDmg;
          other.trailDelay = Math.max(other.trailDelay, 0.22);
          other.hitFlash = 0.13;
          other.hitSquash = Math.max(other.hitSquash, 0.7);
          other.knockbackVel = Math.max(other.knockbackVel, 2.6 * (1 - ENEMIES[other.type].knockbackResist));
          if (spreadCount < 1 && other.blossomTimer <= 0) {
            other.blossomTimer = 4.6;
            spreadCount++;
          }
          if (other.hasWard && other.wardBrokenTimer <= 0) {
            other.wardBrokenTimer = 6.5;
            other.shredTimer = Math.max(other.shredTimer, 6.5);
          }
        }
      }
    }

    // ===== ELEMENTAL WARD (🛡 Giáp Kháng Thường) vs WARD BREAK (💔 VỠ GIÁP!) =====
    let isResisted = false;
    const wardActive = enemy.hasWard && enemy.wardBrokenTimer <= 0;
    if (wardActive) {
      if (triggeredReaction) {
        // Any Elemental Reaction SHATTERS the Elemental Ward for 6.8s!
        enemy.wardBrokenTimer = 6.8;
        enemy.shredTimer = Math.max(enemy.shredTimer, 6.8);
        dmg = Math.round(dmg * 1.45);
        sound.playReaction('ward_break');
        this.screenShake = Math.max(this.screenShake, 10.5);
        this.spawnRing(ep.x, ep.y - 36, 0xc77dff, 20, 5.2, 0.38);
        this.spawnRing(ep.x, ep.y - 36, 0xffe45e, 14, 4.4, 0.3);
        this.spawnImpactSparks(ep.x, ep.y - 36, 0xd8a8ff, 8, 350);
        this.spawnFloatingText(ep.x, ep.y - 126, '💔 VỠ GIÁP!', 0xffd54f, 0.94);
      } else {
        // Plain non-reaction attacks are heavily resisted (42% dmg!) — encouraging real combos!
        dmg = Math.max(4, Math.round(dmg * 0.42));
        isResisted = true;
        this.spawnRing(ep.x - 6, ep.y - 34, 0xb388ff, 10, 1.8, 0.14);
      }
    } else if (enemy.shredTimer > 0 || enemy.wardBrokenTimer > 0) {
      // Armor-shredded / Ward-broken enemies melt 35% faster from ALL sources!
      dmg = Math.round(dmg * 1.35);
    }

    // ===== 🪲 BỌ GIÁP SAMURAI FRONT IRON SHIELD (Deflects 55% straight shots; bypassed by Mortar/Bamboo/Chili/Skills!) =====
    if (enemy.frontShieldHp > 0) {
      if (triggeredReaction) {
        enemy.frontShieldHp = 0;
        enemy.frontShieldSprite.visible = false;
        this.spawnRing(ep.x - 16, ep.y - 34, 0xffd54f, 16, 4.2, 0.34);
        this.spawnImpactSparks(ep.x - 16, ep.y - 34, 0xffe46b, 8, 340);
        this.spawnFloatingText(ep.x, ep.y - 118, '💥 VỠ KHIÊN!', 0xffd54f, 0.9);
        sound.playReaction('ward_break');
      } else if (bypassFrontShield) {
        // Lobbed Mortar, Bamboo Pierce, Chili, and MOBA skills deal 100% direct HP damage AND crack the shield!
        enemy.frontShieldHp = Math.max(0, enemy.frontShieldHp - Math.round(baseDmg * 0.75));
        if (enemy.frontShieldHp <= 0) {
          enemy.frontShieldSprite.visible = false;
          this.spawnRing(ep.x - 16, ep.y - 34, 0xffd54f, 16, 4.0, 0.32);
          this.spawnImpactSparks(ep.x - 16, ep.y - 34, 0xffe46b, 8, 320);
          this.spawnFloatingText(ep.x, ep.y - 118, '💥 VỠ KHIÊN!', 0xffd54f, 0.9);
          sound.playReaction('ward_break');
        }
      } else {
        // Straight projectile hits front iron shield — reduced to 45% until broken!
        dmg = Math.max(4, Math.round(dmg * 0.45));
        isResisted = true;
        enemy.frontShieldHp = Math.max(0, enemy.frontShieldHp - baseDmg);
        this.spawnRing(ep.x - 22, ep.y - 34, 0xffe48f, 10, 2.0, 0.16);
        this.spawnImpactSparks(ep.x - 22, ep.y - 34, 0xfff0a0, 4, 240, Math.PI * 0.92);
        if (enemy.frontShieldHp <= 0) {
          enemy.frontShieldSprite.visible = false;
          this.spawnRing(ep.x - 16, ep.y - 34, 0xffd54f, 16, 4.0, 0.32);
          this.spawnImpactSparks(ep.x - 16, ep.y - 34, 0xffe46b, 8, 320);
          this.spawnFloatingText(ep.x, ep.y - 118, '💥 VỠ KHIÊN!', 0xffd54f, 0.9);
          sound.playReaction('ward_break');
        }
      }
    }

    // ===== 👻 MA LỒNG ĐÈN ETHEREAL GROUNDING (Ice / Volt / Blossom / Fire reveals & grounds Ghost!) =====
    if (def.canPhase) {
      if (
        enemy.groundedTimer <= 0 &&
        (element === 'ice' || element === 'wasabi' || element === 'blossom' || element === 'fire' || triggeredReaction)
      ) {
        enemy.groundedTimer = 4.6;
        this.spawnRing(ep.x, ep.y - 34, 0x70ecff, 16, 3.6, 0.3);
        this.spawnFloatingText(ep.x, ep.y - 114, '⚡ LỘ NGUYÊN HÌNH!', 0x80f0ff, 0.86);
      }
      if (enemy.groundedTimer > 0) {
        dmg = Math.round(dmg * 1.25);
      }
    }

    // ===== 🥁 TANUKI TRỐNG TAIKO WINDUP INTERRUPT (Freeze, strong knockback, or Volt/Ice/Wind reaction!) =====
    if (
      enemy.bombWindup > 0 &&
      (enemy.freezeTimer > 0 || knockbackImpulse >= 0.25 || (triggeredReaction && (element === 'wasabi' || element === 'ice' || element === 'pierce')))
    ) {
      enemy.bombWindup = 0;
      enemy.bombTimer = 5.5;
      enemy.freezeTimer = Math.max(enemy.freezeTimer, 0.55);
      this.spawnRing(ep.x, ep.y - 34, 0xffe45e, 16, 3.4, 0.28);
      this.spawnFloatingText(ep.x, ep.y - 112, '⚡ NGẮT TRỐNG!', 0xffe066, 0.88);
    }

    enemy.hp -= dmg;
    const isHeavy = isCrit || triggeredReaction || dmg >= enemy.maxHp * 0.16;
    enemy.trailDelay = Math.max(enemy.trailDelay, isCrit || triggeredReaction ? 0.32 : 0.16);
    if (isHeavy) {
      enemy.hpShake = Math.max(enemy.hpShake, isCrit || triggeredReaction ? 0.26 : 0.15);
      enemy.hpTrailCrit = Math.max(enemy.hpTrailCrit, isCrit || triggeredReaction ? 0.44 : 0.24);
    }

    // Crisp per-hit damage number popping cleanly ABOVE enemy HP bar
    const numY = ep.y - (def.isBoss ? 146 : 102) - (isCrit ? 10 : 0);
    this.spawnDamageNumber(ep.x, numY, dmg, element, isCrit, triggeredReaction, isResisted);

    enemy.hitFlash = isCrit || triggeredReaction ? 0.16 : isResisted ? 0.06 : 0.11;
    const impactWeight = triggeredReaction || element === 'fire' ? 1.0 : isCrit || element === 'blossom' || element === 'pierce' ? 0.85 : isResisted ? 0.3 : 0.56;
    enemy.hitSquash = Math.max(enemy.hitSquash, impactWeight * (1 - def.knockbackResist * 0.35));
    const effectiveImpulse = knockbackImpulse * (1 - def.knockbackResist) * (isResisted ? 0.55 : 1);
    enemy.knockbackVel = Math.max(enemy.knockbackVel, effectiveImpulse * 5.8);
    enemy.hitTilt = (isCrit ? 0.3 : isResisted ? 0.12 : 0.23) * (1 - def.knockbackResist * 0.42);
    if (!def.isFlying && effectiveImpulse > 0.08) {
      this.spawnDustPuff(ep.x - 10, ep.y + 6, isCrit || triggeredReaction ? 3 : 2);
    }

    // Apply Elemental Auras when not consumed by a reaction
    if (!triggeredReaction) {
      if (element === 'ice') {
        enemy.slowTimer = Math.max(enemy.slowTimer, PLANTS.ice.slowDuration ?? 4.2);
        enemy.slowFactor = PLANTS.ice.slowFactor ?? 0.45;
      } else if (element === 'blossom') {
        enemy.blossomTimer = Math.max(enemy.blossomTimer, 5.2);
      } else if (element === 'fire') {
        enemy.burnTimer = Math.max(enemy.burnTimer, 3.2);
        enemy.burnDps = Math.max(enemy.burnDps, 24);
      } else if (element === 'wasabi') {
        enemy.voltTimer = Math.max(enemy.voltTimer, 4.2);
      }
    }

    // ===== 🦊 HỒ LY ẢO ẢNH LANE BLINK (At <=55% HP blinks to adjacent lane unless Chilled/Frozen!) =====
    if (def.canBlink && !enemy.hasBlinked && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.55) {
      if (enemy.freezeTimer > 0 || enemy.slowTimer > 0) {
        if (!enemy.blinkLockAnnounced) {
          enemy.blinkLockAnnounced = true;
          this.spawnFloatingText(ep.x, ep.y - 114, '❄️ KHÓA ẢO ẢNH!', 0x7beeff, 0.84);
        }
      } else {
        enemy.hasBlinked = true;
        const candidates = [enemy.row - 1, enemy.row + 1].filter((r) => r >= 0 && r < ROWS);
        if (candidates.length > 0) {
          const nextRow = candidates[Math.floor(Math.random() * candidates.length)];
          this.spawnRing(ep.x, ep.y - 30, 0x66e8ff, 18, 3.8, 0.34);
          this.spawnBurst(ep.x, ep.y - 30, 0xc77dff, 8, 170);
          enemy.row = nextRow;
          const np = gridToWorld(nextRow + 0.56, enemy.colF);
          this.spawnRing(np.x, np.y - 30, 0xc77dff, 18, 3.8, 0.34);
          this.spawnFloatingText(np.x, np.y - 96, '🦊 ẢO ẢNH!', 0x88f3ff, 0.9);
          sound.playSwap();
        }
      }
    }

    // ===== 👹 BOSS BÍ NGÔ ONI 2-PHASE ENRAGE (65% & 30% HP: Mini Slimes + Pumpkin Fireball!) =====
    if (def.isBoss && enemy.hp > 0) {
      if (
        (enemy.bossPhase === 0 && enemy.hp <= enemy.maxHp * 0.65) ||
        (enemy.bossPhase === 1 && enemy.hp <= enemy.maxHp * 0.3)
      ) {
        enemy.bossPhase++;
        this.triggerBossPhaseBurst(enemy);
      }
    }
  }

  private spawnCritSlash(x: number, y: number, scale = 1): void {
    if (this.particles.length >= this.getParticleCap()) return;
    const sp = this.acquireFxSprite('crit_slash', 0xffffff, true);
    sp.position.set(x, y);
    sp.rotation = (Math.random() - 0.5) * 0.45;
    sp.scale.set(scale);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: 0.18,
      maxLife: 0.18,
      baseScale: scale,
      expandScale: 0.65,
      isRing: true,
      sprite: sp,
    });
  }

  private spawnWindSlash(x: number, y: number, scale = 1.1): void {
    if (this.particles.length >= this.getParticleCap()) return;
    const sp = this.acquireFxSprite('wind_slash', 0x7effc0, true);
    sp.position.set(x, y);
    sp.scale.set(scale);
    this.particles.push({
      x,
      y,
      vx: 190,
      vy: 0,
      gravity: 0,
      drag: 8,
      life: 0.2,
      maxLife: 0.2,
      baseScale: scale,
      expandScale: 0.75,
      isRing: true,
      sprite: sp,
    });
  }

  private spawnFrostSnowflake(x: number, y: number, scale = 1.6): void {
    if (this.particles.length >= this.getParticleCap()) return;
    const sp = this.acquireFxSprite('snowflake', 0x8ef4ff, true);
    sp.position.set(x, y);
    sp.rotation = Math.random() * Math.PI;
    sp.scale.set(scale * 0.6);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      rotSpeed: 4.5,
      life: 0.42,
      maxLife: 0.42,
      baseScale: scale * 0.6,
      expandScale: 1.55,
      isRing: true,
      sprite: sp,
    });
  }

  private spawnLightningArc(x1: number, y1: number, x2: number, y2: number, thickness = 1.0): void {
    if (this.particles.length >= this.getParticleCap()) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.max(24, Math.hypot(dx, dy));
    const sp = this.acquireFxSprite('lightning_seg', 0xffffff, true);
    sp.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5);
    sp.rotation = Math.atan2(dy, dx);
    const sx = dist / 64;
    sp.scale.set(sx, thickness);
    this.particles.push({
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: 0.22,
      maxLife: 0.22,
      baseScale: sx,
      expandScale: 0,
      isRing: false,
      sprite: sp,
    });
  }

  private spawnHitStar(x: number, y: number, color: number, size: number): void {
    if (this.particles.length >= this.getParticleCap()) return;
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
    const budget = this.getParticleCap() - this.particles.length;
    if (budget <= 0) return;
    const actualCount = Math.min(budget, this.isMobile ? Math.max(1, Math.ceil(count * 0.55)) : count);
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
    if (this.particles.length >= this.getParticleCap()) return;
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
    const budget = this.getParticleCap() - this.particles.length;
    if (budget <= 0) return;
    const actualCount = Math.min(budget, this.isMobile ? Math.max(1, Math.ceil(count * 0.5)) : count);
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
  private spawnFloatingText(x: number, y: number, label: string, color: number, scale = 1.0): void {
    const maxTexts = this.isMobile ? 7 : 12;
    if (this.floatingTexts.length >= maxTexts) {
      const oldest = this.floatingTexts.shift();
      if (oldest) this.releaseFxSprite(oldest.sprite);
    }

    const key = `${label}|${color}`;
    let tex = this.textTexCache.get(key);
    if (!tex) {
      if (this.textTexCache.size >= 160) {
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
    sp.scale.set(1.32 * scale);
    this.floatingTexts.push({ x, y, vy: -58, life: 0.72, maxLife: 0.72, baseScale: scale, sprite: sp });
  }

  /** Pooled zero-allocation GPU BitmapText damage popup (crisp small normal vs punchy golden Crit vs muted Ward-resisted!) */
  private spawnDamageNumber(
    x: number,
    y: number,
    dmg: number,
    element: ElementKind,
    isCrit: boolean,
    isReaction = false,
    isResisted = false,
  ): void {
    const rounded = Math.max(1, Math.round(dmg));
    const maxDmgTexts = this.isMobile ? 16 : 30;
    if (this.damageNumbers.length >= maxDmgTexts) {
      const oldest = this.damageNumbers.shift();
      if (oldest) this.releaseDamageText(oldest);
    }

    const pool = isCrit ? this.dmgCritPool : this.dmgNormalPool;
    let bm = pool.pop();
    if (!bm) {
      bm = new BitmapText({
        text: '',
        style: {
          fontFamily: isCrit ? 'dmg_crit' : 'dmg_normal',
          fontSize: isCrit ? 26 : 18,
        },
      });
      bm.anchor.set(0.5);
    }

    bm.text = isCrit ? `⚡${rounded}!` : `${rounded}`;
    const tint = isResisted
      ? 0xb6bfd4
      : isCrit
        ? 0xffffff // dmg_crit font is already baked golden-orange!
        : element === 'ice'
          ? 0x9cf4ff
          : element === 'fire'
            ? 0xffa65c
            : element === 'blossom'
              ? 0xffa6d8
              : element === 'wasabi'
                ? 0xe8ff7a
                : element === 'pierce'
                  ? 0x94ffbe
                  : 0xffffff;
    bm.tint = tint;
    bm.alpha = isResisted ? 0.85 : 1;
    const baseScale = isResisted ? 0.72 : isCrit ? 1.08 : isReaction ? 1.06 : 0.84;
    bm.scale.set(isCrit ? baseScale * 1.78 : baseScale * 1.26);
    const sx = x + (Math.random() - 0.5) * 18;
    const sy = y + (Math.random() - 0.5) * 8;
    bm.position.set(sx, sy);
    this.fxNormalLayer.addChild(bm);

    this.damageNumbers.push({
      x: sx,
      y: sy,
      vx: (Math.random() - 0.5) * (isCrit ? 52 : 68) + 12,
      vy: isCrit ? -136 : isReaction ? -120 : -104,
      gravity: isCrit ? 185 : 235,
      life: isCrit ? 0.88 : isReaction ? 0.72 : 0.54,
      maxLife: isCrit ? 0.88 : isReaction ? 0.72 : 0.54,
      isCrit,
      baseScale,
      text: bm,
    });
  }

  private releaseDamageText(dn: DamageNumber): void {
    dn.text.parent?.removeChild(dn.text);
    const pool = dn.isCrit ? this.dmgCritPool : this.dmgNormalPool;
    if (pool.length < 40) {
      pool.push(dn.text);
    } else {
      dn.text.destroy();
    }
  }

  private spawnDustPuff(x: number, y: number, count = 2): void {
    const budget = this.getParticleCap() - this.particles.length;
    if (budget <= 0) return;
    const actual = Math.min(budget, this.isMobile ? Math.max(1, Math.ceil(count * 0.6)) : count);
    for (let i = 0; i < actual; i++) {
      const sp = this.acquireFxSprite('dust_puff', 0xe8ddc6, false);
      const px = x + (Math.random() - 0.5) * 14;
      const py = y + (Math.random() - 0.5) * 6;
      const sc = 0.55 + Math.random() * 0.45;
      sp.position.set(px, py);
      sp.scale.set(sc);
      sp.rotation = Math.random() * Math.PI * 2;
      this.particles.push({
        x: px,
        y: py,
        vx: 38 + Math.random() * 55,
        vy: -22 - Math.random() * 26,
        gravity: -18,
        drag: 4.5,
        rotSpeed: (Math.random() - 0.5) * 3,
        life: 0.32 + Math.random() * 0.14,
        maxLife: 0.46,
        baseScale: sc,
        expandScale: 0.85,
        isRing: true,
        sprite: sp,
      });
    }
  }

  private spawnIceShards(x: number, y: number, count = 3): void {
    const budget = this.getParticleCap() - this.particles.length;
    if (budget <= 0) return;
    const actual = Math.min(budget, this.isMobile ? Math.max(1, Math.ceil(count * 0.6)) : count);
    for (let i = 0; i < actual; i++) {
      const a = (Math.random() - 0.5) * 1.4;
      const spd = 120 + Math.random() * 140;
      const sc = 0.65 + Math.random() * 0.45;
      const sp = this.acquireFxSprite('ice_shard', 0xb8f7ff, true);
      sp.position.set(x, y);
      sp.scale.set(sc);
      sp.rotation = Math.random() * Math.PI * 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 65,
        gravity: 420,
        rotSpeed: (Math.random() - 0.5) * 14,
        life: 0.28 + Math.random() * 0.14,
        maxLife: 0.42,
        baseScale: sc,
        expandScale: 0,
        isRing: false,
        sprite: sp,
      });
    }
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
    const maxBolts = this.isMobile ? 20 : 36;
    if (this.ricochetBolts.length >= maxBolts) return;

    this.markBoonProc('ricochet');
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
    const sp = this.acquireFxSprite(texKey, 0xfff3a8, false);
    sp.position.set(fromX, fromY);
    sp.scale.set(0.98);
    sp.rotation = Math.atan2(ctrlY - fromY, ctrlX - fromX);

    // Bright gold bounce ring at the deflection point so ricochet chains are super clear!
    this.spawnRing(fromX, fromY, 0xffe46b, 8, 2.2, 0.16);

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
    for (let i = 0; i < this.enemies.length; i++) {
      const o = this.enemies[i];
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
    const pCap = this.getParticleCap();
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
      if (rb.trailTimer <= 0 && this.particles.length < pCap) {
        rb.trailTimer = this.isMobile ? 0.05 : 0.028;
        const col = rb.isFire ? 0xff9a3d : rb.kind === 'ice' ? 0x8ef4ff : 0xffe46b;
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
        const hitCol = rb.isFire ? 0xff8c2b : rb.kind === 'ice' ? 0x7ae8ff : 0xffe46b;
        this.damageEnemy(rb.target, rb.damage, elem, rb.knockback);
        this.spawnHitStar(x, y, hitCol, 22);
        this.spawnRing(x, y, hitCol, 8, 2.3, 0.18);
        this.spawnImpactSparks(x, y, hitCol, 4, 220, Math.atan2(dy, dx));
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

  /** Sakura Rain Card: falling pink sakura firework meteors streaking from the sky! */
  private spawnSakuraMeteor(target: EnemyEntity, damage: number): void {
    const pos = gridToWorld(target.row + 0.45, target.colF);
    const startX = pos.x - 140 - Math.random() * 80;
    const startY = -36 - Math.random() * 60;
    const sp = this.acquireFxSprite('proj_mortar', 0xffc4df, true);
    sp.position.set(startX, startY);
    sp.scale.set(1.25);

    this.sakuraMeteors.push({
      startX,
      startY,
      targetX: pos.x,
      targetY: pos.y - 16,
      targetRow: target.row,
      targetColF: target.colF,
      damage,
      progress: 0,
      duration: 0.42 + Math.random() * 0.12,
      trailTimer: 0,
      sprite: sp,
    });
  }

  private updateSakuraMeteors(dt: number): void {
    const pCap = this.getParticleCap();
    for (let i = this.sakuraMeteors.length - 1; i >= 0; i--) {
      const m = this.sakuraMeteors[i];
      m.progress += dt / m.duration;
      const t = Math.min(1, m.progress);
      const ease = t * t; // Accelerating meteor plunge
      const x = m.startX + (m.targetX - m.startX) * ease;
      const y = m.startY + (m.targetY - m.startY) * ease;
      m.sprite.position.set(x, y);
      m.sprite.rotation += dt * 11;

      m.trailTimer -= dt;
      if (m.trailTimer <= 0 && this.particles.length < pCap) {
        m.trailTimer = 0.032;
        const tr = this.acquireFxSprite('streak', 0xff85c0, true);
        tr.position.set(x, y);
        tr.rotation = Math.atan2(m.targetY - m.startY, m.targetX - m.startX);
        tr.scale.set(1.1);
        this.particles.push({
          x,
          y,
          vx: 0,
          vy: 0,
          gravity: 0,
          life: 0.18,
          maxLife: 0.18,
          baseScale: 1.1,
          expandScale: 0,
          isRing: false,
          sprite: tr,
        });
      }

      if (t >= 1) {
        this.spawnHitStar(m.targetX, m.targetY, 0xff94ca, 40);
        this.spawnRing(m.targetX, m.targetY, 0xffe4f2, 14, 3.8, 0.28);
        this.spawnRing(m.targetX, m.targetY, 0xff6da8, 20, 4.2, 0.38);
        this.spawnImpactSparks(m.targetX, m.targetY, 0xffb3d9, 7, 250);
        sound.playHit('mortar');
        this.screenShake = Math.max(this.screenShake, 4.5);

        let hitText = false;
        for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
          const e = this.enemies[eIdx];
          if (e.hp > 0 && Math.abs(e.row - m.targetRow) <= 1 && Math.abs(e.colF - m.targetColF) <= 1.15) {
            this.damageEnemy(e, m.damage, 'blossom', 0.28, true);
            if (!hitText) {
              hitText = true;
              this.spawnFloatingText(m.targetX, m.targetY - 46, '🌸 MƯA PHÁO!', 0xff85c0);
            }
          }
        }
        this.releaseFxSprite(m.sprite);
        this.sakuraMeteors.splice(i, 1);
      }
    }
  }

  /** Leech Card: glowing Spirit Orbs curving from dying Yokai straight into injured allies! */
  private spawnSpiritOrb(fromX: number, fromY: number, target: PlantEntity, healAmount: number): void {
    if (this.spiritOrbs.length >= 16) {
      target.hp = Math.min(target.maxHp, target.hp + healAmount);
      return;
    }
    const tPos = getCellCenter(target.row, target.col);
    const sp = this.acquireFxSprite('spirit_orb', 0xffffff, true);
    sp.position.set(fromX, fromY);
    sp.scale.set(0.95);
    this.spiritOrbs.push({
      startX: fromX,
      startY: fromY,
      ctrlX: (fromX + tPos.x) * 0.5,
      ctrlY: Math.min(fromY, tPos.y) - 95,
      target,
      healAmount,
      progress: 0,
      duration: 0.42,
      sprite: sp,
    });
  }

  private updateSpiritOrbs(dt: number): void {
    for (let i = this.spiritOrbs.length - 1; i >= 0; i--) {
      const so = this.spiritOrbs[i];
      so.progress += dt / so.duration;
      const t = Math.min(1, so.progress);
      const inv = 1 - t;
      const tPos = getCellCenter(so.target.row, so.target.col);
      const endX = tPos.x;
      const endY = tPos.y - 36;
      const x = inv * inv * so.startX + 2 * inv * t * so.ctrlX + t * t * endX;
      const y = inv * inv * so.startY + 2 * inv * t * so.ctrlY + t * t * endY;
      so.sprite.position.set(x, y);
      so.sprite.scale.set(0.95 - t * 0.25);

      if (t >= 1) {
        if (so.target.hp > 0 && this.plants.includes(so.target)) {
          so.target.hp = Math.min(so.target.maxHp, so.target.hp + so.healAmount);
          this.spawnRing(endX, endY, 0x6dffb3, 12, 2.4, 0.26);
          this.spawnFloatingText(endX, endY - 38, `+${so.healAmount} 💖`, 0x7effb2);
        }
        this.releaseFxSprite(so.sprite);
        this.spiritOrbs.splice(i, 1);
      }
    }
  }

  /** Lightning Chain Card: heavenly zig-zag thunderstrike onto highest-HP Yokai + arcing chain lightning! */
  private triggerLightningStrike(lv: number): void {
    this.markBoonProc('lightning_chain');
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

      // Dramatic multi-segment zig-zag lightning bolt straight from the sky!
      this.spawnLightningArc(ex + (Math.random() - 0.5) * 32, 0, ex, ey, 1.35);
      this.spawnLightningArc(ex + (Math.random() - 0.5) * 24, 0, ex, ey, 0.85);

      this.damageEnemy(best, dmg, 'wasabi', 0.3, true);
      if (lv === 3) best.freezeTimer = Math.max(best.freezeTimer, 0.55);
      this.spawnHitStar(ex, ey, 0xfff380, 42);
      this.spawnRing(ex, ey, 0x80e8ff, 18, 4.4, 0.3);
      this.spawnImpactSparks(ex, ey, 0xfff380, 8, 320);
      this.spawnFloatingText(ex, ey - 60, `🌩-${dmg}`, 0x9ef6ff);
      this.screenShake = Math.max(this.screenShake, 6.5);
      sound.playReaction('shatter');

      // Chain lightning: visible jagged electric arcs jumping from target to nearby Yokai!
      if (chains > 0) {
        let chained = 0;
        let prevX = ex;
        let prevY = ey;
        for (const other of this.enemies) {
          if (chained >= chains) break;
          if (other !== best && other.hp > 0 && Math.abs(other.row - best.row) <= 1 && Math.abs(other.colF - best.colF) <= 2.6) {
            chained++;
            const op = gridToWorld(other.row + 0.45, other.colF);
            const ox = op.x;
            const oy = op.y - 34;
            this.spawnLightningArc(prevX, prevY, ox, oy, 1.05);
            prevX = ox;
            prevY = oy;
            this.damageEnemy(other, Math.round(dmg * 0.65), 'wasabi', 0.2, true);
            this.spawnHitStar(ox, oy, 0x9ef6ff, 28);
            this.spawnImpactSparks(ox, oy, 0xfff380, 4, 220);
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
      this.slashGfx.alpha = Math.min(1, this.slashFade / 0.62);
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

    if (this.hitstopCooldown > 0) {
      this.hitstopCooldown = Math.max(0, this.hitstopCooldown - rawDt);
    }
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      return;
    }

    const dt = rawDt * this.speed * (this.ultAiming ? 0.18 : 1);

    // Intermission Prep Phase countdown runs in calm 1x real-time (never rushed by 2x!)
    if (this.prepTimer > 0) {
      this.prepTimer = Math.max(0, this.prepTimer - rawDt);
      this.moveCooldown = 0;
      if (this.prepTimer <= 0) {
        sound.playWaveHorn();
        if (this.prepNextWaveLabel) {
          this.callbacks.onBanner(this.prepNextWaveLabel, 2200);
          this.prepNextWaveLabel = '';
        }
        this.emitHud();
      }
    }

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

    // Plant shop cooldowns recover 3x faster during Intermission Prep Phase!
    const cdTick = this.prepTimer > 0 ? rawDt * 3.0 : dt;
    for (const id of PLANT_ORDER) {
      if (this.cooldowns[id] > 0) {
        this.cooldowns[id] = Math.max(0, this.cooldowns[id] - cdTick);
      }
    }

    // Rebuild per-row enemy buckets once per frame (zero allocations, 5x faster lane checks!)
    for (let r = 0; r < ROWS; r++) this.enemiesByRow[r].length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp > 0 && e.row >= 0 && e.row < ROWS) {
        this.enemiesByRow[e.row].push(e);
      }
    }

    // Sakura Rain Card (Lv.1-3): spawns real falling sakura meteors from the sky!
    const rainLv = this.getBoonLevel('sakura_rain');
    if (rainLv > 0 && this.enemies.length > 0) {
      this.sakuraRainTimer -= dt;
      if (this.sakuraRainTimer <= 0) {
        this.sakuraRainTimer = rainLv === 3 ? 4.2 : rainLv === 2 ? 5.5 : 7.0;
        const count = Math.min(this.enemies.length, rainLv === 3 ? 5 : rainLv === 2 ? 3 : 2);
        const rDmg = rainLv === 3 ? 145 : rainLv === 2 ? 105 : 75;
        this.markBoonProc('sakura_rain');
        for (let k = 0; k < count; k++) {
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          if (target && target.hp > 0) {
            this.spawnSakuraMeteor(target, rDmg);
          }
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
    this.updateLeylines(dt);
    this.updatePlants(dt);
    this.updateProjectiles(dt);
    this.updateRicochetBolts(dt);
    this.updateLaneWaves(dt);
    this.updateWarpPortals(dt);
    this.updateGravityVortices(dt);
    this.updateLaserBeams(dt);
    this.updateLavaZones(dt);
    this.updateSakuraMeteors(dt);
    this.updateSpiritOrbs(dt);
    this.updateEnemies(dt);
    this.updateEnemyProjectiles(dt);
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
    if (this.hudEmitTimer >= 0.11) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateAtmosphere(dt: number): void {
    const mode = STAGES[this.stage].atmosphere;
    for (let i = 0; i < this.atmosParticles.length; i++) {
      const p = this.atmosParticles[i];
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
    if (this.prepTimer > 0) return;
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

    if (this.spawnedInWave < waveCount) {
      this.waveSpawnTimer -= dt;
      if (this.waveSpawnTimer <= 0) {
        this.spawnEnemy(baseWave.enemy, undefined, hpMult);
        if (baseWave.mix && baseWave.mix.length > 0 && Math.random() < 0.55) {
          const extra = baseWave.mix[Math.floor(Math.random() * baseWave.mix.length)];
          this.spawnEnemy(extra, undefined, hpMult);
        }
        this.spawnedInWave++;
        this.totalSpawned++;
        this.waveSpawnTimer = waveInterval * (0.85 + Math.random() * 0.3);
      }
      return;
    }

    // Wait for ALL enemies from the current wave to be cleared before giving the breather + Omikuji draft!
    if (this.enemies.length > 0) return;

    // Auto-collect any stray Sun Orbs on the field so the player gets full resources for Prep Phase!
    for (let i = 0; i < this.sunOrbs.length; i++) {
      if (!this.sunOrbs[i].collecting) {
        this.collectSun(this.sunOrbs[i]);
      }
    }

    const clearBonus = this.waveIndex < 3 ? 35 : 50;
    this.waveIndex++;
    this.spawnedInWave = 0;

    if (this.variant === 'endless' || this.waveIndex < waves.length) {
      this.sun += clearBonus;
      this.sunCollected += clearBonus;
      sound.playWaveClear();
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.36, `✨ Xong Đợt! +${clearBonus} ☀`, 0xffe066);
      const label = isEndlessExtra
        ? `∞ Đợt ${this.waveIndex + 1}: Địch mạnh hơn!`
        : (waves[this.waveIndex]?.label ?? `Đợt ${this.waveIndex + 1}!`);
      this.waveSpawnTimer = 0.8;
      this.openBoonDraft(label);
    }
  }

  private updatePlants(dt: number): void {
    const hasteLv = this.getBoonLevel('haste');
    const hasteBoon = hasteLv === 3 ? 1.65 : hasteLv === 2 ? 1.4 : hasteLv === 1 ? 1.2 : 1;
    const aegisLv = this.getBoonLevel('iron_aegis');
    const pCap = this.getParticleCap();

    for (let i = this.plants.length - 1; i >= 0; i--) {
      const p = this.plants[i];
      const def = PLANTS[p.type];
      const sc = rowScale(p.row);
      const levelScale = 1 + (p.level - 1) * 0.09;
      const baseScale = sc * this.getPlantScale(p.type) * levelScale;

      if (p.hasteTimer > 0) p.hasteTimer -= dt;
      if (p.stunTimer > 0) p.stunTimer -= dt;

      const rateMult = (1 + (p.level - 1) * 0.18) * (p.hasteTimer > 0 ? 1.35 : 1) * hasteBoon;

      p.bobPhase += dt * (p.hasteTimer > 0 || hasteLv > 0 ? 5.6 : 4.0);
      p.recoil = Math.max(0, p.recoil - dt * 1.9);
      p.lungeX *= Math.exp(-12 * dt);

      const squashX = 1 + p.recoil * 0.65;
      const squashY = 1 - p.recoil * 0.45 + Math.sin(p.bobPhase) * 0.036;
      p.sprite.scale.set(baseScale * squashX, baseScale * squashY);
      p.sprite.x = p.lungeX;

      // Zero-rebuild GPU Sprite aura (also shows emerald wind ring when Haste card is active!)
      if (p.level >= 2 || p.hasteTimer > 0 || hasteLv > 0) {
        const pulseSpeed = hasteLv > 0 ? 6 + hasteLv * 2 : 5;
        const pulse = 0.46 + 0.24 * Math.sin(this.elapsed * pulseSpeed + p.id);
        p.aura.visible = true;
        p.aura.tint = p.level === 3 ? 0xff9800 : p.level === 2 ? 0xffdf6b : hasteLv > 0 ? 0x56ffa8 : 0xffdf6b;
        p.aura.alpha = pulse;
        p.aura.scale.set(sc * (0.95 + p.level * 0.08 + (hasteLv > 0 ? 0.06 : 0)));
      } else if (p.aura.visible) {
        p.aura.visible = false;
      }

      // Haste Card visible upward emerald tailwind streaks
      if (hasteLv > 0) {
        p.hasteFxTimer -= dt;
        if (p.hasteFxTimer <= 0) {
          p.hasteFxTimer = Math.max(0.85, 2.2 - hasteLv * 0.45) + Math.random() * 0.9;
          if (this.particles.length < pCap) {
            const pos = getCellCenter(p.row, p.col);
            const st = this.acquireFxSprite('streak', 0x6dffb3, true);
            const sx = pos.x + (Math.random() - 0.5) * 34 * sc;
            const sy = pos.y - 12 * sc;
            st.position.set(sx, sy);
            st.rotation = -Math.PI * 0.5;
            st.scale.set(0.75 * sc);
            this.particles.push({
              x: sx,
              y: sy,
              vx: 0,
              vy: -95 - hasteLv * 25,
              gravity: 0,
              life: 0.34,
              maxLife: 0.34,
              baseScale: 0.75 * sc,
              expandScale: 0,
              isRing: false,
              sprite: st,
            });
          }
        }
      }

      // Iron Aegis Card visible golden-cyan hexagonal protective shield around heroes!
      if (aegisLv > 0 && !def.isExplosive) {
        p.shieldSprite.visible = true;
        const isWall = p.type === 'wall';
        const shieldScale = sc * (isWall ? 1.16 : 0.86) * (0.96 + 0.04 * Math.sin(this.elapsed * 4 + p.id));
        p.shieldSprite.scale.set(shieldScale);
        p.shieldSprite.alpha = isWall ? 0.58 + aegisLv * 0.1 : 0.24 + aegisLv * 0.06;
        p.shieldSprite.tint = aegisLv === 3 ? 0xffe478 : aegisLv === 2 ? 0x9cf2ff : 0xc2f5ff;
      } else if (p.shieldSprite.visible) {
        p.shieldSprite.visible = false;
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

      // Zero-rebuild GPU Sprite HP bar update (O(1) property assignment!)
      const roundedHp = Math.round(p.hp);
      if (roundedHp !== p.lastDrawnHp) {
        p.lastDrawnHp = roundedHp;
        const showBar = p.hp < p.maxHp;
        p.hpBg.visible = showBar;
        p.hpFill.visible = showBar;
        if (showBar) {
          const ratio = Math.max(0, p.hp / p.maxHp);
          p.hpFill.width = 44 * ratio;
          p.hpFill.tint = ratio > 0.45 ? 0x62d95c : 0xf05245;
        }
      }

      if (p.hp <= 0) {
        const pos = getCellCenter(p.row, p.col);
        this.spawnBurst(pos.x, pos.y - 20, 0x7cb342, 8, 115);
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

      const laneEnemies = this.enemiesByRow[p.row];
      const ley = this.getLeylineAt(p.row, p.col);
      const plantRate = ley?.kind === 'spirit' && (p.type === 'sun' || def.isHealer) ? rateMult * 1.25 : rateMult;

      // MOBA Signature Skill Charge Bar & Auto-Cast Trigger!
      if (p.skillMax > 0) {
        const skillSpeed = rateMult * (ley?.kind === 'spirit' ? 1.75 : 1) * (this.prepTimer > 0 ? 0.5 : 1);
        if (p.skillTimer > 0) {
          p.skillTimer = Math.max(0, p.skillTimer - dt * skillSpeed);
        }
        const chargeRatio = Math.max(0, Math.min(1, 1 - p.skillTimer / p.skillMax));
        p.skillFill.width = 36 * chargeRatio;
        p.skillFill.tint = chargeRatio >= 0.99 ? 0xffe04d : ley?.kind === 'spirit' ? 0xc08cff : 0x4de8ff;

        if (p.skillTimer <= 0 && this.prepTimer <= 0) {
          if (this.tryTriggerPlantSkill(p, laneEnemies)) {
            p.skillTimer = p.skillMax;
            p.skillFill.width = 0;
          }
        }
      }

      if (p.type === 'sun') {
        p.timer -= dt * plantRate;
        if (p.timer <= 0) {
          p.timer = def.sunInterval ?? 11.5;
          const pos = getCellCenter(p.row, p.col);
          const val = (def.sunValue ?? 25) + (p.level - 1) * 10;
          this.spawnSunOrb(pos.x + 12, pos.y - 46, pos.y + 4, val, true);
          if (ley?.kind === 'echo' && Math.random() < 0.35) {
            this.spawnSunOrb(pos.x - 12, pos.y - 50, pos.y + 6, 15, true);
            this.spawnRing(pos.x, pos.y - 26, 0xffd54f, 12, 2.4, 0.24);
          }
          p.recoil = 0.3;
        }
      } else if (def.isHealer) {
        p.timer -= dt * plantRate;
        if (p.timer <= 0) {
          p.timer = def.healInterval ?? 3.2;
          this.triggerLotusPulse(p);
        }
      } else if (def.isMelee) {
        p.timer -= dt * rateMult;
        if (laneEnemies.length > 0 && p.timer <= 0) {
          const range = (def.meleeRange ?? 1.85) + (p.level - 1) * 0.2;
          let hasTarget = false;
          for (let eIdx = 0; eIdx < laneEnemies.length; eIdx++) {
            const e = laneEnemies[eIdx];
            if (e.colF >= p.col - 0.1 && e.colF <= p.col + range + 0.4) {
              hasTarget = true;
              break;
            }
          }
          if (hasTarget) {
            p.timer = def.fireRate ?? 0.95;
            this.triggerBambooThrust(p);
          }
        }
      } else if (def.fireRate) {
        p.timer -= dt * rateMult;
        if (laneEnemies.length > 0 && p.timer <= 0) {
          let hasTarget = false;
          for (let eIdx = 0; eIdx < laneEnemies.length; eIdx++) {
            const e = laneEnemies[eIdx];
            if (e.colF > p.col + 0.2 && e.colF < COLS + 0.45) {
              hasTarget = true;
              break;
            }
          }
          if (hasTarget) {
            p.timer = def.fireRate;
            if (hasteLv > 0) this.markBoonProc('haste');
            this.spawnProjectile(p, false);
            if ((def.burstCount ?? 1) > 1) {
              p.burstRemaining = (def.burstCount ?? 1) - 1;
              p.burstTimer = 0.13;
            }
          }
        }
      }
    }
  }

  /** MOBA-Inspired Signature Skills for all Botanical Spirits! */
  private tryTriggerPlantSkill(p: PlantEntity, laneEnemies: EnemyEntity[]): boolean {
    const pos = getCellCenter(p.row, p.col);
    const sc = rowScale(p.row);
    const lvMult = 1 + (p.level - 1) * 0.55;

    if (p.type === 'sun') {
      // ☀️ Bình Minh Rực Rỡ: spawns modest bonus Sun & boosts nearby 3×3 allies' MOBA Skill Charge +18%!
      const val = 15 + (p.level - 1) * 10;
      this.spawnSunOrb(pos.x + 14, pos.y - 52, pos.y + 6, val, true);
      this.spawnRing(pos.x, pos.y - 24, 0xffe46b, 20, 4.4, 0.42);
      this.spawnHitStar(pos.x, pos.y - 34, 0xfff3a8, 30);
      for (const ally of this.plants) {
        if (ally !== p && ally.skillMax > 0 && Math.abs(ally.row - p.row) <= 1 && Math.abs(ally.col - p.col) <= 1) {
          ally.skillTimer = Math.max(0, ally.skillTimer - ally.skillMax * 0.18);
        }
      }
      p.recoil = 0.42;
      sound.playSun();
      return true;
    }

    if (p.type === 'pea') {
      // 🌙 Cung Ánh Sáng (Ezreal Trueshot Barrage!): giant crescent energy wave piercing EVERY enemy in the entire row!
      let hasEnemyAhead = false;
      for (let i = 0; i < laneEnemies.length; i++) {
        if (laneEnemies[i].colF > p.col + 0.15 && laneEnemies[i].colF < COLS + 0.6) {
          hasEnemyAhead = true;
          break;
        }
      }
      if (!hasEnemyAhead) return false;

      const sp = this.acquireFxSprite('ezreal_wave', 0xffffff, true);
      const startPos = gridToWorld(p.row + 0.44, p.col + 0.7);
      sp.position.set(startPos.x, startPos.y - 38 * sc);
      sp.scale.set(1.12 * sc * (1 + (p.level - 1) * 0.12));

      this.laneWaves.push({
        kind: 'ezreal',
        row: p.row,
        colF: p.col + 0.7,
        maxColF: COLS + 1.0,
        speed: 7.4,
        damage: Math.round(108 * lvMult),
        knockback: 0.42,
        stunDuration: 0,
        element: 'pea',
        hitEnemyIds: [],
        trailTimer: 0,
        sprite: sp,
      });
      p.recoil = 0.5;
      p.lungeX = -14 * sc;
      this.screenShake = Math.max(this.screenShake, 5.5);
      this.spawnRing(startPos.x, startPos.y - 38 * sc, 0xffe875, 16, 3.4, 0.28);
      this.spawnFloatingText(pos.x, pos.y - 84, '🌙 CUNG ÁNH SÁNG!', 0x8dffb0);
      sound.playEzrealWave();
      return true;
    }

    if (p.type === 'wall') {
      // 🛡 Tường Rễ Bất Hoại (Braum Unbreakable!): slams golden barrier wave forward 2.3 tiles, stunning + pushing back Yokai & self-healing!
      let hasCloseEnemy = false;
      for (let i = 0; i < laneEnemies.length; i++) {
        if (laneEnemies[i].colF >= p.col - 0.2 && laneEnemies[i].colF <= p.col + 2.4) {
          hasCloseEnemy = true;
          break;
        }
      }
      if (!hasCloseEnemy) return false;

      const sp = this.acquireFxSprite('ezreal_wave', 0xffd54f, true);
      const startPos = gridToWorld(p.row + 0.45, p.col + 0.55);
      sp.position.set(startPos.x, startPos.y - 30 * sc);
      sp.scale.set(0.95 * sc);

      this.laneWaves.push({
        kind: 'braum',
        row: p.row,
        colF: p.col + 0.55,
        maxColF: p.col + 2.55,
        speed: 5.8,
        damage: Math.round(52 * lvMult),
        knockback: 0.85,
        stunDuration: 1.25,
        element: 'pierce',
        hitEnemyIds: [],
        trailTimer: 0,
        sprite: sp,
      });
      const heal = Math.round(p.maxHp * 0.15);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.recoil = 0.45;
      this.screenShake = Math.max(this.screenShake, 5.0);
      this.spawnRing(pos.x, pos.y - 24, 0xffd54f, 18, 3.2, 0.34);
      this.spawnFloatingText(pos.x, pos.y - 84, '🛡 RỄ BẤT HOẠI!', 0xffe066);
      sound.playBossSlam();
      return true;
    }

    if (p.type === 'ice') {
      // 🌀 Cổng Truyền Tống (Ryze Realm Warp!): opens glowing arcane portal under frontmost Yokai pack & warps them all the way back to col 8.4!
      let frontEnemy: EnemyEntity | null = null;
      for (let i = 0; i < laneEnemies.length; i++) {
        const e = laneEnemies[i];
        if (e.colF > p.col + 0.1 && e.colF < COLS - 0.6) {
          if (!frontEnemy || e.colF < frontEnemy.colF) frontEnemy = e;
        }
      }
      if (!frontEnemy) return false;

      const srcCol = frontEnemy.colF;
      const destCol = COLS - 0.5;
      // Pick a slightly shifted destination row if possible so it truly feels like spatial teleportation!
      const altRows = [p.row, Math.max(0, p.row - 1), Math.min(ROWS - 1, p.row + 1)];
      const destRow = altRows[Math.floor(Math.random() * altRows.length)];

      const srcPos = gridToWorld(p.row + 0.54, srcCol);
      const dstPos = gridToWorld(destRow + 0.54, destCol);
      const srcSp = this.acquireFxSprite('ryze_portal', 0xffffff, true);
      srcSp.position.set(srcPos.x, srcPos.y);
      srcSp.scale.set(sc * 1.15, sc * 0.58);

      const dstSp = this.acquireFxSprite('ryze_portal', 0xc084fc, true);
      dstSp.position.set(dstPos.x, dstPos.y);
      dstSp.scale.set(rowScale(destRow) * 1.05, rowScale(destRow) * 0.52);
      dstSp.alpha = 0.45;

      this.warpPortals.push({
        row: p.row,
        colF: srcCol,
        destRow,
        destColF: destCol,
        radius: 1.55,
        damage: Math.round(62 * lvMult),
        timer: 0.72,
        maxTimer: 0.72,
        warped: false,
        exitTimer: 0.45,
        srcSprite: srcSp,
        dstSprite: dstSp,
      });
      p.recoil = 0.42;
      this.spawnRing(pos.x, pos.y - 34, 0x70e4ff, 16, 3.0, 0.3);
      this.spawnFloatingText(srcPos.x, srcPos.y - 78, '🌀 CỔNG TRUYỀN TỐNG!', 0x80ecff);
      sound.playRyzePortal(false);
      return true;
    }

    if (p.type === 'bamboo') {
      // 🌪 Lốc Xoáy Kiếm Khí (Yasuo Steel Tempest!): launches a whirling jade tornado 5.5 tiles down the lane!
      let hasEnemyAhead = false;
      for (let i = 0; i < laneEnemies.length; i++) {
        if (laneEnemies[i].colF > p.col - 0.1 && laneEnemies[i].colF < p.col + 6.2) {
          hasEnemyAhead = true;
          break;
        }
      }
      if (!hasEnemyAhead) return false;

      const sp = this.acquireFxSprite('yasuo_tornado', 0xffffff, true);
      const startPos = gridToWorld(p.row + 0.48, p.col + 0.65);
      sp.position.set(startPos.x, startPos.y - 36 * sc);
      sp.scale.set(1.08 * sc);

      this.laneWaves.push({
        kind: 'yasuo',
        row: p.row,
        colF: p.col + 0.65,
        maxColF: Math.min(COLS + 0.8, p.col + 5.8),
        speed: 5.4,
        damage: Math.round(118 * lvMult),
        knockback: 0.72,
        stunDuration: 0.45,
        element: 'pierce',
        hitEnemyIds: [],
        trailTimer: 0,
        sprite: sp,
      });
      p.lungeX = 24 * sc;
      p.recoil = 0.46;
      this.screenShake = Math.max(this.screenShake, 4.8);
      this.spawnFloatingText(pos.x, pos.y - 84, '🌪 LỐC XOÁY!', 0x7effc0);
      sound.playEzrealWave();
      return true;
    }

    if (p.type === 'mortar') {
      // 🌌 Hố Đen Anh Đào (Orianna Shockwave!): pulls nearby Yokai across 3 lanes inward then explodes!
      let targetEnemy: EnemyEntity | null = null;
      for (let i = 0; i < laneEnemies.length; i++) {
        const e = laneEnemies[i];
        if (e.colF > p.col + 0.6 && e.colF < COLS + 0.2) {
          if (!targetEnemy || e.colF < targetEnemy.colF) targetEnemy = e;
        }
      }
      if (!targetEnemy) return false;

      const vCol = targetEnemy.colF;
      const vPos = gridToWorld(p.row + 0.5, vCol);
      const sp = this.acquireFxSprite('vortex_orb', 0xffffff, true);
      sp.position.set(vPos.x, vPos.y - 34 * sc);
      sp.scale.set(0.45 * sc);

      this.gravityVortices.push({
        row: p.row,
        colF: vCol,
        damage: Math.round(155 * lvMult),
        timer: 0.7,
        maxTimer: 0.7,
        sprite: sp,
      });
      p.recoil = 0.45;
      this.spawnRing(vPos.x, vPos.y - 34 * sc, 0xff85c0, 26, 3.8, 0.42);
      this.spawnFloatingText(vPos.x, vPos.y - 82, '🌌 HỐ ĐEN ANH ĐÀO!', 0xff85c0);
      sound.playVortexPull();
      return true;
    }

    if (p.type === 'lotus') {
      // ✨ Thánh Quang Hồi Sinh (Soraka Wish!): global heal across ALL spirits + +25% MOBA Skill Charge!
      const globalHeal = Math.round(45 * lvMult);
      this.spawnRing(pos.x, pos.y - 26, 0xffe87d, 26, 6.2, 0.55);
      for (const ally of this.plants) {
        const ap = getCellCenter(ally.row, ally.col);
        if (ally.hp < ally.maxHp) {
          ally.hp = Math.min(ally.maxHp, ally.hp + globalHeal);
          this.spawnRing(ap.x, ap.y - 22, 0x8ef58c, 14, 2.4, 0.3);
        }
        if (ally !== p && ally.skillMax > 0) {
          ally.skillTimer = Math.max(0, ally.skillTimer - ally.skillMax * 0.25);
        }
      }
      p.recoil = 0.4;
      this.spawnFloatingText(WORLD_W * 0.5, WORLD_H * 0.34, '✨ THÁNH QUANG HỒI SINH!', 0xffe87d);
      sound.playHeal();
      return true;
    }

    if (p.type === 'wasabi') {
      // ⚡ Đại Pháo Quang Năng (Lux Final Spark!): thin lock-on sightline → INSTANT full-lane plasma laser!
      let hasEnemyAhead = false;
      for (let i = 0; i < laneEnemies.length; i++) {
        if (laneEnemies[i].colF > p.col + 0.2 && laneEnemies[i].colF < COLS + 0.6) {
          hasEnemyAhead = true;
          break;
        }
      }
      if (!hasEnemyAhead) return false;

      const startPos = gridToWorld(p.row + 0.44, p.col + 0.65);
      const endPos = gridToWorld(p.row + 0.44, COLS + 0.9);
      const len = Math.max(80, endPos.x - startPos.x);
      const sp = this.acquireFxSprite('lux_beam', 0xd9ff70, true);
      sp.position.set(startPos.x + len * 0.5, startPos.y - 38 * sc);
      sp.scale.set(len / 128, 0.22);
      sp.alpha = 0.72;

      this.laserBeams.push({
        row: p.row,
        startColF: p.col + 0.4,
        damage: Math.round(135 * lvMult),
        timer: 0.72,
        chargeTime: 0.36,
        fired: false,
        sprite: sp,
      });
      p.recoil = 0.48;
      this.spawnRing(startPos.x, startPos.y - 38 * sc, 0xd9ff70, 14, 2.8, 0.32);
      this.spawnFloatingText(pos.x, pos.y - 84, '⚡ ĐẠI PHÁO QUANG NĂNG!', 0xe0ff70);
      sound.playSwap();
      return true;
    }

    return false;
  }

  private updateLaneWaves(dt: number): void {
    const pCap = this.getParticleCap();
    for (let i = this.laneWaves.length - 1; i >= 0; i--) {
      const lw = this.laneWaves[i];
      lw.colF += lw.speed * dt;
      const sc = rowScale(lw.row);
      const pos = gridToWorld(lw.row + 0.46, lw.colF);
      lw.sprite.position.set(pos.x, pos.y - 36 * sc);

      if (lw.kind === 'yasuo') {
        lw.sprite.scale.set((1.05 + Math.sin(this.elapsed * 26) * 0.14) * sc, 1.12 * sc);
      }

      lw.trailTimer -= dt;
      if (lw.trailTimer <= 0 && this.particles.length < pCap) {
        lw.trailTimer = 0.04;
        const col = lw.kind === 'ezreal' ? 0xffe875 : lw.kind === 'yasuo' ? 0x7effc0 : 0xffd54f;
        const tr = this.acquireFxSprite('streak', col, true);
        tr.position.set(pos.x - 18, pos.y - 36 * sc + (Math.random() - 0.5) * 28);
        tr.scale.set(1.1);
        this.particles.push({
          x: tr.x,
          y: tr.y,
          vx: -60,
          vy: (Math.random() - 0.5) * 35,
          gravity: 0,
          life: 0.18,
          maxLife: 0.18,
          baseScale: 1.1,
          expandScale: 0,
          isRing: false,
          sprite: tr,
        });
      }

      const laneEnemies = this.enemiesByRow[lw.row];
      for (let eIdx = 0; eIdx < laneEnemies.length; eIdx++) {
        const e = laneEnemies[eIdx];
        if (e.hp > 0 && Math.abs(e.colF - lw.colF) < 0.72 && !lw.hitEnemyIds.includes(e.id)) {
          lw.hitEnemyIds.push(e.id);
          this.damageEnemy(e, lw.damage, lw.element, lw.knockback, true);
          if (lw.stunDuration > 0) {
            e.freezeTimer = Math.max(e.freezeTimer, lw.stunDuration);
          }
          const ep = gridToWorld(e.row + 0.45, e.colF);
          const col = lw.kind === 'ezreal' ? 0xffe875 : lw.kind === 'yasuo' ? 0x7effc0 : 0xffd54f;
          this.spawnHitStar(ep.x, ep.y - 34, col, 34);
          this.spawnImpactSparks(ep.x, ep.y - 34, col, 5, 280, 0);
          sound.playHit('normal');
        }
      }

      if (lw.colF >= lw.maxColF) {
        this.releaseFxSprite(lw.sprite);
        this.laneWaves.splice(i, 1);
      }
    }
  }

  private updateWarpPortals(dt: number): void {
    for (let i = this.warpPortals.length - 1; i >= 0; i--) {
      const wp = this.warpPortals[i];
      wp.srcSprite.rotation += dt * 4.2;
      wp.dstSprite.rotation -= dt * 4.2;

      if (!wp.warped) {
        wp.timer -= dt;
        const p = 1 - Math.max(0, wp.timer / wp.maxTimer);
        wp.srcSprite.alpha = 0.65 + p * 0.35;
        wp.dstSprite.alpha = 0.35 + p * 0.55;

        if (wp.timer <= 0) {
          wp.warped = true;
          const srcPos = gridToWorld(wp.row + 0.52, wp.colF);
          const dstPos = gridToWorld(wp.destRow + 0.52, wp.destColF);
          this.spawnRing(srcPos.x, srcPos.y - 16, 0x70e4ff, 22, 4.4, 0.34);
          this.spawnRing(dstPos.x, dstPos.y - 16, 0xc084fc, 22, 4.4, 0.34);
          this.spawnHitStar(srcPos.x, srcPos.y - 26, 0x9cf2ff, 44);
          this.spawnHitStar(dstPos.x, dstPos.y - 26, 0xd8b4fe, 44);
          sound.playRyzePortal(true);
          this.screenShake = Math.max(this.screenShake, 6.0);

          let warpedCount = 0;
          for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
            const e = this.enemies[eIdx];
            if (e.hp > 0 && Math.abs(e.row - wp.row) <= 1 && Math.abs(e.colF - wp.colF) <= wp.radius) {
              warpedCount++;
              const isBoss = ENEMIES[e.type].isBoss;
              if (isBoss) {
                e.colF = Math.min(COLS - 0.3, e.colF + 2.8);
              } else {
                e.row = wp.destRow;
                e.colF = wp.destColF + (Math.random() - 0.5) * 0.45;
              }
              this.damageEnemy(e, wp.damage, 'ice', 0.15, true);
              e.slowTimer = Math.max(e.slowTimer, 4.5);
              e.slowFactor = 0.45;
            }
          }
          if (warpedCount > 0) {
            this.spawnFloatingText(dstPos.x, dstPos.y - 74, `🌀 DỊCH CHUYỂN ×${warpedCount}!`, 0x9cf2ff);
          }
        }
      } else {
        wp.exitTimer -= dt;
        const a = Math.max(0, wp.exitTimer / 0.45);
        wp.srcSprite.alpha = a;
        wp.dstSprite.alpha = a;
        if (wp.exitTimer <= 0) {
          this.releaseFxSprite(wp.srcSprite);
          this.releaseFxSprite(wp.dstSprite);
          this.warpPortals.splice(i, 1);
        }
      }
    }
  }

  private updateGravityVortices(dt: number): void {
    for (let i = this.gravityVortices.length - 1; i >= 0; i--) {
      const gv = this.gravityVortices[i];
      gv.timer -= dt;
      const p = 1 - Math.max(0, gv.timer / gv.maxTimer);
      const sc = rowScale(gv.row);
      gv.sprite.rotation -= dt * (6 + p * 12);
      gv.sprite.scale.set((0.45 + p * 1.15) * sc);

      // Pull nearby enemies smoothly inward toward the gravity vortex center (Orianna Shockwave!)
      for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
        const e = this.enemies[eIdx];
        if (e.hp > 0 && Math.abs(e.row - gv.row) <= 1 && Math.abs(e.colF - gv.colF) <= 2.2) {
          const pullStr = ENEMIES[e.type].isBoss ? 0.45 : 2.6;
          e.colF += (gv.colF - e.colF) * Math.min(1, dt * pullStr);
        }
      }

      if (gv.timer <= 0) {
        const vPos = gridToWorld(gv.row + 0.5, gv.colF);
        this.spawnHitStar(vPos.x, vPos.y - 26, 0xff85c0, 52);
        this.spawnRing(vPos.x, vPos.y - 20, 0xffe4f2, 20, 5.2, 0.34);
        this.spawnRing(vPos.x, vPos.y - 20, 0xd946ef, 26, 4.8, 0.42);
        this.spawnImpactSparks(vPos.x, vPos.y - 26, 0xff94ca, 10, 320);
        sound.playHit('mortar');
        this.screenShake = Math.max(this.screenShake, 8.5);

        for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
          const e = this.enemies[eIdx];
          if (e.hp > 0 && Math.abs(e.row - gv.row) <= 1 && Math.abs(e.colF - gv.colF) <= 2.0) {
            if (!ENEMIES[e.type].isBoss && e.row !== gv.row) {
              // Group pulled non-boss enemies cleanly into the vortex's lane!
              e.row = gv.row;
            }
            this.damageEnemy(e, gv.damage, 'blossom', 0.35, true);
          }
        }
        this.releaseFxSprite(gv.sprite);
        this.gravityVortices.splice(i, 1);
      }
    }
  }

  private updateLaserBeams(dt: number): void {
    for (let i = this.laserBeams.length - 1; i >= 0; i--) {
      const lb = this.laserBeams[i];
      lb.timer -= dt;
      const elapsed = 0.72 - lb.timer;

      if (!lb.fired) {
        // Charging sightline pulsing brighter right before firing!
        const p = Math.min(1, elapsed / lb.chargeTime);
        lb.sprite.alpha = 0.45 + p * 0.55;
        lb.sprite.scale.y = 0.16 + p * 0.22;
        if (elapsed >= lb.chargeTime) {
          lb.fired = true;
          lb.sprite.tint = 0xffffff;
          lb.sprite.scale.y = 1.85;
          lb.sprite.alpha = 1;
          sound.playLaserBeam();
          this.screenShake = Math.max(this.screenShake, 9.5);

          const laneEnemies = this.enemiesByRow[lb.row];
          for (let eIdx = 0; eIdx < laneEnemies.length; eIdx++) {
            const e = laneEnemies[eIdx];
            if (e.hp > 0 && e.colF >= lb.startColF) {
              this.damageEnemy(e, lb.damage, 'wasabi', 0.36, true);
              const ep = gridToWorld(e.row + 0.45, e.colF);
              this.spawnHitStar(ep.x, ep.y - 34, 0xfff078, 36);
              this.spawnImpactSparks(ep.x, ep.y - 34, 0xb4ff4d, 6, 300, 0);
            }
          }
        }
      } else {
        const fade = Math.max(0, lb.timer / (0.72 - lb.chargeTime));
        lb.sprite.alpha = fade;
        lb.sprite.scale.y = 1.85 * Math.max(0.15, fade);
      }

      if (lb.timer <= 0) {
        this.releaseFxSprite(lb.sprite);
        this.laserBeams.splice(i, 1);
      }
    }
  }

  private updateLavaZones(dt: number): void {
    const pCap = this.getParticleCap();
    for (let i = this.lavaZones.length - 1; i >= 0; i--) {
      const lz = this.lavaZones[i];
      lz.life -= dt;
      lz.sprite.alpha = Math.min(0.88, (lz.life / 0.8) * 0.88) * (0.85 + 0.15 * Math.sin(this.elapsed * 9));

      lz.tickTimer -= dt;
      if (lz.tickTimer <= 0) {
        lz.tickTimer = 0.38;
        const dmg = Math.round(lz.dps * 0.38);
        for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
          const e = this.enemies[eIdx];
          if (e.hp > 0 && Math.abs(e.row - lz.row) <= 1 && Math.abs(e.colF - lz.colF) <= 1.65) {
            this.damageEnemy(e, dmg, 'fire', 0.04, true);
          }
        }
        if (this.particles.length < pCap) {
          const zPos = gridToWorld(lz.row + 0.55, lz.colF);
          const emb = this.acquireFxSprite('dot', 0xff702b, true);
          emb.position.set(zPos.x + (Math.random() - 0.5) * 90, zPos.y + (Math.random() - 0.5) * 35);
          emb.scale.set(0.75);
          this.particles.push({
            x: emb.x,
            y: emb.y,
            vx: (Math.random() - 0.5) * 26,
            vy: -75 - Math.random() * 40,
            gravity: 0,
            life: 0.42,
            maxLife: 0.42,
            baseScale: 0.75,
            expandScale: 0,
            isRing: false,
            sprite: emb,
          });
        }
      }

      if (lz.life <= 0) {
        this.releaseFxSprite(lz.sprite);
        this.lavaZones.splice(i, 1);
      }
    }
  }

  private spawnEnemyProjectile(
    kind: 'taiko' | 'pumpkin',
    fromX: number,
    fromY: number,
    targetRow: number,
    targetCol: number,
    damage: number,
    stunDuration: number,
  ): void {
    const tPos = getCellCenter(targetRow, targetCol);
    const sc = rowScale(targetRow);
    const sp = this.acquireFxSprite(kind === 'taiko' ? 'taiko_bomb' : 'pumpkin_orb', 0xffffff, false);
    sp.position.set(fromX, fromY);
    sp.scale.set((kind === 'pumpkin' ? 1.15 : 1.0) * sc);

    // Pulsing ground warning reticle so the player can Swap (⇄ Đổi) to dodge!
    const targetRing = this.acquireFxSprite('bomb_target', 0xffffff, true, this.shadowLayer);
    targetRing.position.set(tPos.x, tPos.y + 4);
    targetRing.scale.set(sc * 0.95, sc * 0.56);

    this.enemyProjectiles.push({
      kind,
      startX: fromX,
      startY: fromY,
      targetRow,
      targetCol,
      targetX: tPos.x,
      targetY: tPos.y - 14 * sc,
      damage,
      stunDuration,
      progress: 0,
      duration: kind === 'pumpkin' ? 1.38 : 1.32,
      arcHeight: kind === 'pumpkin' ? 175 : 150,
      trailTimer: 0,
      sprite: sp,
      targetRing,
    });
  }

  private updateEnemyProjectiles(dt: number): void {
    const pCap = this.getParticleCap();
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.progress += dt / ep.duration;
      const t = Math.min(1, ep.progress);
      const x = ep.startX + (ep.targetX - ep.startX) * t;
      const arc = 4 * t * (1 - t) * ep.arcHeight;
      const y = ep.startY + (ep.targetY - ep.startY) * t - arc;
      ep.sprite.position.set(x, y);
      ep.sprite.rotation -= dt * (ep.kind === 'pumpkin' ? 8.5 : 10.5);

      const pulse = 0.85 + Math.sin(this.elapsed * 18) * 0.16;
      const sc = rowScale(ep.targetRow);
      ep.targetRing.scale.set(sc * 0.98 * pulse, sc * 0.58 * pulse);
      ep.targetRing.alpha = 0.55 + t * 0.45;

      ep.trailTimer -= dt;
      if (ep.trailTimer <= 0 && this.particles.length < pCap) {
        ep.trailTimer = 0.045;
        const tr = this.acquireFxSprite('dot', ep.kind === 'pumpkin' ? 0xff702b : 0xffaa33, true);
        tr.position.set(x, y);
        tr.scale.set(0.7);
        this.particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 30,
          vy: -25 - Math.random() * 25,
          gravity: 0,
          life: 0.24,
          maxLife: 0.24,
          baseScale: 0.7,
          expandScale: 0,
          isRing: false,
          sprite: tr,
        });
      }

      if (t >= 1) {
        const hitCol = ep.kind === 'pumpkin' ? 0xff4518 : 0xff7b29;
        this.spawnHitStar(ep.targetX, ep.targetY, 0xffe46b, ep.kind === 'pumpkin' ? 46 : 38);
        this.spawnRing(ep.targetX, ep.targetY + 10, hitCol, 18, 3.8, 0.32);
        this.spawnImpactSparks(ep.targetX, ep.targetY, 0xffaa33, 8, 280);
        sound.playHit('mortar');
        this.screenShake = Math.max(this.screenShake, ep.kind === 'pumpkin' ? 8.5 : 5.5);

        const victim = this.plants.find((p) => p.row === ep.targetRow && p.col === ep.targetCol);
        if (victim) {
          victim.hp -= ep.damage;
          victim.hitFlash = 0.22;
          victim.stunTimer = Math.max(victim.stunTimer, ep.stunDuration);
          this.spawnFloatingText(ep.targetX, ep.targetY - 52, `-${ep.damage} 💥`, 0xff6b52);
        } else {
          // Player skillfully swapped their backline plant out of the red reticle in time!
          this.gainSpirit(5);
          this.spawnFloatingText(ep.targetX, ep.targetY - 46, '💨 NÉ BOM! +5⚡', 0x7effc0, 0.86);
        }

        this.releaseFxSprite(ep.sprite);
        this.releaseFxSprite(ep.targetRing);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const ricochetLv = this.getBoonLevel('ricochet');
    const flameLv = this.getBoonLevel('flame_enchant');
    const pierceLv = this.getBoonLevel('pierce_wind');
    const pCap = this.getParticleCap();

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
          const shadowScale = Math.max(0.2, 0.48 - pr.height / 640) * sc;
          pr.shadow.position.set(groundPos.x, groundPos.y + 8);
          pr.shadow.scale.set(shadowScale);
        }

        pr.trailTimer -= dt;
        if (pr.trailTimer <= 0 && this.particles.length < pCap) {
          pr.trailTimer = this.isMobile ? 0.08 : 0.05;
          this.spawnBurst(pr.sprite.x, pr.sprite.y, 0xffbdd4, 1, 25);
        }

        if (pr.height <= 4) {
          this.spawnHitStar(groundPos.x, groundPos.y - 12, 0xff94ca, 44);
          this.spawnRing(groundPos.x, groundPos.y - 8, 0xfff0f6, 12, 4.2, 0.24);
          this.spawnRing(groundPos.x, groundPos.y - 8, 0xff6da8, 20, 4.0, 0.36);
          this.spawnImpactSparks(groundPos.x, groundPos.y - 12, 0xff9ec2, 8, 300);
          this.spawnBurst(groundPos.x, groundPos.y - 10, 0xffc2dc, 6, 200);
          sound.playHit('mortar');
          this.screenShake = Math.max(this.screenShake, 6.2);

          const laneEnemies = this.enemiesByRow[pr.row];
          let textShown = 0;
          for (let eIdx = 0; eIdx < laneEnemies.length; eIdx++) {
            const e = laneEnemies[eIdx];
            if (Math.abs(e.colF - pr.colF) <= pr.splashRadius) {
              this.damageEnemy(e, pr.damage, 'blossom', pr.knockback, true);
              if (textShown < 2) {
                textShown++;
                const ep = gridToWorld(e.row + 0.4, e.colF);
                this.spawnFloatingText(ep.x, ep.y - 62, `-${pr.damage}`, 0xff80ab);
              }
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
      if (pr.trailTimer <= 0 && this.particles.length < pCap) {
        pr.trailTimer = this.isMobile ? 0.085 : 0.048;
        const trailCol = pr.isFire ? 0xff9a3d : pr.isIce ? 0x9cf2ff : pr.kind === 'wasabi' ? 0xcaff5c : 0x8dff6b;
        const tSp = this.acquireFxSprite(pr.isIce ? 'diamond' : 'streak', trailCol, true);
        tSp.position.set(pr.sprite.x - 10, pr.sprite.y);
        tSp.scale.set(pr.isFire ? 1.1 : 0.85);
        this.particles.push({
          x: pr.sprite.x - 10,
          y: pr.sprite.y,
          vx: -30,
          vy: (Math.random() - 0.5) * 16,
          gravity: 0,
          life: 0.13,
          maxLife: 0.13,
          baseScale: pr.isFire ? 1.1 : 0.85,
          expandScale: 0,
          isRing: false,
          sprite: tSp,
        });
      }

      let consumed = false;
      const laneEnemies = this.enemiesByRow[pr.row];
      for (let eIdx = 0; eIdx < laneEnemies.length; eIdx++) {
        const e = laneEnemies[eIdx];
        if (e.hp > 0 && Math.abs(e.colF - pr.colF) < 0.48 && !pr.hitEnemyIds.includes(e.id)) {
          pr.hitEnemyIds.push(e.id);
          const elem: ElementKind = pr.isFire ? 'fire' : pr.isIce ? 'ice' : pr.kind === 'wasabi' ? 'wasabi' : 'pea';
          const pierceDmgFactor = pr.hitEnemyIds.length > 1 ? (pierceLv === 3 ? 1.0 : pierceLv === 2 ? 0.9 : 0.8) : 1;
          const dealt = Math.round(pr.damage * pierceDmgFactor);
          this.damageEnemy(e, dealt, elem, pr.knockback);

          const edef = ENEMIES[e.type];
          sound.playHit(pr.isIce ? 'ice' : edef.isArmored ? 'armor' : 'normal');
          const hitCol = pr.isFire ? 0xff8c2b : pr.isIce ? 0x7ae8ff : pr.kind === 'wasabi' ? 0xc2ff4d : 0x7eff63;
          const hitX = pr.sprite.x + 6;
          const hitY = pr.sprite.y;
          // Crisp white impact core + colored shock ring right at the contact point
          this.spawnHitStar(hitX, hitY, 0xffffff, pr.isFire ? 26 : 19);
          this.spawnHitStar(hitX, hitY, hitCol, pr.isFire ? 34 : pr.kind === 'wasabi' ? 28 : 23);
          this.spawnRing(hitX, hitY, hitCol, 8, 2.7, 0.18);
          // Tight forward-cone directional sparks following projectile momentum!
          this.spawnImpactSparks(hitX + 4, hitY, hitCol, pr.isFire ? 6 : 5, 310, 0);
          if (pr.isIce) {
            this.spawnIceShards(hitX, hitY, 3);
          } else if (pr.isFire) {
            this.spawnBurst(hitX, hitY, 0xff9238, 4, 175);
          } else if (pr.kind === 'wasabi') {
            this.spawnImpactSparks(hitX, hitY, 0xfff26b, 3, 280, 0);
          }
          if (edef.isArmored) {
            // Deflected metallic sparks spraying backward off samurai armor!
            this.spawnHitStar(hitX - 4, hitY, 0xfff6b8, 18);
            this.spawnImpactSparks(hitX - 4, hitY, 0xfff3a0, 4, 260, Math.PI * 0.88);
          }

          // Flame Enchant Lv.2-3 blazing fire splash burst!
          if (pr.isFire && flameLv >= 2) {
            this.spawnRing(pr.sprite.x, pr.sprite.y, 0xff702b, 16, 3.2, 0.26);
            this.spawnImpactSparks(pr.sprite.x, pr.sprite.y, 0xffb732, 5, 240);
            const splashDmg = Math.round(dealt * 0.45);
            for (const o of this.enemies) {
              if (o !== e && o.hp > 0 && Math.abs(o.row - e.row) <= 1 && Math.abs(o.colF - e.colF) <= 1.2) {
                this.damageEnemy(o, splashDmg, 'fire', 0.14);
              }
            }
          }

          this.screenShake = Math.max(this.screenShake, pr.kind === 'wasabi' || pr.isFire ? 2.1 : 1.3);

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
            // Pierce Wind Card: unmistakable jade crescent wind-cut slicing clean through the enemy!
            this.markBoonProc('pierce_wind');
            this.spawnWindSlash(pr.sprite.x + 8, pr.sprite.y, sc * (1.0 + pierceLv * 0.14));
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
    const pCap = this.getParticleCap();

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const def = ENEMIES[e.type];
      const sc = rowScale(e.row);
      const baseScale = sc * this.getEnemyScale(e.type) * (e.isMother ? 1.18 : e.isMini ? 0.68 : 1);

      if (e.hp <= 0) {
        const pos = gridToWorld(e.row + 0.56, e.colF);
        this.kills++;
        this.score += e.isMini ? 35 : def.score;
        const spiritBonus = leechLv === 3 ? 16 : leechLv === 2 ? 11 : leechLv === 1 ? 7 : 0;
        this.gainSpirit(10 + spiritBonus);

        // Leech Card: visible glowing Spirit Orbs flying from dying Yokai straight to healed allies!
        if (leechLv > 0 && this.plants.length > 0) {
          this.markBoonProc('leech');
          const healAmt = leechLv === 3 ? 55 : leechLv === 2 ? 36 : 20;
          if (leechLv === 3) {
            let orbsSent = 0;
            for (const ally of this.plants) {
              if (ally.row === e.row && ally.hp < ally.maxHp) {
                if (orbsSent < 3) {
                  orbsSent++;
                  this.spawnSpiritOrb(pos.x, pos.y - 34, ally, healAmt);
                } else {
                  ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
                }
              }
            }
          } else {
            const count = leechLv === 2 ? 2 : 1;
            const healedIds: number[] = [];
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
                healedIds.push(lowest.id);
                this.spawnSpiritOrb(pos.x, pos.y - 34, lowest, healAmt);
              }
            }
          }
        }

        // Frost Nova Card: killing a slowed/frozen Yokai bursts a giant icy snowflake crystal shockwave!
        if (frostNovaLv > 0 && (e.slowTimer > 0 || e.freezeTimer > 0)) {
          this.markBoonProc('frost_nova');
          const radCols = frostNovaLv === 3 ? 2.4 : frostNovaLv === 2 ? 1.85 : 1.5;
          const rowSpan = frostNovaLv === 3 ? 2 : 1;
          const novaDmg = frostNovaLv === 3 ? 120 : frostNovaLv === 2 ? 65 : 0;
          const freezeDur = frostNovaLv === 3 ? 1.8 : frostNovaLv === 2 ? 1.1 : 0;
          this.spawnFrostSnowflake(pos.x, pos.y - 30, 1.45 + frostNovaLv * 0.35);
          this.spawnRing(pos.x, pos.y - 30, 0x80ecff, 22, 4.8 + frostNovaLv * 0.5, 0.4);
          this.spawnRing(pos.x, pos.y - 30, 0xffffff, 14, 3.6, 0.28);
          this.spawnImpactSparks(pos.x, pos.y - 30, 0x9ef6ff, 8, 290);
          this.spawnFloatingText(pos.x, pos.y - 78, '❄️ KẾT GIỚI!', 0x7beeff);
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

        // 🟣 Slime Mẫu (V3+): splits into 2 fast Mini Slimes UNLESS killed while Burning or Frozen!
        if (e.isMother && !e.isMini) {
          if (e.burnTimer > 0 || e.freezeTimer > 0) {
            this.spawnFloatingText(
              pos.x,
              pos.y - 96,
              e.burnTimer > 0 ? '🔥 TRIỆT PHÂN THÂN!' : '❄️ KHÓA PHÂN THÂN!',
              e.burnTimer > 0 ? 0xff914d : 0x7beeff,
              0.84,
            );
          } else {
            this.spawnRing(pos.x, pos.y - 22, 0xc77dff, 16, 3.4, 0.34);
            this.spawnFloatingText(pos.x, pos.y - 96, '🟣 TÁCH ĐÔI!', 0xd8a8ff, 0.88);
            const splitCol = Math.max(0.5, Math.min(COLS - 0.3, e.colF));
            this.spawnEnemy('slime', e.row, 1, { colF: splitCol - 0.14, isMini: true });
            this.spawnEnemy('slime', e.row, 1, { colF: splitCol + 0.24, isMini: true });
          }
        }

        sound.playKill();
        const burstColor =
          e.type === 'slime'
            ? 0xb388ff
            : e.type === 'kappa'
              ? 0x66e07a
              : e.type === 'kitsune'
                ? 0x66e8ff
                : e.type === 'ghost'
                  ? 0xe091ff
                  : e.type === 'boss'
                    ? 0xff7043
                    : 0xb0bec5;
        this.spawnHitStar(pos.x, pos.y - 34, 0xffffff, def.isBoss ? 58 : 32);
        this.spawnRing(pos.x, pos.y - 34, 0xffffff, 10, def.isBoss ? 5.2 : 3.0, 0.22);
        this.spawnRing(pos.x, pos.y - 34, burstColor, 16, def.isBoss ? 5.8 : 3.2, 0.34);
        this.spawnImpactSparks(pos.x, pos.y - 32, burstColor, def.isBoss ? 12 : 6, def.isBoss ? 350 : 240);
        this.spawnBurst(pos.x, pos.y - 32, burstColor, def.isBoss ? 12 : 6, 190);
        this.screenShake = Math.max(this.screenShake, def.isBoss ? 18 : def.isArmored ? 5.0 : 2.8);
        if (def.isBoss) {
          this.triggerHitstop(0.055);
          this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.42);
        }
        const killScore = e.isMini ? 35 : def.score;
        this.spawnFloatingText(pos.x, pos.y - 70, `+${killScore}`, 0xfff3b0);
        if (def.sunDrop > 0 && !e.isMini) {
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
      if (e.voltTimer > 0) e.voltTimer -= dt;
      if (e.shredTimer > 0) e.shredTimer -= dt;
      if (e.wardBrokenTimer > 0) e.wardBrokenTimer -= dt;
      if (e.hasteTimer > 0) e.hasteTimer -= dt;
      if (e.groundedTimer > 0) e.groundedTimer = Math.max(0, e.groundedTimer - dt);
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnFxTimer -= dt;
        e.burnTickTimer -= dt;
        if (e.burnTickTimer <= 0) {
          e.burnTickTimer = 0.5;
          const wardActive = e.hasWard && e.wardBrokenTimer <= 0;
          const shredActive = e.shredTimer > 0 || e.wardBrokenTimer > 0;
          const rawTick = Math.max(8, (e.burnDps || 24) * 0.5);
          const tickDmg = Math.max(4, Math.round(rawTick * (wardActive ? 0.5 : shredActive ? 1.35 : 1)));
          e.hp -= tickDmg;
          e.trailDelay = Math.max(e.trailDelay, 0.14);
          const bPos = gridToWorld(e.row + 0.48, e.colF);
          this.spawnDamageNumber(bPos.x + 10, bPos.y - (def.isBoss ? 132 : 94), tickDmg, 'fire', false, false, wardActive);
        }
        if (e.burnFxTimer <= 0 && this.particles.length < pCap) {
          e.burnFxTimer = 0.22;
          const bPos = gridToWorld(e.row + 0.52, e.colF);
          const emb = this.acquireFxSprite('dot', 0xff7b29, true);
          emb.position.set(bPos.x + (Math.random() - 0.5) * 24, bPos.y - 24 - Math.random() * 24);
          emb.scale.set(0.65);
          this.particles.push({
            x: emb.x,
            y: emb.y,
            vx: (Math.random() - 0.5) * 28,
            vy: -65 - Math.random() * 35,
            gravity: 0,
            life: 0.34,
            maxLife: 0.34,
            baseScale: 0.65,
            expandScale: 0,
            isRing: false,
            sprite: emb,
          });
        }
      } else {
        e.burnDps = 0;
      }

      if (def.isBoss && e.freezeTimer <= 0 && e.colF < COLS - 0.5) {
        e.slamTimer -= dt;
        if (e.slamTimer <= 0) {
          e.slamTimer = 8.5;
          this.triggerBossSlam(e);
        }
      }

      if (def.isSupport && e.freezeTimer <= 0 && e.colF < COLS - 0.4) {
        e.supportTimer -= dt;
        if (e.supportTimer <= 0) {
          e.supportTimer = 7.5;
          this.triggerKitsunePulse(e);
        }
      }

      // 🥁 Tanuki Trống Taiko: winds up for 1.3s beating its drum then lobs a Taiko Bomb at a backline plant!
      let isBombWinding = false;
      if (def.canBombard && e.freezeTimer <= 0 && e.colF >= 3.0 && e.colF <= COLS - 0.45) {
        if (e.bombWindup > 0) {
          isBombWinding = true;
          e.bombWindup -= dt;
          if (e.bombWindup <= 0) {
            const target = this.pickBacklineBombTarget(e.row);
            if (target) {
              const tPos = gridToWorld(e.row + 0.52, e.colF);
              this.spawnEnemyProjectile('taiko', tPos.x - 10, tPos.y - 44 * sc, target.row, target.col, 70, 0.9);
              this.spawnRing(tPos.x, tPos.y - 34, 0xffaa33, 18, 3.2, 0.28);
              this.spawnFloatingText(tPos.x, tPos.y - 90, '🥁 BOM TAIKO!', 0xffb74d, 0.86);
              sound.playHit('mortar');
            }
            e.bombTimer = 6.8;
          }
        } else {
          e.bombTimer -= dt;
          if (e.bombTimer <= 0) {
            const candidate = this.pickBacklineBombTarget(e.row);
            if (candidate) {
              e.bombWindup = 1.3;
              isBombWinding = true;
              const tPos = gridToWorld(e.row + 0.52, e.colF);
              this.spawnRing(tPos.x, tPos.y - 30, 0xff5a2b, 16, 3.6, 0.4);
              this.spawnFloatingText(tPos.x, tPos.y - 86, '🥁 ĐÙNG ĐÙNG!', 0xffe066, 0.84);
            } else {
              e.bombTimer = 2.0;
            }
          }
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

      const moveFactor = e.freezeTimer > 0 ? 0 : e.slowFactor * (e.hasteTimer > 0 ? 1.22 : 1);
      const isPhasingGhost = !!def.canPhase && e.groundedTimer <= 0;

      let vaultArcY = 0;
      if (e.vaultTimer > 0) {
        // 🤸 Kappa Ninja mid-air parabolic vault leap!
        e.vaultTimer = Math.max(0, e.vaultTimer - dt);
        const vp = 1 - e.vaultTimer / 0.52;
        e.colF = e.vaultStartCol + (e.vaultEndCol - e.vaultStartCol) * vp;
        vaultArcY = -Math.sin(vp * Math.PI) * 78 * sc;
        e.sprite.rotation = -vp * Math.PI * 2;
        e.attacking = false;
      } else if (isBombWinding) {
        // Tanuki pauses and shakes while beating the Taiko drum!
        e.attacking = false;
        e.sprite.rotation = Math.sin(this.elapsed * 32) * 0.16;
      } else {
        let blocker: PlantEntity | undefined;
        for (let pIdx = 0; pIdx < this.plants.length; pIdx++) {
          const p = this.plants[pIdx];
          // 👻 Phasing Ma Lồng Đèn flies straight through frontline plants (col > 1) unless grounded!
          if (isPhasingGhost && p.col > 1) continue;
          if (p.row === e.row && e.colF - (p.col + 0.55) < 0.56 && e.colF > p.col + 0.1) {
            blocker = p;
            break;
          }
        }

        // 🤸 Kappa Ninja Pole-Vault check when meeting its first blocker!
        if (blocker && def.canVault && !e.hasVaulted && e.freezeTimer <= 0) {
          const bPos = getCellCenter(blocker.row, blocker.col);
          if (blocker.type === 'wall') {
            // HARD COUNTER: Hiệp Sĩ Hạt Dẻ stops Kappa's leap cold & stuns it!
            e.hasVaulted = true;
            e.knockbackVel = 2.4;
            e.freezeTimer = Math.max(e.freezeTimer, 1.25);
            e.hitFlash = 0.16;
            sound.playHit('armor');
            this.spawnRing(bPos.x + 16, bPos.y - 36, 0xffe478, 16, 3.0, 0.28);
            this.spawnImpactSparks(bPos.x + 18, bPos.y - 36, 0xffe478, 6, 260, 0);
            this.spawnFloatingText(bPos.x, bPos.y - 84, '🛡 CHẶN NHẢY!', 0xffe066, 0.86);
          } else if (e.slowTimer > 0) {
            // FROST COUNTER: Chilled Kappa loses leap momentum!
            e.hasVaulted = true;
            this.spawnFloatingText(bPos.x, bPos.y - 80, '❄️ MẤT ĐÀ!', 0x7beeff, 0.84);
          } else {
            // Vaults right over the frontline unit into the backline!
            e.hasVaulted = true;
            e.vaultTimer = 0.52;
            e.vaultStartCol = e.colF;
            e.vaultEndCol = Math.max(0.25, blocker.col - 0.52);
            this.spawnRing(bPos.x + 20, bPos.y - 12, 0x66ffa8, 14, 2.8, 0.28);
            this.spawnFloatingText(bPos.x, bPos.y - 88, '🤸 NHẢY VỌT!', 0x80ffb8, 0.86);
            sound.playSwap();
            blocker = undefined;
          }
        }

        if (blocker) {
          e.attacking = true;
          if (moveFactor > 0) {
            blocker.hp -= e.damage * moveFactor * dt;
            blocker.hitFlash = 0.08;
            e.walkPhase += dt * 11 * moveFactor;
            e.sprite.rotation = Math.sin(e.walkPhase) * 0.12 - 0.08 + e.hitTilt;

            // Frost Leyline Tile: chills any Yokai biting a defender standing on it!
            if (this.getLeylineAt(blocker.row, blocker.col)?.kind === 'frost') {
              e.slowTimer = Math.max(e.slowTimer, 2.5);
              e.slowFactor = Math.min(e.slowFactor, 0.52);
            }

            // Iron Aegis Lv.2-3 visible golden thorns reflect & shield shockwave when Yokai bite Hiệp Sĩ Hạt Dẻ!
            if (aegisLv >= 2 && blocker.type === 'wall') {
              const reflectDps = aegisLv === 3 ? 75 : 35;
              e.hp -= reflectDps * dt;
              e.thornsFxTimer -= dt;
              if (e.thornsFxTimer <= 0) {
                e.thornsFxTimer = 0.48;
                this.markBoonProc('iron_aegis');
                const bPos = getCellCenter(blocker.row, blocker.col);
                this.spawnRing(bPos.x + 18, bPos.y - 34, 0xffe478, 12, 2.3, 0.22);
                this.spawnImpactSparks(bPos.x + 22, bPos.y - 34, 0xffe478, 4, 210, 0);
              }
              if (aegisLv === 3 && Math.random() < dt * 2.5) {
                e.knockbackVel = Math.max(e.knockbackVel, 1.4 * (1 - def.knockbackResist));
              }
            }
          }
        } else if (e.vaultTimer <= 0) {
          e.attacking = false;
          e.colF -= e.speed * moveFactor * dt;
          e.walkPhase += dt * (e.type === 'kappa' ? 10 : 6.5) * moveFactor;
          e.sprite.rotation = Math.sin(e.walkPhase) * 0.075 + e.hitTilt;
        }
      }

      const pos = gridToWorld(e.row + 0.56, e.colF);
      const floatY =
        e.vaultTimer > 0
          ? vaultArcY
          : def.isFlying
            ? (e.groundedTimer > 0 ? -8 : -28 + Math.sin(this.elapsed * 3.4 + e.id) * 8)
            : Math.abs(Math.sin(e.walkPhase)) * -6;
      e.container.position.set(pos.x, pos.y + 8 + floatY);
      e.shadow.position.set(0, -floatY);
      e.container.zIndex = pos.y + 8;
      const sx = baseScale * (1 - e.hitSquash * 0.3);
      const sy = baseScale * (1 + e.hitSquash * 0.26);
      e.sprite.scale.set(sx, sy);
      e.sprite.alpha = isPhasingGhost ? 0.62 + Math.sin(this.elapsed * 7 + e.id) * 0.1 : 1;

      e.frontShieldSprite.visible = e.frontShieldHp > 0;
      if (e.frontShieldSprite.visible) {
        e.frontShieldSprite.position.set(-28 * sc, -36 * sc);
        e.frontShieldSprite.scale.set(sc * 0.95);
        e.frontShieldSprite.rotation = e.sprite.rotation * 0.6;
      }
      e.motherRing.visible = !!e.isMother;
      if (e.motherRing.visible) {
        const mp = 0.94 + Math.sin(this.elapsed * 5 + e.id) * 0.08;
        e.motherRing.position.set(0, -floatY + 2);
        e.motherRing.scale.set(sc * mp, sc * mp);
      }

      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.flashSprite.visible = e.hitFlash > 0;
        e.flashSprite.scale.set(sx, sy);
        e.flashSprite.rotation = e.sprite.rotation;
        e.flashSprite.alpha = Math.min(0.92, e.hitFlash * 6.2);
        e.flashSprite.tint = e.hpTrailCrit > 0 ? 0xfff2a8 : 0xffffff;
      } else {
        e.flashSprite.visible = false;
      }

      const wardActive = e.hasWard && e.wardBrokenTimer <= 0;
      const shredActive = e.shredTimer > 0 || e.wardBrokenTimer > 0;

      e.sprite.tint =
        isBombWinding
          ? 0xffcf70
          : e.freezeTimer > 0
            ? 0x54d8ff
            : e.slowTimer > 0
              ? 0x8ae8ff
              : e.burnTimer > 0
                ? 0xffb380
                : e.voltTimer > 0
                  ? 0xf5ff94
                  : e.blossomTimer > 0
                    ? 0xffb3dc
                    : e.hasteTimer > 0
                      ? 0xc8f4ff
                      : wardActive
                        ? 0xe9dcff
                        : 0xffffff;

      // Delayed White-Drain HP Bar + Elemental Ward & Aura Badges (ZERO Graphics rebuild cost!)
      const clampedHp = Math.max(0, e.hp);
      if (e.trailHp < clampedHp) {
        e.trailHp = clampedHp;
      } else if (e.trailHp > clampedHp) {
        if (e.trailDelay > 0) {
          e.trailDelay = Math.max(0, e.trailDelay - dt);
        } else {
          const drainRate = Math.max(e.maxHp * 0.55, (e.trailHp - clampedHp) * 5.6);
          e.trailHp = Math.max(clampedHp, e.trailHp - drainRate * dt);
        }
      }
      if (e.hpShake > 0) e.hpShake = Math.max(0, e.hpShake - dt);
      if (e.hpTrailCrit > 0) e.hpTrailCrit = Math.max(0, e.hpTrailCrit - dt);

      const auraCode =
        e.slowTimer > 0 ? 1 : e.burnTimer > 0 ? 2 : e.voltTimer > 0 ? 3 : e.blossomTimer > 0 ? 4 : 0;
      const wardCode = wardActive ? 1 : shredActive ? 2 : 0;
      const showBar =
        clampedHp < e.maxHp || e.trailHp > clampedHp + 0.5 || e.type === 'boss' || wardCode > 0 || auraCode > 0;
      const barState =
        Math.round(clampedHp) * 100000 +
        Math.round(e.trailHp) * 10 +
        auraCode +
        wardCode * 16 +
        (e.hpTrailCrit > 0 ? 64 : 0);

      if (barState !== e.lastDrawnHp || e.hpShake > 0) {
        e.lastDrawnHp = barState;
        e.hpBg.visible = showBar;
        e.hpTrail.visible = showBar && e.trailHp > clampedHp + 0.5;
        e.hpFill.visible = showBar;
        e.wardIcon.visible = wardCode > 0;
        if (wardCode === 1) {
          e.wardIcon.texture = this.vfxTex.aura_ward;
        } else if (wardCode === 2) {
          e.wardIcon.texture = this.vfxTex.aura_shred;
        }
        e.auraIcon.visible = auraCode > 0;
        if (auraCode === 1) e.auraIcon.texture = this.vfxTex.aura_ice;
        else if (auraCode === 2) e.auraIcon.texture = this.vfxTex.aura_fire;
        else if (auraCode === 3) e.auraIcon.texture = this.vfxTex.aura_volt;
        else if (auraCode === 4) e.auraIcon.texture = this.vfxTex.aura_blossom;

        if (showBar) {
          const innerW = e.hpBarWidth - 3;
          const hpRatio = Math.max(0, clampedHp / e.maxHp);
          const trailRatio = Math.max(hpRatio, Math.min(1, e.trailHp / e.maxHp));
          e.hpFill.width = innerW * hpRatio;
          e.hpFill.tint = wardActive ? 0xa584ff : shredActive ? 0xff7b2e : e.slowTimer > 0 ? 0x52d6ff : 0xff4949;
          e.hpTrail.width = innerW * trailRatio;
          e.hpTrail.tint = e.hpTrailCrit > 0 ? 0xfff1a6 : 0xffffff;

          const shakeMag = e.hpShake > 0 ? (e.hpShake / 0.24) * 4.5 : 0;
          const ox = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
          const oy = shakeMag > 0 ? (Math.random() - 0.5) * 1.4 * shakeMag : 0;
          e.hpBg.position.set(ox, e.hpBarY + oy);
          e.hpTrail.position.set(-e.hpBarWidth * 0.5 + 1.5 + ox, e.hpBarY + oy);
          e.hpFill.position.set(-e.hpBarWidth * 0.5 + 1.5 + ox, e.hpBarY + oy);
          e.wardIcon.position.set(-e.hpBarWidth * 0.5 - 11 + ox, e.hpBarY + oy);
          e.auraIcon.position.set(e.hpBarWidth * 0.5 + 11 + ox, e.hpBarY + oy);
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

      const laneEnemies = this.enemiesByRow[l.row];
      for (let i = 0; i < laneEnemies.length; i++) {
        const e = laneEnemies[i];
        if (Math.abs(e.colF - l.colF) < 0.78) {
          e.hp = 0;
        }
      }
      if (Math.random() < 0.5) {
        this.spawnBurst(pos.x - 16, pos.y - 12, 0xffd166, 2, 95);
      }

      if (l.colF > COLS + 1.45) {
        l.active = false;
        l.container.visible = false;
      }
    }
  }

  private updateSunOrbs(dt: number): void {
    const gsScale = this.getBoonLevel('golden_sun') > 0 ? 0.88 : 0.76;
    const pCap = this.getParticleCap();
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
        orb.container.scale.set((1.08 - ease * 0.56) * gsScale);
        orb.container.alpha = 1 - ease * 0.25;

        orb.sparkTimer -= dt;
        if (orb.sparkTimer <= 0 && this.particles.length < pCap) {
          orb.sparkTimer = 0.06;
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
        const popScale = (1 + Math.sin(p * Math.PI) * 0.18 - (1 - p) * (1 - p) * 0.72) * gsScale;
        orb.container.scale.set(popScale);
      } else {
        orb.container.scale.set((1 + Math.sin(orb.age * 4.2) * 0.045) * gsScale);
      }

      orb.sparkTimer -= dt;
      if (orb.sparkTimer <= 0 && this.particles.length < pCap * 0.85) {
        orb.sparkTimer = this.isMobile ? 0.6 : 0.42;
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
      if (pt.rotSpeed) {
        pt.sprite.rotation += pt.rotSpeed * dt;
      } else if (pt.alignVelocity && (Math.abs(pt.vx) > 2 || Math.abs(pt.vy) > 2)) {
        pt.sprite.rotation = Math.atan2(pt.vy, pt.vx);
      }
      const t = pt.life / pt.maxLife;
      pt.sprite.alpha = t;
      if (pt.isRing) {
        pt.sprite.scale.set(pt.baseScale * (1 + (1 - t) * pt.expandScale));
      } else if (pt.sprite.texture !== this.vfxTex.lightning_seg) {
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
      const pop = elapsed < 0.14 ? 1.32 - (elapsed / 0.14) * 0.32 : 1.0;
      ft.sprite.scale.set(pop * ft.baseScale);
      ft.sprite.alpha = Math.min(1, (ft.life / ft.maxLife) * 1.45);
    }

    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const dn = this.damageNumbers[i];
      dn.life -= dt;
      if (dn.life <= 0) {
        this.releaseDamageText(dn);
        this.damageNumbers.splice(i, 1);
        continue;
      }
      dn.vy += dn.gravity * dt;
      dn.x += dn.vx * dt;
      dn.y += dn.vy * dt;
      dn.text.position.set(dn.x, dn.y);
      const elapsed = dn.maxLife - dn.life;
      let sc = dn.baseScale;
      if (dn.isCrit) {
        if (elapsed < 0.08) {
          sc = dn.baseScale * (1.78 - (elapsed / 0.08) * 0.58);
        } else if (elapsed < 0.18) {
          sc = dn.baseScale * (1.2 - ((elapsed - 0.08) / 0.1) * 0.2);
        }
      } else if (elapsed < 0.09) {
        sc = dn.baseScale * (1.28 - (elapsed / 0.09) * 0.28);
      }
      dn.text.scale.set(sc);
      const ratio = dn.life / dn.maxLife;
      dn.text.alpha = ratio < 0.35 ? ratio / 0.35 : 1;
    }
  }

  private emitHud(): void {
    this.syncTickerFps();
    this.updatePlacementGuide();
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

    const recentBoonProcs: BoonId[] = [];
    for (const [bid, ts] of Object.entries(this.boonProcAt)) {
      if (ts !== undefined && this.elapsed - ts <= 0.5) {
        recentBoonProcs.push(bid as BoonId);
      }
    }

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
      hoveredLeyline: this.hoveredLeyline,
      shovelSelected: this.shovelSelected,
      moveSelected: this.moveSelected,
      moveCooldown: this.prepTimer > 0 ? 0 : Math.min(1, this.moveCooldown / Math.max(0.1, this.getMoveCooldownDuration())),
      spirit: Math.round(this.spirit),
      ultAiming: this.ultAiming,
      boonLevels: { ...this.boonLevels },
      boonOffers: this.boonOffers,
      boonRerollCost: this.boonRerollCost,
      recentBoonProcs,
      prepActive: this.prepTimer > 0,
      prepRemaining: this.prepTimer,
      prepTotal: this.prepTotal,
      prepNextWaveLabel: this.prepNextWaveLabel,
      prepEarlyBonus: this.getPrepEarlyBonus(),
      speed: this.speed,
      muted: sound.muted,
      bgmEnabled: sound.bgmEnabled,
      cooldowns: cooldownRatios,
      rendererName: this.rendererName,
    });
  }
}
