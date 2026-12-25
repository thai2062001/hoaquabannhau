import { EnemyDef, EnemyId, PlantDef, PlantId, StageDef, StageId } from './types';

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const ROWS = 5;
export const COLS = 9;

export const STARTING_SUN = 150;
export const SKY_SUN_VALUE = 25;

// 2.5D perspective quad matching the checkered lawn in public/assets/garden_bg.jpg
export const DEFAULT_LAWN_QUAD = {
  tl: { x: 332, y: 222 },
  tr: { x: 938, y: 222 },
  bl: { x: 184, y: 618 },
  br: { x: 1082, y: 618 },
};

export let LAWN_QUAD = { ...DEFAULT_LAWN_QUAD };

export function setActiveLawnQuad(quad?: typeof DEFAULT_LAWN_QUAD): void {
  LAWN_QUAD = quad ? { ...quad } : { ...DEFAULT_LAWN_QUAD };
}

export const STAGE_ORDER: StageId[] = ['spring', 'autumn', 'night', 'winter'];

export const STAGES: Record<StageId, StageDef> = {
  spring: {
    id: 'spring',
    name: 'Xuân Hoa Anh Đào',
    shortName: 'Xuân',
    icon: '🌸',
    bg: './assets/garden_bg.jpg',
    atmosphere: 'sakura',
    beamColor: 0xfff3c4,
    beamAlpha: 0.08,
    startingSun: 175,
    skySunInterval: 6.6,
    waveBonus: 0,
    lawnQuad: {
      tl: { x: 332, y: 222 },
      tr: { x: 938, y: 222 },
      bl: { x: 184, y: 618 },
      br: { x: 1082, y: 618 },
    },
  },
  autumn: {
    id: 'autumn',
    name: 'Thu Lá Đỏ Momiji',
    shortName: 'Thu',
    icon: '🍁',
    bg: './assets/garden_autumn_bg.jpg',
    atmosphere: 'maple',
    beamColor: 0xffb86b,
    beamAlpha: 0.11,
    startingSun: 175,
    skySunInterval: 7.0,
    waveBonus: 1,
    lawnQuad: {
      tl: { x: 344, y: 236 },
      tr: { x: 930, y: 236 },
      bl: { x: 206, y: 612 },
      br: { x: 1068, y: 612 },
    },
  },
  night: {
    id: 'night',
    name: 'Đêm Trăng Đom Đóm',
    shortName: 'Đêm',
    icon: '🌙',
    bg: './assets/garden_night_bg.jpg',
    atmosphere: 'firefly',
    beamColor: 0x8cb8ff,
    beamAlpha: 0.07,
    startingSun: 200,
    skySunInterval: 8.6,
    waveBonus: 2,
    lawnQuad: {
      tl: { x: 342, y: 236 },
      tr: { x: 944, y: 236 },
      bl: { x: 186, y: 604 },
      br: { x: 1126, y: 604 },
    },
  },
  winter: {
    id: 'winter',
    name: 'Đông Tuyết Phủ',
    shortName: 'Đông',
    icon: '❄️',
    bg: './assets/garden_winter_bg.jpg',
    atmosphere: 'snow',
    beamColor: 0xdcf4ff,
    beamAlpha: 0.1,
    startingSun: 200,
    skySunInterval: 7.2,
    waveBonus: 3,
    lawnQuad: {
      tl: { x: 374, y: 266 },
      tr: { x: 970, y: 266 },
      bl: { x: 192, y: 602 },
      br: { x: 1148, y: 602 },
    },
  },
};

export interface Point2D {
  x: number;
  y: number;
}

export function gridToWorld(rowF: number, colF: number): Point2D {
  const v = rowF / ROWS;
  const u = colF / COLS;
  const vp = Math.pow(Math.max(0, Math.min(1.5, v)), 1.07);
  const leftX = LAWN_QUAD.tl.x + (LAWN_QUAD.bl.x - LAWN_QUAD.tl.x) * vp;
  const rightX = LAWN_QUAD.tr.x + (LAWN_QUAD.br.x - LAWN_QUAD.tr.x) * vp;
  const y = LAWN_QUAD.tl.y + (LAWN_QUAD.bl.y - LAWN_QUAD.tl.y) * vp;
  return { x: leftX + (rightX - leftX) * u, y };
}

export function rowScale(rowF: number): number {
  const t = Math.max(0, Math.min(1, rowF / (ROWS - 1)));
  return 0.8 + t * 0.28;
}

export function getCellPolygon(row: number, col: number): Point2D[] {
  return [
    gridToWorld(row, col),
    gridToWorld(row, col + 1),
    gridToWorld(row + 1, col + 1),
    gridToWorld(row + 1, col),
  ];
}

export function getCellCenter(row: number, col: number): Point2D {
  return gridToWorld(row + 0.56, col + 0.5);
}

export function worldToCell(x: number, y: number): { row: number; col: number } | null {
  if (y < LAWN_QUAD.tl.y || y > LAWN_QUAD.bl.y) return null;
  const vp = (y - LAWN_QUAD.tl.y) / (LAWN_QUAD.bl.y - LAWN_QUAD.tl.y);
  const v = Math.pow(Math.max(0, Math.min(1, vp)), 1 / 1.07);
  const leftX = LAWN_QUAD.tl.x + (LAWN_QUAD.bl.x - LAWN_QUAD.tl.x) * vp;
  const rightX = LAWN_QUAD.tr.x + (LAWN_QUAD.br.x - LAWN_QUAD.tr.x) * vp;
  if (x < leftX || x > rightX) return null;
  const u = (x - leftX) / (rightX - leftX);
  const row = Math.floor(v * ROWS);
  const col = Math.floor(u * COLS);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
  return { row, col };
}

