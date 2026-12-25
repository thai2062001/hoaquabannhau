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
  STARTING_SUN,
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
  recoil: number;
  bobPhase: number;
  fuseTimer: number; // only for chili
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
  colF: number; // fractional column (starts at 9.35, walks left toward -0.3)
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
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
  row: number;
  colF: number;
  damage: number;
  speed: number;
  isIce: boolean;
  slowFactor: number;
  slowDuration: number;
  sprite: Graphics;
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
  sprite: Container;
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
  spin: number;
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

interface SakuraPetal {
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
  private sun = STARTING_SUN;
  private score = 0;
  private kills = 0;
  private sunCollected = 0;
  private selectedPlant: PlantId | null = 'pea';
  private shovelSelected = false;
  private cooldowns: Record<PlantId, number> = {
    sun: 0,
    pea: 0,
    ice: 0,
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
  private petals: SakuraPetal[] = [];

  private skySunTimer = 4.2;
  private waveIndex = 0;
  private spawnedInWave = 0;
  private waveSpawnTimer = 2.0;
  private waveCooldownTimer = 0;
  private totalToSpawn = 0;
  private totalSpawned = 0;
  private screenShake = 0;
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

    // Detect WebGL2 accurately for HUD badge
    const renderer = this.app.renderer as unknown as {
      gl?: WebGLRenderingContext | WebGL2RenderingContext;
      name?: string;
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
      sun: PLANTS.sun.sprite,
      pea: PLANTS.pea.sprite,
      ice: PLANTS.ice.sprite,
      wall: PLANTS.wall.sprite,
      chili: PLANTS.chili.sprite,
      slime: ENEMIES.slime.sprite,
      beetle: ENEMIES.beetle.sprite,
      boss: ENEMIES.boss.sprite,
    };

    const entries = Object.entries(manifest);
    await Promise.all(
      entries.map(async ([key, url]) => {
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

    // Subtle tile outline guide so players immediately read the 5×9 grid
    this.gridGuide = new Graphics();
    this.redrawGridGuide();
    this.gridLayer.addChild(this.gridGuide);
    this.gridLayer.addChild(this.hoverGfx);

    this.ghostSprite = new Sprite(this.textures.pea);
    this.ghostSprite.anchor.set(0.5, 0.92);
    this.ghostSprite.alpha = 0.58;
    this.ghostSprite.visible = false;
    this.gridLayer.addChild(this.ghostSprite);
  }

  private drawBeams(): void {
    if (!this.beamGfx) return;
    const def = STAGES[this.stage];
    this.beamGfx.clear();
    this.beamGfx.moveTo(160, 0).lineTo(420, 0).lineTo(960, 720).lineTo(560, 720).closePath();
    this.beamGfx.fill({ color: def.beamColor, alpha: def.beamAlpha });
    this.beamGfx.moveTo(560, 0).lineTo(740, 0).lineTo(1220, 720).lineTo(980, 720).closePath();
    this.beamGfx.fill({ color: def.beamColor, alpha: def.beamAlpha * 0.7 });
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
          color: this.stage === 'night' ? 0xcce3ff : 0xffffff,
          alpha: this.stage === 'night' ? 0.1 : 0.07,
          width: 1,
        });
      }
    }
  }

  private buildAtmosphere(): void {
    this.atmosphereLayer.removeChildren();
    this.petals = [];

    const mode = STAGES[this.stage].atmosphere;
    const count = mode === 'firefly' ? 28 : 24;

    for (let i = 0; i < count; i++) {
      const g = new Graphics();
      let p: SakuraPetal;

      if (mode === 'maple') {
        const colors = [0xe84830, 0xf27d29, 0xd93226, 0xf7a438];
        const col = colors[Math.floor(Math.random() * colors.length)];
        const s = 6 + Math.random() * 5;
        g.moveTo(0, -s).lineTo(s * 0.45, -s * 0.25).lineTo(s, 0).lineTo(s * 0.35, s * 0.45).lineTo(0, s * 0.9).lineTo(-s * 0.35, s * 0.45).lineTo(-s, 0).lineTo(-s * 0.45, -s * 0.25).closePath();
        g.fill({ color: col, alpha: 0.85 });
        p = {
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: -30 - Math.random() * 32,
          vy: 18 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2,
          amp: 20 + Math.random() * 24,
          rotSpeed: (Math.random() - 0.5) * 4.2,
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
      } else {
        const s = 4 + Math.random() * 5;
        g.ellipse(0, 0, s, s * 0.56);
        g.fill({ color: Math.random() > 0.35 ? 0xffb7c9 : 0xffd7e2, alpha: 0.78 });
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
      this.petals.push(p);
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

      // 1. First check clickable sun orbs (generous hit radius for mobile/mouse feel)
      for (let i = this.sunOrbs.length - 1; i >= 0; i--) {
        const orb = this.sunOrbs[i];
        if (orb.collecting) continue;
        const dx = pt.x - orb.x;
        const dy = pt.y - orb.y;
        if (dx * dx + dy * dy <= 42 * 42) {
          this.collectSun(orb);
          return;
        }
      }

      // 2. Otherwise interact with the lawn grid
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
    this.waveSpawnTimer = 3.2;
    this.waveCooldownTimer = 0;
    this.totalSpawned = 0;
    this.skySunTimer = this.stage === 'night' ? 5.2 : 3.5;
    this.screenShake = 0;

    this.spawnLanterns();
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

  // ==================== ENTITY CLEANUP ====================
  private clearEntities(): void {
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
      const body = new Graphics();
      // Red Torii Spirit Lantern (acts as PvZ lane mower!)
      body.roundRect(-18, -24, 36, 30, 12);
      body.fill({ color: 0xe34234 });
      body.stroke({ color: 0x5c1812, width: 2.5 });
      body.rect(-12, -30, 24, 7);
      body.fill({ color: 0x3b2618 });
      body.rect(-12, 5, 24, 6);
      body.fill({ color: 0x3b2618 });
      body.circle(0, -9, 6);
      body.fill({ color: 0xffe48d });
      container.addChild(body);

      const pos = gridToWorld(r + 0.56, -0.35);
      const sc = rowScale(r) * 0.9;
      container.position.set(pos.x, pos.y);
      container.scale.set(sc);
      container.zIndex = pos.y;
      this.entityLayer.addChild(container);

      this.lanterns.push({
        row: r,
        colF: -0.35,
        active: true,
        triggered: false,
        sprite: container,
      });
    }
  }

  // ==================== HOVER VISUAL ====================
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
      this.hoverGfx.stroke({ color: occupied ? 0xff2b2b : 0xffffff, alpha: 0.75, width: 2.5 });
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
      const scale = rowScale(row) * this.getPlantScale(def.id);
      this.ghostSprite.scale.set(scale);
      this.ghostSprite.alpha = canPlace ? 0.56 : 0.28;
      this.ghostSprite.visible = true;
    }
  }

  private getPlantScale(id: PlantId): number {
    const tex = this.textures[id];
    const targetH = id === 'chili' ? 98 : id === 'wall' ? 88 : 94;
    return targetH / Math.max(1, tex.height);
  }

  private getEnemyScale(id: EnemyId): number {
    const tex = this.textures[id];
    const targetH = id === 'boss' ? 132 : id === 'beetle' ? 102 : 88;
    return (targetH / Math.max(1, tex.height)) * ENEMIES[id].scale;
  }

  // ==================== PLACE / REMOVE PLANTS ====================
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
    sprite.scale.set(baseScale * 1.18, baseScale * 0.8);
    container.addChild(sprite);

    const hpBar = new Graphics();
    hpBar.position.set(0, -104 * sc);
    container.addChild(hpBar);

    this.entityLayer.addChild(container);
    this.plants.push({
      id: this.nextId++,
      type: id,
      row,
      col,
      hp: def.hp,
      maxHp: def.hp,
      timer: id === 'sun' ? 2.4 : id === 'pea' || id === 'ice' ? 0.5 : 0,
      recoil: 0.25,
      bobPhase: Math.random() * Math.PI * 2,
      fuseTimer: def.isExplosive ? 0.5 : 0,
      hitFlash: 0,
      container,
      sprite,
      shadow,
      hpBar,
    });

    sound.playPlant();
    this.spawnBurst(pos.x, pos.y - 10, 0x9bf075, 10, 120);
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

  // ==================== SPAWNING ====================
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
    shadow.ellipse(0, 0, (type === 'boss' ? 42 : 30) * sc, 12 * sc);
    shadow.fill({ color: 0x1a1520, alpha: 0.36 });
    container.addChild(shadow);

    const sprite = new Sprite(this.textures[type]);
    sprite.anchor.set(0.5, 0.92);
    const baseScale = sc * this.getEnemyScale(type);
    sprite.scale.set(baseScale);
    container.addChild(sprite);

    const hpBar = new Graphics();
    hpBar.position.set(0, (type === 'boss' ? -150 : -112) * sc);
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
    glow.circle(0, 0, 26);
    glow.fill({ color: 0xffdf6b, alpha: 0.34 });
    const core = new Graphics();
    core.circle(0, 0, 17);
    core.fill({ color: 0xffc414 });
    core.stroke({ color: 0xfff8cc, width: 3 });
    // Tiny sun rays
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
      vx: popped ? (Math.random() - 0.5) * 70 : 0,
      vy: popped ? -145 : 42,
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
    this.spawnFloatingText(orb.x, orb.y - 12, `+${orb.value}`, 0xffd84d);
    this.emitHud();
  }

  private spawnProjectile(plant: PlantEntity): void {
    const def = PLANTS[plant.type];
    const isIce = plant.type === 'ice';
    const gfx = new Graphics();
    if (isIce) {
      gfx.circle(0, 0, 12);
      gfx.fill({ color: 0x9cf2ff, alpha: 0.38 });
      gfx.circle(0, 0, 8.5);
      gfx.fill({ color: 0x45d2ff });
      gfx.stroke({ color: 0xe6fcff, width: 2 });
    } else {
      gfx.circle(0, 0, 12);
      gfx.fill({ color: 0x9cff6b, alpha: 0.35 });
      gfx.circle(0, 0, 8.5);
      gfx.fill({ color: 0x52c734 });
      gfx.stroke({ color: 0xe9ffd8, width: 2 });
    }

    const colF = plant.col + 0.8;
    const pos = gridToWorld(plant.row + 0.42, colF);
    gfx.position.set(pos.x, pos.y - 38 * rowScale(plant.row));
    this.fxLayer.addChild(gfx);

    this.projectiles.push({
      row: plant.row,
      colF,
      damage: def.damage ?? 20,
      speed: def.projectileSpeed ?? 5,
      isIce,
      slowFactor: def.slowFactor ?? 1,
      slowDuration: def.slowDuration ?? 0,
      sprite: gfx,
    });
    plant.recoil = 0.22;
    sound.playShoot(isIce);
  }

  private triggerChiliExplosion(plant: PlantEntity): void {
    const def = PLANTS.chili;
    const center = getCellCenter(plant.row, plant.col);
    sound.playExplosion();
    this.screenShake = 16;

    // Expanding shockwave ring
    const ring = new Graphics();
    ring.circle(0, 0, 28);
    ring.stroke({ color: 0xffd166, width: 7, alpha: 0.9 });
    ring.position.set(center.x, center.y - 26);
    this.fxLayer.addChild(ring);
    this.particles.push({
      x: center.x,
      y: center.y - 26,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: 0.42,
      maxLife: 0.42,
      scale: 5.5,
      spin: 0,
      gfx: ring,
    });

    this.spawnBurst(center.x, center.y - 30, 0xff542e, 28, 300);
    this.spawnBurst(center.x, center.y - 30, 0xffd166, 18, 220);

    // Hit all enemies in a 3x3 cell area
    for (const enemy of this.enemies) {
      if (Math.abs(enemy.row - plant.row) <= 1 && Math.abs(enemy.colF - (plant.col + 0.5)) <= 1.85) {
        this.damageEnemy(enemy, def.damage ?? 420, false);
        const epos = gridToWorld(enemy.row + 0.4, enemy.colF);
        this.spawnFloatingText(epos.x, epos.y - 68, `-${def.damage}`, 0xff7043);
      }
    }

    // Remove the chili after exploding
    const idx = this.plants.indexOf(plant);
    if (idx !== -1) {
      this.entityLayer.removeChild(plant.container);
      this.plants.splice(idx, 1);
    }
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, isIce: boolean): void {
    enemy.hp -= dmg;
    enemy.hitFlash = 0.11;
    if (isIce) {
      enemy.slowTimer = Math.max(enemy.slowTimer, PLANTS.ice.slowDuration ?? 3.0);
      enemy.slowFactor = PLANTS.ice.slowFactor ?? 0.48;
    }
  }

  private spawnBurst(x: number, y: number, color: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      const g = new Graphics();
      const r = 4 + Math.random() * 5;
      g.circle(0, 0, r);
      g.fill({ color, alpha: 0.95 });
      g.position.set(x, y);
      this.fxLayer.addChild(g);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        gravity: 340,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        scale: 0.2,
        spin: 0,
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
    this.floatingTexts.push({ x, y, vy: -52, life: 0.75, maxLife: 0.75, text });
  }

  // ==================== MAIN UPDATE LOOP ====================
  private update(rawDt: number): void {
    this.elapsed += rawDt;

    // Atmosphere petals always animate (even on title screen!)
    this.updatePetals(rawDt);

    if (this.mode !== 'playing') {
      return;
    }

    const dt = rawDt * this.speed;

    // Screen shake decay
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - rawDt * 42);
      this.rootContainer.position.set(
        (Math.random() - 0.5) * this.screenShake,
        (Math.random() - 0.5) * this.screenShake,
      );
    } else {
      this.rootContainer.position.set(0, 0);
    }

    // Cooldowns
    for (const id of PLANT_ORDER) {
      if (this.cooldowns[id] > 0) {
        this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      }
    }

    // Sky sun drops
    this.skySunTimer -= dt;
    if (this.skySunTimer <= 0) {
      this.skySunTimer = STAGES[this.stage].skySunInterval + Math.random() * 1.8;
      const sx = 290 + Math.random() * 700;
      const sy = 250 + Math.random() * 320;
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

    // Check victory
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

  private updatePetals(dt: number): void {
    const isFirefly = STAGES[this.stage].atmosphere === 'firefly';
    for (const p of this.petals) {
      p.phase += dt * (isFirefly ? 2.6 : 1.8);
      if (isFirefly) {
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
        p.sprite.alpha = 0.82;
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
        // Mix in extra slimes during harder waves so the lanes feel lively
        if (this.waveIndex >= 2 && Math.random() < 0.48) {
          this.spawnEnemy('slime');
        }
        this.spawnedInWave++;
        this.totalSpawned++;
        this.waveSpawnTimer = wave.interval * (0.85 + Math.random() * 0.3);
      } else {
        this.waveIndex++;
        this.spawnedInWave = 0;
        this.waveCooldownTimer = 5.0;
        if (this.waveIndex < WAVES.length) {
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

      p.bobPhase += dt * 3.8;
      p.recoil = Math.max(0, p.recoil - dt * 1.4);
      const squashX = 1 + p.recoil * 0.55;
      const squashY = 1 - p.recoil * 0.4 + Math.sin(p.bobPhase) * 0.035;
      p.sprite.scale.set(baseScale * squashX, baseScale * squashY);

      if (p.hitFlash > 0) {
        p.hitFlash -= dt;
        p.sprite.tint = 0xffaaaa;
      } else {
        p.sprite.tint = 0xffffff;
      }

      // Draw HP bar only if damaged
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
        this.spawnBurst(pos.x, pos.y - 20, 0x7cb342, 8, 100);
        this.entityLayer.removeChild(p.container);
        this.plants.splice(i, 1);
        continue;
      }

      if (def.isExplosive) {
        p.fuseTimer -= dt;
        p.sprite.rotation = Math.sin(this.elapsed * 42) * 0.14;
        p.sprite.tint = p.fuseTimer < 0.2 ? 0xffe066 : 0xffffff;
        if (p.fuseTimer <= 0) {
          this.triggerChiliExplosion(p);
        }
        continue;
      }

      if (p.type === 'sun') {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.timer = def.sunInterval ?? 6.8;
          const pos = getCellCenter(p.row, p.col);
          this.spawnSunOrb(pos.x, pos.y - 45, pos.y + 4, def.sunValue ?? 25, true);
          p.recoil = 0.26;
        }
      } else if (p.type === 'pea' || p.type === 'ice') {
        p.timer -= dt;
        const hasTargetInLane = this.enemies.some((e) => e.row === p.row && e.colF > p.col + 0.2 && e.colF < COLS + 0.35);
        if (hasTargetInLane && p.timer <= 0) {
          p.timer = def.fireRate ?? 1.45;
          this.spawnProjectile(p);
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.colF += pr.speed * dt;
      const pos = gridToWorld(pr.row + 0.42, pr.colF);
      pr.sprite.position.set(pos.x, pos.y - 38 * rowScale(pr.row));
      pr.sprite.rotation += dt * (pr.isIce ? 6 : 2);

      // Hit check
      let hit = false;
      for (const e of this.enemies) {
        if (e.row === pr.row && Math.abs(e.colF - pr.colF) < 0.46) {
          this.damageEnemy(e, pr.damage, pr.isIce);
          sound.playHit(pr.isIce);
          this.spawnBurst(pr.sprite.x, pr.sprite.y, pr.isIce ? 0x7ae8ff : 0x79f257, 6, 95);
          hit = true;
          break;
        }
      }

      if (hit || pr.colF > COLS + 1.1) {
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
        this.spawnBurst(pos.x, pos.y - 32, e.type === 'slime' ? 0xb388ff : e.type === 'boss' ? 0xff7043 : 0x78909c, 16, 175);
        this.spawnFloatingText(pos.x, pos.y - 68, `+${def.score}`, 0xfff3b0);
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

      // Check if colliding with a plant in front of it
      const blocker = this.plants.find((p) => p.row === e.row && e.colF - (p.col + 0.55) < 0.42 && e.colF > p.col - 0.15);
      if (blocker) {
        e.attacking = true;
        blocker.hp -= e.damage * e.slowFactor * dt;
        blocker.hitFlash = 0.08;
        e.walkPhase += dt * 10;
        e.sprite.rotation = Math.sin(e.walkPhase) * 0.12 - 0.08;
      } else {
        e.attacking = false;
        e.colF -= e.speed * e.slowFactor * dt;
        e.walkPhase += dt * 6.5 * e.slowFactor;
        e.sprite.rotation = Math.sin(e.walkPhase) * 0.07;
      }

      const pos = gridToWorld(e.row + 0.56, e.colF);
      e.container.position.set(pos.x, pos.y + 8 + Math.abs(Math.sin(e.walkPhase)) * -5);
      e.container.zIndex = pos.y + 8;
      e.sprite.scale.set(baseScale);

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.sprite.tint = 0xffffff;
        e.sprite.alpha = 0.72;
      } else {
        e.sprite.alpha = 1;
        e.sprite.tint = e.slowTimer > 0 ? 0x8ae8ff : 0xffffff;
      }

      // Health bar
      e.hpBar.clear();
      if (e.hp < e.maxHp || e.type === 'boss') {
        const w = e.type === 'boss' ? 74 : 50;
        const ratio = Math.max(0, e.hp / e.maxHp);
        e.hpBar.roundRect(-w / 2, 0, w, 8, 3);
        e.hpBar.fill({ color: 0x261515, alpha: 0.8 });
        e.hpBar.roundRect(-w / 2 + 1.5, 1.5, (w - 3) * ratio, 5, 2);
        e.hpBar.fill({ color: e.slowTimer > 0 ? 0x52d6ff : 0xff5252 });
      }

      // Trigger lantern or defeat if reaching porch
      if (e.colF <= -0.05) {
        const lantern = this.lanterns.find((l) => l.row === e.row && l.active);
        if (lantern && !lantern.triggered) {
          lantern.triggered = true;
          sound.playExplosion();
          this.screenShake = 8;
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
      l.colF += 7.2 * dt;
      const pos = gridToWorld(l.row + 0.56, l.colF);
      l.sprite.position.set(pos.x, pos.y);
      l.sprite.rotation += dt * 10;
      l.sprite.zIndex = pos.y + 12;

      for (const e of this.enemies) {
        if (e.row === l.row && Math.abs(e.colF - l.colF) < 0.72) {
          e.hp = 0;
        }
      }
      if (Math.random() < 0.5) {
        this.spawnBurst(pos.x - 10, pos.y - 10, 0xffd166, 1, 70);
      }

      if (l.colF > COLS + 1.4) {
        l.active = false;
        l.sprite.visible = false;
      }
    }
  }

  private updateSunOrbs(dt: number): void {
    for (let i = this.sunOrbs.length - 1; i >= 0; i--) {
      const orb = this.sunOrbs[i];
      if (orb.collecting) {
        orb.collectProgress += dt * 3.1;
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
        if (orb.vx !== 0) orb.vy += 420 * dt;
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
      if (pt.gravity === 0) {
        // Shockwave ring expands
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
