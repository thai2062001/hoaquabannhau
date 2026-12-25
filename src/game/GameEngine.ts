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
  COLS,
  ENEMIES,
  getCellCenter,
  getCellPolygon,
  gridToWorld,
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
import { EndStats, EnemyId, GameMode, HudSnapshot, PlantId, StageId } from './types';

interface PlantEntity {
  id: number;
  type: PlantId;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  timer: number;
  burstRemaining: number;
  burstTimer: number;
  recoil: number;
  bobPhase: number;
  fuseTimer: number;
  hitFlash: number;
  container: Container;
  sprite: Sprite;
  shadow: Graphics;
  hpBar: Graphics;
}

interface EnemyEntity {
  id: number;
  type: EnemyId;
  row: number;
  colF: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  knockbackVel: number;
  hitTilt: number;
  slowTimer: number;
  slowFactor: number;
  hitFlash: number;
  attacking: boolean;
  walkPhase: number;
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
  slowFactor: number;
  slowDuration: number;
  splashRadius: number;
  // Parabolic arc fields (for sakura mortar)
  height: number;
  vy: number;
  gravity: number;
  trailTimer: number;
  sprite: Graphics;
  shadow?: Graphics;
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
  container: Container;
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
  life: number;
  maxLife: number;
  scale: number;
  isRing: boolean;
  gfx: Graphics;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: Text;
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
  private ghostSprite: Sprite | null = null;
  private bgSprite: Sprite | null = null;
  private beamGfx: Graphics | null = null;
  private gridGuide: Graphics | null = null;
  private textures: Record<string, Texture> = {};

  private mode: GameMode = 'title';
  private stage: StageId = 'spring';
  private rendererName = 'WebGL2';
  private speed: 1 | 2 = 1;
  private sun = 175;
  private score = 0;
  private kills = 0;
  private sunCollected = 0;
  private selectedPlant: PlantId | null = 'sun';
  private shovelSelected = false;
  private cooldowns: Record<PlantId, number> = {
    sun: 0,
    pea: 0,
    ice: 0,
    wasabi: 0,
    mortar: 0,
    wall: 0,
    chili: 0,
  };