export const PLANT_ORDER: PlantId[] = ['sun', 'pea', 'ice', 'wasabi', 'mortar', 'wall', 'chili'];

export const PLANTS: Record<PlantId, PlantDef> = {
  sun: {
    id: 'sun',
    name: 'Hướng Dương',
    hotkey: '1',
    cost: 50,
    cooldown: 5.0,
    hp: 105,
    sprite: './assets/sun_blossom.png',
    sunInterval: 6.4,
    sunValue: 25,
  },
  pea: {
    id: 'pea',
    name: 'Đậu Matcha',
    hotkey: '2',
    cost: 100,
    cooldown: 4.0,
    hp: 120,
    sprite: './assets/matcha_pea.png',
    fireRate: 1.3,
    damage: 28,
    projectileSpeed: 6.1,
    knockback: 0.14,
  },
  ice: {
    id: 'ice',
    name: 'Yuzu Băng',
    hotkey: '3',
    cost: 150,
    cooldown: 5.5,
    hp: 125,
    sprite: './assets/yuzu_ice.png',
    fireRate: 1.5,
    damage: 24,
    projectileSpeed: 5.8,
    knockback: 0.16,
    slowFactor: 0.45,
    slowDuration: 3.5,
  },
  wasabi: {
    id: 'wasabi',
    name: 'Wasabi Song Pháo',
    hotkey: '4',
    cost: 200,
    cooldown: 6.5,
    hp: 135,
    sprite: './assets/wasabi_gatling.png',
    fireRate: 1.4,
    damage: 24,
    burstCount: 2,
    projectileSpeed: 6.9,
    knockback: 0.19,
  },
  mortar: {
    id: 'mortar',
    name: 'Pháo Anh Đào',
    hotkey: '5',
    cost: 175,
    cooldown: 7.0,
    hp: 130,
    sprite: './assets/sakura_mortar.png',
    fireRate: 2.35,
    damage: 58,
    isLobbed: true,
    splashRadius: 1.25,
    knockback: 0.28,
  },
  wall: {
    id: 'wall',
    name: 'Hạt Dẻ Khiên',
    hotkey: '6',
    cost: 50,
    cooldown: 10.0,
    hp: 580,
    sprite: './assets/coconut_wall.png',
  },
  chili: {
    id: 'chili',
    name: 'Ớt Rồng Nổ',
    hotkey: '7',
    cost: 150,
    cooldown: 13.0,
    hp: 160,
    sprite: './assets/chili_bomber.png',
    damage: 480,
    isExplosive: true,
  },
};

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  slime: {
    id: 'slime',
    name: 'Slime Oni',
    hp: 130,
    speed: 0.34,
    damage: 26,
    knockbackResist: 0.15,
    score: 100,
    sunDrop: 0,
    sprite: './assets/slime_oni.png',
    scale: 1.0,
  },
  kappa: {
    id: 'kappa',
    name: 'Kappa Ninja',
    hp: 155,
    speed: 0.52,
    damage: 30,
    knockbackResist: 0.25,
    score: 160,
    sunDrop: 10,
    sprite: './assets/kappa_jumper.png',
    scale: 1.0,
  },
  beetle: {
    id: 'beetle',
    name: 'Bọ Giáp Samurai',
    hp: 310,
    speed: 0.28,
    damage: 35,
    knockbackResist: 0.62,
    score: 220,
    sunDrop: 15,
    sprite: './assets/armored_beetle.png',
    scale: 1.06,
    isArmored: true,
  },
  ghost: {
    id: 'ghost',
    name: 'Ma Lồng Đèn',
    hp: 210,
    speed: 0.39,
    damage: 28,
    knockbackResist: 0.3,
    score: 200,
    sunDrop: 15,
    sprite: './assets/lantern_ghost.png',
    scale: 1.04,
    isFlying: true,
  },
  tanuki: {
    id: 'tanuki',
    name: 'Tanuki Trống Taiko',
    hp: 460,
    speed: 0.24,
    damage: 42,
    knockbackResist: 0.78,
    score: 340,
    sunDrop: 25,
    sprite: './assets/tanuki_bomber.png',
    scale: 1.12,
    isArmored: true,
  },
  boss: {
    id: 'boss',
    name: 'Boss Bí Ngô Oni',
    hp: 1180,
    speed: 0.21,
    damage: 58,
    knockbackResist: 0.88,
    score: 900,
    sunDrop: 50,
    sprite: './assets/boss_tengu.png',
    scale: 1.32,
    isArmored: true,
  },
};

export interface WaveSpawn {
  enemy: EnemyId;
  count: number;
  interval: number;
  mix?: EnemyId[];
  label?: string;
}

export const WAVES: WaveSpawn[] = [
  { enemy: 'slime', count: 5, interval: 3.8, label: 'Đợt 1: Slime Oni xuất hiện!' },
  { enemy: 'kappa', count: 6, interval: 3.0, mix: ['slime'], label: 'Đợt 2: Kappa Ninja lao tới!' },
  { enemy: 'beetle', count: 5, interval: 3.3, mix: ['slime', 'kappa'], label: 'Đợt 3: Bọ Giáp Samurai!' },
  { enemy: 'ghost', count: 6, interval: 2.9, mix: ['kappa'], label: 'Đợt 4: Ma Lồng Đèn bay vào!' },
  { enemy: 'tanuki', count: 5, interval: 3.4, mix: ['beetle', 'ghost'], label: 'Đợt 5: Tanuki Trống Taiko!' },
  { enemy: 'boss', count: 2, interval: 7.2, mix: ['tanuki', 'kappa'], label: 'Đợt cuối: Boss Bí Ngô Oni!' },
];
