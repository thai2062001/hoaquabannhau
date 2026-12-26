export type PlantId = 'sun' | 'pea' | 'ice' | 'wasabi' | 'mortar' | 'bamboo' | 'lotus' | 'wall' | 'chili';
export type EnemyId = 'slime' | 'kappa' | 'beetle' | 'kitsune' | 'ghost' | 'tanuki' | 'boss';
export type StageId = 'spring' | 'autumn' | 'night' | 'winter';
export type PlayVariant = 'campaign' | 'endless';
export type BoonId =
  | 'ricochet'
  | 'crit'
  | 'haste'
  | 'leech'
  | 'sakura_rain'
  | 'golden_sun'
  | 'pierce_wind'
  | 'frost_nova'
  | 'iron_aegis'
  | 'flame_enchant'
  | 'lightning_chain'
  | 'twin_volleys'
  | 'swift_deploy'
  | 'katana_mastery';

export type GameMode = 'title' | 'playing' | 'paused' | 'boon' | 'victory' | 'defeat';

export interface BoonDef {
  id: BoonId;
  icon: string;
  name: string;
  tag: string;
  tiers: [string, string, string];
}

export interface BoonOffer {
  def: BoonDef;
  currentLevel: number;
  nextLevel: number;
}

export interface StageDef {
  id: StageId;
  name: string;
  shortName: string;
  icon: string;
  bg: string;
  atmosphere: 'sakura' | 'maple' | 'firefly' | 'snow';
  beamColor: number;
  beamAlpha: number;
  startingSun: number;
  skySunInterval: number;
  waveBonus: number;
  lawnQuad?: {
    tl: { x: number; y: number };
    tr: { x: number; y: number };
    bl: { x: number; y: number };
    br: { x: number; y: number };
  };
}

export interface WaveSpawn {
  enemy: EnemyId;
  count: number;
  interval: number;
  mix?: EnemyId[];
  label?: string;
}

export interface LevelDef {
  id: number;
  stage: StageId;
  title: string;
  shortTitle: string;
  availablePlants: PlantId[];
  featuredEnemy: EnemyId;
  unlockReward?: PlantId;
  startingSun: number;
  elementalTrial?: boolean;
  elementalHint?: string;
  wardChance?: number;
  waves: WaveSpawn[];
}

export interface PlantDef {
  id: PlantId;
  name: string;
  desc: string;
  hotkey: string;
  cost: number;
  cooldown: number; // seconds
  hp: number;
  sprite: string;
  elementBadge?: string;
  fireRate?: number; // seconds
  damage?: number;
  projectileSpeed?: number; // cols/sec
  knockback?: number; // cols impulse
  burstCount?: number;
  isLobbed?: boolean;
  splashRadius?: number;
  isMelee?: boolean;
  meleeRange?: number; // cols ahead
  isHealer?: boolean;
  healInterval?: number;
  healAmount?: number;
  sunInterval?: number;
  sunValue?: number;
  slowFactor?: number;
  slowDuration?: number;
  isExplosive?: boolean;
  skillName?: string;
  skillDesc?: string;
  skillCooldown?: number;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  hp: number;
  speed: number; // columns per second
  damage: number; // dps when eating a plant
  knockbackResist: number; // 0..1
  score: number;
  sunDrop: number;
  sprite: string;
  scale: number;
  isFlying?: boolean;
  isArmored?: boolean;
  isSupport?: boolean;
  isBoss?: boolean;
  frontShieldHp?: number;
  canVault?: boolean;
  canPhase?: boolean;
  canBlink?: boolean;
  canBombard?: boolean;
  traitName: string;
  traitDesc: string;
  counterHint: string;
}

export type LeylineKind = 'flame' | 'spirit' | 'echo' | 'frost';

export interface LeylineDef {
  id: LeylineKind;
  icon: string;
  name: string;
  shortName: string;
  color: number;
  desc: string;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: StageId;
  variant: PlayVariant;
  levelId: number;
  unlockedLevel: number;
  availablePlants: PlantId[];
  sun: number;
  score: number;
  bestScore: number;
  kills: number;
  sunCollected: number;
  wave: number;
  totalWaves: number;
  waveProgress: number; // 0..1
  selectedPlant: PlantId | null;
  hoveredLeyline: LeylineKind | null;
  shovelSelected: boolean;
  moveSelected: boolean;
  moveCooldown: number; // 0..1
  spirit: number; // 0..100
  ultAiming: boolean;
  boonLevels: Partial<Record<BoonId, number>>;
  boonOffers: BoonOffer[];
  boonRerollCost: number;
  recentBoonProcs: BoonId[];
  prepActive: boolean;
  prepRemaining: number;
  prepTotal: number;
  prepNextWaveLabel: string;
  prepEarlyBonus: number;
  speed: 1 | 2;
  muted: boolean;
  bgmEnabled: boolean;
  cooldowns: Record<PlantId, number>; // remaining ratio 0..1
  rendererName: string;
}

export interface EndStats {
  kills: number;
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  waveReached: number;
  sunCollected: number;
  levelId: number;
  unlockedPlant?: PlantId;
  hasNextLevel: boolean;
}
