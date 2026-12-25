export type PlantId = 'sun' | 'pea' | 'ice' | 'wall' | 'chili';
export type EnemyId = 'slime' | 'beetle' | 'boss';
export type StageId = 'spring' | 'autumn' | 'night';

export type GameMode = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export interface StageDef {
  id: StageId;
  name: string;
  shortName: string;
  icon: string;
  bg: string;
  atmosphere: 'sakura' | 'maple' | 'firefly';
  beamColor: number;
  beamAlpha: number;
  startingSun: number;
  skySunInterval: number;
  lawnQuad?: {
    tl: { x: number; y: number };
    tr: { x: number; y: number };
    bl: { x: number; y: number };
    br: { x: number; y: number };
  };
}

export interface PlantDef {
  id: PlantId;
  name: string;
  hotkey: string;
  cost: number;
  cooldown: number; // seconds
  hp: number;
  sprite: string;
  fireRate?: number; // seconds
  damage?: number;
  projectileSpeed?: number;
  sunInterval?: number;
  sunValue?: number;
  slowFactor?: number;
  slowDuration?: number;
  isExplosive?: boolean;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  hp: number;
  speed: number; // columns per second
  damage: number; // dps when eating a plant
  score: number;
  sunDrop: number;
  sprite: string;
  scale: number;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: StageId;
  sun: number;
  score: number;
  kills: number;
  sunCollected: number;
  wave: number;
  totalWaves: number;
  waveProgress: number; // 0..1
  selectedPlant: PlantId | null;
  shovelSelected: boolean;
  speed: 1 | 2;
  muted: boolean;
  cooldowns: Record<PlantId, number>; // remaining ratio 0..1
  rendererName: string;
}

export interface EndStats {
  kills: number;
  score: number;
  sunCollected: number;
}
