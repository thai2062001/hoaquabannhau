import { EnemyDef, EnemyId, PlantDef, PlantId, StageDef, StageId } from './types';

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const ROWS = 5;
export const COLS = 9;

export const STARTING_SUN = 150;
export const SKY_SUN_INTERVAL = 7.2; // seconds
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

export const STAGE_ORDER: StageId[] = ['spring', 'autumn', 'night'];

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
    startingSun: 150,
    skySunInterval: 7.0,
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
    startingSun: 150,
    skySunInterval: 7.6,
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
    startingSun: 175,
    skySunInterval: 9.2,
    lawnQuad: {
      tl: { x: 342, y: 236 },
      tr: { x: 944, y: 236 },
      bl: { x: 186, y: 604 },
      br: { x: 1126, y: 604 },
    },
  },
};

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Maps normalized grid coordinates (rowF in [0..ROWS], colF in [0..COLS])
 * into 2.5D world coordinates using bilinear interpolation on the lawn quad.
 */
export function gridToWorld(rowF: number, colF: number): Point2D {
  const v = rowF / ROWS;
  const u = colF / COLS;

  // Apply gentle perspective compression near the top row
  const vp = Math.pow(Math.max(0, Math.min(1.5, v)), 1.07);

  const leftX = LAWN_QUAD.tl.x + (LAWN_QUAD.bl.x - LAWN_QUAD.tl.x) * vp;
  const rightX = LAWN_QUAD.tr.x + (LAWN_QUAD.br.x - LAWN_QUAD.tr.x) * vp;
  const y = LAWN_QUAD.tl.y + (LAWN_QUAD.bl.y - LAWN_QUAD.tl.y) * vp;

  return {
    x: leftX + (rightX - leftX) * u,
    y,
  };
}

/** Returns visual scale factor for a row index so closer rows look slightly larger. */
export function rowScale(rowF: number): number {
  const t = Math.max(0, Math.min(1, rowF / (ROWS - 1)));
  return 0.8 + t * 0.28;
}

/** Approximate tile cell width at a given row fraction. */
export function rowCellWidth(rowF: number): number {
  const left = gridToWorld(rowF, 0);
  const right = gridToWorld(rowF, COLS);
  return (right.x - left.x) / COLS;
}

/** Returns the 4 polygon corners of a specific tile (row, col). */
export function getCellPolygon(row: number, col: number): Point2D[] {
  return [
    gridToWorld(row, col),
    gridToWorld(row, col + 1),
    gridToWorld(row + 1, col + 1),
    gridToWorld(row + 1, col),
  ];
}

/** Center ground point where a plant/enemy stands in a tile. */
export function getCellCenter(row: number, col: number): Point2D {
  return gridToWorld(row + 0.56, col + 0.5);
}

/** Hit-test a world point back into (row, col) grid coordinates. */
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

export const PLANT_ORDER: PlantId[] = ['sun', 'pea', 'ice', 'wall', 'chili'];

export const PLANTS: Record<PlantId, PlantDef> = {
  sun: {
    id: 'sun',
    name: 'Hướng Dương',
    hotkey: '1',
    cost: 50,
    cooldown: 5.5,
    hp: 100,
    sprite: './assets/sun_blossom.png',
    sunInterval: 6.8,
    sunValue: 25,
  },
  pea: {
    id: 'pea',
    name: 'Đậu Matcha',
    hotkey: '2',
    cost: 100,
    cooldown: 4.5,
    hp: 115,
    sprite: './assets/matcha_pea.png',
    fireRate: 1.45,
    damage: 24,
    projectileSpeed: 5.1, // columns per second
  },
  ice: {
    id: 'ice',
    name: 'Yuzu Băng',
    hotkey: '3',
    cost: 175,
    cooldown: 6.5,
    hp: 120,
    sprite: './assets/yuzu_ice.png',
    fireRate: 1.65,
    damage: 22,
    projectileSpeed: 4.9,
    slowFactor: 0.48,
    slowDuration: 3.2,
  },
  wall: {
    id: 'wall',
    name: 'Hạt Dẻ Khiên',
    hotkey: '4',
    cost: 50,
    cooldown: 11.0,
    hp: 520,
    sprite: './assets/coconut_wall.png',
  },
  chili: {
    id: 'chili',
    name: 'Ớt Rồng Nổ',
    hotkey: '5',
    cost: 150,
    cooldown: 14.0,
    hp: 160,
    sprite: './assets/chili_bomber.png',
    damage: 420,
    isExplosive: true,
  },
};

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  slime: {
    id: 'slime',
    name: 'Slime Oni',
    hp: 120,
    speed: 0.34,
    damage: 26,
    score: 100,
    sunDrop: 0,
    sprite: './assets/slime_oni.png',
    scale: 1.0,
  },
  beetle: {
    id: 'beetle',
    name: 'Bọ Giáp Samurai',
    hp: 290,
    speed: 0.28,
    damage: 34,
    score: 220,
    sunDrop: 15,
    sprite: './assets/armored_beetle.png',
    scale: 1.06,
  },
  boss: {
    id: 'boss',
    name: 'Boss Bí Ngô Oni',
    hp: 1050,
    speed: 0.21,
    damage: 55,
    score: 800,
    sunDrop: 50,
    sprite: './assets/boss_tengu.png',
    scale: 1.28,
  },
};

export interface WaveSpawn {
  enemy: EnemyId;
  count: number;
  interval: number; // seconds between spawns
  label?: string;
}

export const WAVES: WaveSpawn[] = [
  { enemy: 'slime', count: 5, interval: 4.0, label: 'Đợt 1: Slime Oni xuất hiện!' },
  { enemy: 'slime', count: 7, interval: 3.0, label: 'Đợt 2: Chúng đang kéo đến!' },
  { enemy: 'beetle', count: 5, interval: 3.4, label: 'Đợt 3: Bọ Giáp Samurai!' },
  { enemy: 'beetle', count: 7, interval: 2.5, label: 'Đợt 4: Đợt tấn công lớn!' },
  { enemy: 'boss', count: 2, interval: 7.5, label: 'Đợt cuối: Boss Bí Ngô Oni!' },
];