  private nextId = 1;
  private plants: PlantEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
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
    this.totalToSpawn = WAVES.reduce((acc, w) => acc + w.count, 0);
  }

  public async init(): Promise<void> {
    this.app = new Application();
    await this.app.init({
      width: WORLD_W,
      height: WORLD_H,
      preference: 'webgl',
      antialias: true,
      backgroundColor: 0x3b5832,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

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
    this.rootContainer.addChild(
      this.bgLayer,
      this.gridLayer,
      this.shadowLayer,
      this.entityLayer,
      this.fxLayer,
      this.sunLayer,
      this.atmosphereLayer,
    );
    this.entityLayer.sortableChildren = true;

    await this.loadAssets();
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

  private buildBackgroundAndGrid(): void {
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
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const poly = getCellPolygon(r, c);
        this.gridGuide.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) this.gridGuide.lineTo(poly[i].x, poly[i].y);
        this.gridGuide.closePath();
        this.gridGuide.stroke({
          color: this.stage === 'winter' ? 0x5c8ab8 : this.stage === 'night' ? 0xcce3ff : 0xffffff,
          alpha: this.stage === 'winter' ? 0.16 : this.stage === 'night' ? 0.11 : 0.08,
          width: 1,
        });
      }
    }
  }

  private buildAtmosphere(): void {
    this.atmosphereLayer.removeChildren();
    this.atmosParticles = [];

    const mode = STAGES[this.stage].atmosphere;
    const count = mode === 'snow' ? 42 : mode === 'firefly' ? 30 : 26;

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
      this.hoverCell = worldToCell(pt.x, pt.y);
      this.updateHoverVisual();
    });

    canvas.addEventListener('pointerleave', () => {
      this.hoverCell = null;
      this.updateHoverVisual();
    });

    canvas.addEventListener('pointerdown', (e) => {
      sound.unlock();
      if (this.mode !== 'playing') return;
      const pt = toWorld(e.clientX, e.clientY);

      for (let i = this.sunOrbs.length - 1; i >= 0; i--) {
        const orb = this.sunOrbs[i];
        if (orb.collecting) continue;
        const dx = pt.x - orb.x;
        const dy = pt.y - orb.y;
        if (dx * dx + dy * dy <= 44 * 44) {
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

      if (this.selectedPlant) {
        this.tryPlacePlant(this.selectedPlant, cell.row, cell.col);
      }
    });
  }

  private setupVisibilityPause(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode === 'playing') {
        this.setPaused(true);
      }
    });
  }

  // ==================== PUBLIC CONTROLS ====================
  public startGame(): void {
    sound.unlock();
    const stageDef = STAGES[this.stage];
    setActiveLawnQuad(stageDef.lawnQuad);
    this.clearEntities();
    this.mode = 'playing';
    this.sun = stageDef.startingSun;
    this.score = 0;
    this.kills = 0;
    this.sunCollected = 0;
    this.speed = 1;
    this.selectedPlant = 'sun';
    this.shovelSelected = false;
    PLANT_ORDER.forEach((id) => {
      this.cooldowns[id] = 0;
    });

    this.waveIndex = 0;
    this.spawnedInWave = 0;
    this.waveSpawnTimer = 2.8;
    this.waveCooldownTimer = 0;
    this.totalSpawned = 0;
    this.skySunTimer = this.stage === 'night' ? 4.8 : 3.2;
    this.screenShake = 0;
    this.hitstopTimer = 0;

    this.spawnLanterns();
    sound.playWaveHorn();
    this.callbacks.onBanner(`${stageDef.icon} ${stageDef.name} — ${WAVES[0].label ?? 'Sẵn sàng!'}`, 2400);
    this.emitHud();
  }

  public returnToTitle(): void {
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

  public selectPlant(id: PlantId): void {
    sound.unlock();
    this.shovelSelected = false;
    this.selectedPlant = this.selectedPlant === id ? null : id;
    this.updateHoverVisual();
    this.emitHud();
  }

  public toggleShovel(): void {
    sound.unlock();
    this.shovelSelected = !this.shovelSelected;
    if (this.shovelSelected) this.selectedPlant = null;
    this.updateHoverVisual();
    this.emitHud();
  }

  private clearEntities(): void {
    this.shadowLayer.removeChildren();
    this.entityLayer.removeChildren();
    this.fxLayer.removeChildren();
    this.sunLayer.removeChildren();
    this.plants = [];
    this.enemies = [];
    this.projectiles = [];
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

    if (this.mode !== 'playing' || !this.hoverCell) return;
    const { row, col } = this.hoverCell;
    const poly = getCellPolygon(row, col);
    const occupied = this.plants.some((p) => p.row === row && p.col === col);

    this.hoverGfx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) this.hoverGfx.lineTo(poly[i].x, poly[i].y);
    this.hoverGfx.closePath();

    if (this.shovelSelected) {
      this.hoverGfx.fill({ color: occupied ? 0xff4c4c : 0xffffff, alpha: occupied ? 0.34 : 0.12 });
      this.hoverGfx.stroke({ color: occupied ? 0xff2b2b : 0xffffff, alpha: 0.78, width: 2.5 });
      return;
    }

    if (this.selectedPlant) {
      const def = PLANTS[this.selectedPlant];
      const canPlace = !occupied && this.sun >= def.cost && this.cooldowns[def.id] <= 0;
      this.hoverGfx.fill({ color: canPlace ? 0xffe97d : 0xff5a5a, alpha: canPlace ? 0.3 : 0.25 });
      this.hoverGfx.stroke({ color: canPlace ? 0xffffff : 0xff2e2e, alpha: 0.85, width: 2.5 });

      const center = getCellCenter(row, col);
      this.ghostSprite.texture = this.textures[def.id];
      this.ghostSprite.position.set(center.x, center.y + 8);
      this.ghostSprite.scale.set(rowScale(row) * this.getPlantScale(def.id));
      this.ghostSprite.alpha = canPlace ? 0.56 : 0.28;
      this.ghostSprite.visible = true;
    }
  }

  private getPlantScale(id: PlantId): number {
    const tex = this.textures[id];
    const targetH = id === 'chili' ? 98 : id === 'wall' ? 88 : id === 'wasabi' ? 98 : 94;
    return targetH / Math.max(1, tex.height);
  }

  private getEnemyScale(id: EnemyId): number {
    const tex = this.textures[id];
    const targetH = id === 'boss' ? 132 : id === 'tanuki' ? 106 : id === 'beetle' ? 102 : 90;
    return (targetH / Math.max(1, tex.height)) * ENEMIES[id].scale;
  }

  private tryPlacePlant(id: PlantId, row: number, col: number): void {
    const def = PLANTS[id];
    if (this.sun < def.cost || this.cooldowns[id] > 0) return;
    if (this.plants.some((p) => p.row === row && p.col === col)) return;

    this.sun -= def.cost;
    this.cooldowns[id] = def.cooldown;

    const pos = getCellCenter(row, col);
    const sc = rowScale(row);
    const container = new Container();
    container.position.set(pos.x, pos.y + 8);
    container.zIndex = pos.y + 4;

    const shadow = new Graphics();
    shadow.ellipse(0, 0, 30 * sc, 11 * sc);
    shadow.fill({ color: 0x1a2812, alpha: 0.34 });
    container.addChild(shadow);

    const sprite = new Sprite(this.textures[id]);
    sprite.anchor.set(0.5, 0.92);
    const baseScale = sc * this.getPlantScale(id);
    sprite.scale.set(baseScale * 1.24, baseScale * 0.72);
    container.addChild(sprite);

    const hpBar = new Graphics();
    hpBar.position.set(0, -106 * sc);
    container.addChild(hpBar);

    this.entityLayer.addChild(container);
    this.plants.push({
      id: this.nextId++,
      type: id,
      row,
      col,
      hp: def.hp,
      maxHp: def.hp,
      timer: id === 'sun' ? 2.2 : 0.45,
      burstRemaining: 0,
      burstTimer: 0,
      recoil: 0.32,
      bobPhase: Math.random() * Math.PI * 2,
      fuseTimer: def.isExplosive ? 0.5 : 0,
      hitFlash: 0,
      container,
      sprite,
      shadow,
      hpBar,
    });

    sound.playPlant();
    this.spawnRing(pos.x, pos.y - 2, 0xc8ff9e, 14, 1.8, 0.25);
    this.spawnBurst(pos.x, pos.y - 10, 0x9bf075, 12, 135);
    this.updateHoverVisual();
    this.emitHud();
  }

  private removePlantAt(row: number, col: number): void {
    const idx = this.plants.findIndex((p) => p.row === row && p.col === col);
    if (idx === -1) return;
    const p = this.plants[idx];
    this.entityLayer.removeChild(p.container);
    this.plants.splice(idx, 1);
    this.shovelSelected = false;
    sound.playShovel();
    const pos = getCellCenter(row, col);
    this.spawnBurst(pos.x, pos.y - 18, 0xd8c3a5, 10, 110);
    this.updateHoverVisual();
    this.emitHud();
  }

  private spawnEnemy(type: EnemyId, row?: number): void {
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

    this.entityLayer.addChild(container);
    this.enemies.push({
      id: this.nextId++,
      type,
      row: r,
      colF,
      hp: def.hp,
      maxHp: def.hp,
      speed: def.speed,
      damage: def.damage,
      knockbackVel: 0,
      hitTilt: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      attacking: false,
      walkPhase: Math.random() * Math.PI * 2,
      container,
      sprite,
      shadow,
      hpBar,
    });
  }

  private spawnSunOrb(x: number, y: number, targetY: number, value: number, popped = false): void {
    const container = new Container();
    const glow = new Graphics();
    glow.circle(0, 0, 28);
    glow.fill({ color: 0xffdf6b, alpha: 0.34 });
    const core = new Graphics();
    core.circle(0, 0, 17);
    core.fill({ color: 0xffc414 });
    core.stroke({ color: 0xfff8cc, width: 3 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      core.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      core.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
    }
    core.stroke({ color: 0xffd54f, width: 3 });
    container.addChild(glow, core);
    container.position.set(x, y);
    this.sunLayer.addChild(container);

    this.sunOrbs.push({
      x,
      y,
      targetY,
      vx: popped ? (Math.random() - 0.5) * 85 : 0,
      vy: popped ? -165 : 46,
      value,
      age: 0,
      lifetime: 10.5,
      collecting: false,
      collectProgress: 0,
      startX: x,
      startY: y,
      container,
    });
  }

  private collectSun(orb: SunOrbEntity): void {
    orb.collecting = true;
    orb.collectProgress = 0;
    orb.startX = orb.x;
    orb.startY = orb.y;
    this.sun += orb.value;
    this.sunCollected += orb.value;
    sound.playSun();
    this.spawnRing(orb.x, orb.y, 0xffe87d, 14, 2.2, 0.28);
    this.spawnFloatingText(orb.x, orb.y - 12, `+${orb.value}`, 0xffd84d);
    this.emitHud();
  }

  private spawnProjectile(plant: PlantEntity, isSecondBurst = false): void {
    const def = PLANTS[plant.type];
    const kind: ProjectileEntity['kind'] =
      plant.type === 'ice' ? 'ice' : plant.type === 'wasabi' ? 'wasabi' : plant.type === 'mortar' ? 'mortar' : 'pea';
    const isIce = kind === 'ice';

    const gfx = new Graphics();
    let shadow: Graphics | undefined;

    const colF = plant.col + 0.82;
    const sc = rowScale(plant.row);
    const pos = gridToWorld(plant.row + 0.42, colF);

    if (kind === 'mortar') {
      // Plump glowing pink sakura petal bomb
      gfx.circle(0, 0, 15);
      gfx.fill({ color: 0xffb7cf, alpha: 0.42 });
      gfx.circle(0, 0, 10.5);
      gfx.fill({ color: 0xff6b9d });
      gfx.stroke({ color: 0xfff0f5, width: 2.5 });
      gfx.position.set(pos.x, pos.y - 54 * sc);

      shadow = new Graphics();
      shadow.ellipse(0, 0, 11 * sc, 4.5 * sc);
      shadow.fill({ color: 0x241418, alpha: 0.28 });
      shadow.position.set(pos.x, pos.y + 8);
      this.shadowLayer.addChild(shadow);

      // Find nearest enemy in lane for nice parabolic targeting
      const target = this.enemies
        .filter((e) => e.row === plant.row && e.colF > plant.col + 0.4)
        .sort((a, b) => a.colF - b.colF)[0];
      const distCols = target ? Math.max(1.2, Math.min(8.2, target.colF - colF)) : 4.2;
      const flightTime = 0.72 + distCols * 0.055;
      const speed = distCols / flightTime;
      const gravity = 820;
      const vy = -0.5 * gravity * flightTime - 45;

      this.fxLayer.addChild(gfx);
      this.projectiles.push({
        kind,
        row: plant.row,
        colF,
        damage: def.damage ?? 58,
        speed,
        knockback: def.knockback ?? 0.28,
        isIce: false,
        slowFactor: 1,
        slowDuration: 0,
        splashRadius: def.splashRadius ?? 1.25,
        height: 44 * sc,
        vy,
        gravity,
        trailTimer: 0,
        sprite: gfx,
        shadow,
      });

      plant.recoil = 0.34;
      this.screenShake = Math.max(this.screenShake, 2.4);
      this.spawnRing(pos.x, pos.y - 54 * sc, 0xffd0e0, 8, 2.4, 0.22);
      this.spawnBurst(pos.x, pos.y - 54 * sc, 0xffa6c4, 7, 130);
      sound.playShoot('mortar');
      return;
    }

    // Straight high-velocity shot (pea, ice, wasabi)
    const color = isIce ? 0x45d2ff : kind === 'wasabi' ? 0x8dff3b : 0x52c734;
    const glowColor = isIce ? 0x9cf2ff : kind === 'wasabi' ? 0xd9ff70 : 0x9cff6b;
    gfx.circle(0, 0, kind === 'wasabi' ? 13 : 12);
    gfx.fill({ color: glowColor, alpha: 0.42 });
    gfx.circle(0, 0, kind === 'wasabi' ? 9 : 8.5);
    gfx.fill({ color });
    gfx.stroke({ color: 0xf4ffea, width: 2 });

    const yOffset = (isSecondBurst ? 45 : 38) * sc;
    gfx.position.set(pos.x, pos.y - yOffset);
    this.fxLayer.addChild(gfx);

    this.projectiles.push({
      kind,
      row: plant.row,
      colF,
      damage: def.damage ?? 28,
      speed: def.projectileSpeed ?? 6.1,
      knockback: def.knockback ?? 0.14,
      isIce,
      slowFactor: def.slowFactor ?? 1,
      slowDuration: def.slowDuration ?? 0,
      splashRadius: 0,
      height: 0,
      vy: 0,
      gravity: 0,
      trailTimer: 0,
      sprite: gfx,
    });

    plant.recoil = kind === 'wasabi' ? 0.28 : 0.24;
    this.screenShake = Math.max(this.screenShake, kind === 'wasabi' ? 1.5 : 0.9);
    // Muzzle flash ring + sparks
    this.spawnRing(pos.x + 6, pos.y - yOffset, glowColor, 6, 2.0, 0.16);
    this.spawnBurst(pos.x + 8, pos.y - yOffset, glowColor, 4, 110);
    sound.playShoot(kind);
  }

  private triggerChiliExplosion(plant: PlantEntity): void {
    const def = PLANTS.chili;
    const center = getCellCenter(plant.row, plant.col);
    sound.playExplosion();
    this.screenShake = 20;
    this.hitstopTimer = 0.045;

    this.spawnRing(center.x, center.y - 26, 0xffd166, 28, 6.2, 0.44);
    this.spawnRing(center.x, center.y - 26, 0xff542e, 18, 4.8, 0.34);
    this.spawnBurst(center.x, center.y - 30, 0xff542e, 34, 340);
    this.spawnBurst(center.x, center.y - 30, 0xffd166, 22, 260);
    this.spawnBurst(center.x, center.y - 30, 0xfff5c0, 10, 180);

    for (const enemy of this.enemies) {
      if (Math.abs(enemy.row - plant.row) <= 1 && Math.abs(enemy.colF - (plant.col + 0.5)) <= 1.95) {
        this.damageEnemy(enemy, def.damage ?? 480, false, 0.65);
        const epos = gridToWorld(enemy.row + 0.4, enemy.colF);
        this.spawnFloatingText(epos.x, epos.y - 68, `-${def.damage}`, 0xff7043);
      }
    }

    const idx = this.plants.indexOf(plant);
    if (idx !== -1) {
      this.entityLayer.removeChild(plant.container);
      this.plants.splice(idx, 1);
    }
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, isIce: boolean, knockbackImpulse: number): void {
    const def = ENEMIES[enemy.type];
    enemy.hp -= dmg;
    enemy.hitFlash = 0.11;
    // Physical knockback scaled by enemy mass/resistance
    const effectiveImpulse = knockbackImpulse * (1 - def.knockbackResist);
    enemy.knockbackVel = Math.max(enemy.knockbackVel, effectiveImpulse * 5.2);
    enemy.hitTilt = 0.18 * (1 - def.knockbackResist * 0.5);

    if (isIce) {
      enemy.slowTimer = Math.max(enemy.slowTimer, PLANTS.ice.slowDuration ?? 3.5);
      enemy.slowFactor = PLANTS.ice.slowFactor ?? 0.45;
    }
  }

  private spawnRing(x: number, y: number, color: number, radius: number, expandScale: number, duration: number): void {
    const ring = new Graphics();
    ring.circle(0, 0, radius);
    ring.stroke({ color, width: 5, alpha: 0.92 });
    ring.position.set(x, y);
    this.fxLayer.addChild(ring);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: duration,
      maxLife: duration,
      scale: expandScale,
      isRing: true,
      gfx: ring,
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.85) * speed;
      const g = new Graphics();
      const r = 3.2 + Math.random() * 4.8;
      g.circle(0, 0, r);
      g.fill({ color, alpha: 0.95 });
      g.position.set(x, y);
      this.fxLayer.addChild(g);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 70,
        gravity: 380,
        life: 0.32 + Math.random() * 0.28,
        maxLife: 0.6,
        scale: 1,
        isRing: false,
        gfx: g,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: number): void {
    const text = new Text({
      text: label,
      style: {
        fontFamily: 'Baloo 2, sans-serif',
        fontSize: 22,
        fontWeight: '800',
        fill: color,
        stroke: { color: 0x2b190d, width: 4 },
      },
    });
    text.anchor.set(0.5);
    text.position.set(x, y);
    this.fxLayer.addChild(text);
    this.floatingTexts.push({ x, y, vy: -58, life: 0.78, maxLife: 0.78, text });
  }

  // ==================== MAIN UPDATE LOOP ====================
  private update(rawDt: number): void {
    this.elapsed += rawDt;
    this.updateAtmosphere(rawDt);

    if (this.mode !== 'playing') return;

    // Micro hitstop for juicy explosions
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      return;
    }

    const dt = rawDt * this.speed;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - rawDt * 48);
      this.rootContainer.position.set(
        (Math.random() - 0.5) * this.screenShake,
        (Math.random() - 0.5) * this.screenShake,
      );
    } else {
      this.rootContainer.position.set(0, 0);
    }

    for (const id of PLANT_ORDER) {
      if (this.cooldowns[id] > 0) {
        this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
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
    this.updateEnemies(dt);
    this.updateLanterns(dt);
    this.updateSunOrbs(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.waveIndex >= WAVES.length && this.enemies.length === 0) {
      this.mode = 'victory';
      sound.playFanfare(true);
      this.callbacks.onGameEnd(true, {
        kills: this.kills,
        score: this.score,
        sunCollected: this.sunCollected,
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
    if (this.waveIndex >= WAVES.length) return;
    if (this.waveCooldownTimer > 0) {
      this.waveCooldownTimer -= dt;
      return;
    }

    const wave = WAVES[this.waveIndex];
    this.waveSpawnTimer -= dt;
    if (this.waveSpawnTimer <= 0) {
      if (this.spawnedInWave < wave.count) {
        this.spawnEnemy(wave.enemy);
        if (wave.mix && wave.mix.length > 0 && Math.random() < 0.5) {
          const extra = wave.mix[Math.floor(Math.random() * wave.mix.length)];
          this.spawnEnemy(extra);
        }
        this.spawnedInWave++;
        this.totalSpawned++;
        this.waveSpawnTimer = wave.interval * (0.85 + Math.random() * 0.3);
      } else {
        this.waveIndex++;
        this.spawnedInWave = 0;
        this.waveCooldownTimer = 5.0;
        if (this.waveIndex < WAVES.length) {
          sound.playWaveHorn();
          this.callbacks.onBanner(WAVES[this.waveIndex].label ?? `Đợt ${this.waveIndex + 1}!`, 2400);
          this.waveSpawnTimer = 1.6;
        }
      }
    }
  }

  private updatePlants(dt: number): void {
    for (let i = this.plants.length - 1; i >= 0; i--) {
      const p = this.plants[i];
      const def = PLANTS[p.type];
      const sc = rowScale(p.row);
      const baseScale = sc * this.getPlantScale(p.type);

      p.bobPhase += dt * 4.0;
      p.recoil = Math.max(0, p.recoil - dt * 1.9);
      const squashX = 1 + p.recoil * 0.65;
      const squashY = 1 - p.recoil * 0.45 + Math.sin(p.bobPhase) * 0.036;
      p.sprite.scale.set(baseScale * squashX, baseScale * squashY);

      if (p.hitFlash > 0) {
        p.hitFlash -= dt;
        p.sprite.tint = 0xffaaaa;
      } else {
        p.sprite.tint = 0xffffff;
      }

      p.hpBar.clear();
      if (p.hp < p.maxHp) {
        const ratio = Math.max(0, p.hp / p.maxHp);
        p.hpBar.roundRect(-24, 0, 48, 7, 3);
        p.hpBar.fill({ color: 0x2a1c12, alpha: 0.72 });
        p.hpBar.roundRect(-22, 1.5, 44 * ratio, 4, 2);
        p.hpBar.fill({ color: ratio > 0.45 ? 0x62d95c : 0xf05245 });
      }

      if (p.hp <= 0) {
        const pos = getCellCenter(p.row, p.col);
        this.spawnBurst(pos.x, pos.y - 20, 0x7cb342, 10, 115);
        this.entityLayer.removeChild(p.container);
        this.plants.splice(i, 1);
        continue;
      }

      if (def.isExplosive) {
        p.fuseTimer -= dt;
        p.sprite.rotation = Math.sin(this.elapsed * 46) * 0.16;
        p.sprite.tint = p.fuseTimer < 0.2 ? 0xffe066 : 0xffffff;
        if (p.fuseTimer <= 0) {
          this.triggerChiliExplosion(p);
        }
        continue;
      }

      // Handle twin-shot follow-up burst (Wasabi Song Pháo)
      if (p.burstRemaining > 0) {
        p.burstTimer -= dt;
        if (p.burstTimer <= 0) {
          p.burstRemaining--;
          p.burstTimer = 0.14;
          this.spawnProjectile(p, true);
        }
      }

      if (p.type === 'sun') {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.timer = def.sunInterval ?? 6.4;
          const pos = getCellCenter(p.row, p.col);
          this.spawnSunOrb(pos.x, pos.y - 46, pos.y + 4, def.sunValue ?? 25, true);
          p.recoil = 0.3;
        }
      } else if (def.fireRate) {
        p.timer -= dt;
        const hasTarget = this.enemies.some((e) => e.row === p.row && e.colF > p.col + 0.2 && e.colF < COLS + 0.45);
        if (hasTarget && p.timer <= 0) {
          p.timer = def.fireRate;
          this.spawnProjectile(p, false);
          if ((def.burstCount ?? 1) > 1) {
            p.burstRemaining = (def.burstCount ?? 1) - 1;
            p.burstTimer = 0.14;
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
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
          const shadowScale = Math.max(0.35, 1 - pr.height / 280);
          pr.shadow.position.set(groundPos.x, groundPos.y + 8);
          pr.shadow.scale.set(shadowScale);
        }

        // Sakura petal trail
        pr.trailTimer -= dt;
        if (pr.trailTimer <= 0) {
          pr.trailTimer = 0.04;
          this.spawnBurst(pr.sprite.x, pr.sprite.y, 0xffbdd4, 1, 25);
        }

        // Splash impact when hitting ground
        if (pr.height <= 4) {
          this.spawnRing(groundPos.x, groundPos.y - 8, 0xff80ab, 18, 3.6, 0.32);
          this.spawnBurst(groundPos.x, groundPos.y - 10, 0xff9ec2, 18, 220);
          sound.playHit('mortar');
          this.screenShake = Math.max(this.screenShake, 5.5);

          for (const e of this.enemies) {
            if (e.row === pr.row && Math.abs(e.colF - pr.colF) <= pr.splashRadius) {
              this.damageEnemy(e, pr.damage, false, pr.knockback);
              const ep = gridToWorld(e.row + 0.4, e.colF);
              this.spawnFloatingText(ep.x, ep.y - 62, `-${pr.damage}`, 0xff80ab);
            }
          }

          this.fxLayer.removeChild(pr.sprite);
          if (pr.shadow) this.shadowLayer.removeChild(pr.shadow);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      // Straight fast shot
      pr.sprite.position.set(groundPos.x, groundPos.y - 38 * sc);
      pr.sprite.rotation += dt * (pr.isIce ? 7 : 3);

      pr.trailTimer -= dt;
      if (pr.trailTimer <= 0) {
        pr.trailTimer = 0.045;
        const trailCol = pr.isIce ? 0x9cf2ff : pr.kind === 'wasabi' ? 0xcaff5c : 0x96ff6b;
        const tGfx = new Graphics();
        tGfx.circle(0, 0, pr.kind === 'wasabi' ? 5.5 : 4.5);
        tGfx.fill({ color: trailCol, alpha: 0.52 });
        tGfx.position.set(pr.sprite.x - 6, pr.sprite.y);
        this.fxLayer.addChild(tGfx);
        this.particles.push({
          x: pr.sprite.x - 6,
          y: pr.sprite.y,
          vx: -24,
          vy: (Math.random() - 0.5) * 18,
          gravity: 0,
          life: 0.14,
          maxLife: 0.14,
          scale: 0.5,
          isRing: false,
          gfx: tGfx,
        });
      }

      let hit = false;
      for (const e of this.enemies) {
        if (e.row === pr.row && Math.abs(e.colF - pr.colF) < 0.48) {
          this.damageEnemy(e, pr.damage, pr.isIce, pr.knockback);
          const edef = ENEMIES[e.type];
          sound.playHit(pr.isIce ? 'ice' : edef.isArmored ? 'armor' : 'normal');
          this.spawnRing(
            pr.sprite.x,
            pr.sprite.y,
            pr.isIce ? 0x9cf2ff : pr.kind === 'wasabi' ? 0xd9ff70 : 0x9eff70,
            8,
            2.1,
            0.18,
          );
          this.spawnBurst(
            pr.sprite.x,
            pr.sprite.y,
            pr.isIce ? 0x7ae8ff : pr.kind === 'wasabi' ? 0x9eff3d : 0x79f257,
            8,
            130,
          );
          hit = true;
          break;
        }
      }

      if (hit || pr.colF > COLS + 1.15) {
        this.fxLayer.removeChild(pr.sprite);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const def = ENEMIES[e.type];
      const sc = rowScale(e.row);
      const baseScale = sc * this.getEnemyScale(e.type);

      if (e.hp <= 0) {
        const pos = gridToWorld(e.row + 0.56, e.colF);
        this.kills++;
        this.score += def.score;
        sound.playKill();
        const burstColor =
          e.type === 'slime' ? 0xb388ff : e.type === 'kappa' ? 0x66e07a : e.type === 'ghost' ? 0xe091ff : e.type === 'boss' ? 0xff7043 : 0x90a4ae;
        this.spawnRing(pos.x, pos.y - 34, burstColor, 14, 2.8, 0.3);
        this.spawnBurst(pos.x, pos.y - 32, burstColor, 18, 195);
        this.spawnFloatingText(pos.x, pos.y - 70, `+${def.score}`, 0xfff3b0);
        if (def.sunDrop > 0) {
          this.spawnSunOrb(pos.x, pos.y - 38, pos.y + 4, def.sunDrop, true);
        }
        this.entityLayer.removeChild(e.container);
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
      } else {
        e.slowFactor = 1;
      }

      // Damped physical knockback velocity
      if (e.knockbackVel > 0.01) {
        e.colF += e.knockbackVel * dt;
        e.knockbackVel *= Math.exp(-9.5 * dt);
      } else {
        e.knockbackVel = 0;
      }
      e.hitTilt *= Math.exp(-10 * dt);

      const blocker = this.plants.find(
        (p) => p.row === e.row && e.colF - (p.col + 0.55) < 0.42 && e.colF > p.col - 0.15,
      );
      if (blocker) {
        e.attacking = true;
        blocker.hp -= e.damage * e.slowFactor * dt;
        blocker.hitFlash = 0.08;
        e.walkPhase += dt * 11;
        e.sprite.rotation = Math.sin(e.walkPhase) * 0.12 - 0.08 + e.hitTilt;
      } else {
        e.attacking = false;
        e.colF -= e.speed * e.slowFactor * dt;
        e.walkPhase += dt * (e.type === 'kappa' ? 10 : 6.5) * e.slowFactor;
        e.sprite.rotation = Math.sin(e.walkPhase) * 0.075 + e.hitTilt;
      }

      const pos = gridToWorld(e.row + 0.56, e.colF);
      const floatY = def.isFlying ? -26 + Math.sin(this.elapsed * 3.4 + e.id) * 8 : Math.abs(Math.sin(e.walkPhase)) * -6;
      e.container.position.set(pos.x, pos.y + 8 + floatY);
      e.shadow.position.set(0, -floatY);
      e.container.zIndex = pos.y + 8;
      e.sprite.scale.set(baseScale);

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.sprite.tint = 0xffffff;
        e.sprite.alpha = 0.68;
      } else {
        e.sprite.alpha = 1;
        e.sprite.tint = e.slowTimer > 0 ? 0x8ae8ff : 0xffffff;
      }

      e.hpBar.clear();
      if (e.hp < e.maxHp || e.type === 'boss') {
        const w = e.type === 'boss' ? 76 : e.type === 'tanuki' ? 60 : 50;
        const ratio = Math.max(0, e.hp / e.maxHp);
        e.hpBar.roundRect(-w / 2, 0, w, 8, 3);
        e.hpBar.fill({ color: 0x261515, alpha: 0.82 });
        e.hpBar.roundRect(-w / 2 + 1.5, 1.5, (w - 3) * ratio, 5, 2);
        e.hpBar.fill({ color: e.slowTimer > 0 ? 0x52d6ff : 0xff5252 });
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
          sound.playFanfare(false);
          this.callbacks.onGameEnd(false, {
            kills: this.kills,
            score: this.score,
            sunCollected: this.sunCollected,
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
      if (orb.collecting) {
        orb.collectProgress += dt * 3.3;
        const t = Math.min(1, orb.collectProgress);
        const ease = 1 - Math.pow(1 - t, 3);
        orb.x = orb.startX + (84 - orb.startX) * ease;
        orb.y = orb.startY + (44 - orb.startY) * ease;
        orb.container.position.set(orb.x, orb.y);
        orb.container.scale.set(1 - ease * 0.45);
        orb.container.alpha = 1 - ease * 0.4;
        if (t >= 1) {
          this.sunLayer.removeChild(orb.container);
          this.sunOrbs.splice(i, 1);
        }
        continue;
      }

      orb.age += dt;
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
        orb.y = orb.targetY + Math.sin(orb.age * 4) * 3;
      }
      orb.container.position.set(orb.x, orb.y);
      orb.container.rotation = orb.age * 0.6;
      if (orb.age > orb.lifetime - 2) {
        orb.container.alpha = 0.4 + Math.abs(Math.sin(orb.age * 10)) * 0.6;
      }
      if (orb.age >= orb.lifetime) {
        this.sunLayer.removeChild(orb.container);
        this.sunOrbs.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.fxLayer.removeChild(pt.gfx);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.gfx.position.set(pt.x, pt.y);
      const t = pt.life / pt.maxLife;
      pt.gfx.alpha = t;
      if (pt.isRing) {
        pt.gfx.scale.set(1 + (1 - t) * pt.scale);
      } else {
        pt.gfx.scale.set(Math.max(0.25, t));
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.fxLayer.removeChild(ft.text);
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.text.position.set(ft.x, ft.y);
      ft.text.alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    }
  }

  private emitHud(): void {
    const cooldownRatios: Record<PlantId, number> = {
      sun: this.cooldowns.sun / PLANTS.sun.cooldown,
      pea: this.cooldowns.pea / PLANTS.pea.cooldown,
      ice: this.cooldowns.ice / PLANTS.ice.cooldown,
      wasabi: this.cooldowns.wasabi / PLANTS.wasabi.cooldown,
      mortar: this.cooldowns.mortar / PLANTS.mortar.cooldown,
      wall: this.cooldowns.wall / PLANTS.wall.cooldown,
      chili: this.cooldowns.chili / PLANTS.chili.cooldown,
    };
    const progress = this.totalToSpawn > 0 ? Math.min(1, this.totalSpawned / this.totalToSpawn) : 0;

    this.callbacks.onHudUpdate({
      mode: this.mode,
      stage: this.stage,
      sun: this.sun,
      score: this.score,
      kills: this.kills,
      sunCollected: this.sunCollected,
      wave: Math.min(this.waveIndex + 1, WAVES.length),
      totalWaves: WAVES.length,
      waveProgress: progress,
      selectedPlant: this.selectedPlant,
      shovelSelected: this.shovelSelected,
      speed: this.speed,
      muted: sound.muted,
      cooldowns: cooldownRatios,
      rendererName: this.rendererName,
    });
  }
}
