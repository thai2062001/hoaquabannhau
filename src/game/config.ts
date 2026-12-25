import { BoonDef, EnemyDef, EnemyId, LevelDef, PlantDef, PlantId, StageDef, StageId, WaveSpawn } from './types';

export const BOONS: BoonDef[] = [
  {
    id: 'ricochet',
    icon: '🎯',
    name: 'Đạn Nảy Liên Hoàn',
    desc: 'Đạn bắn thẳng trúng địch sẽ nảy sang 1 Yokai ở làn kế bên (70% sát thương)!',
    tag: 'COMBO',
  },
  {
    id: 'crit',
    icon: '⚡',
    name: 'Kiếm Khí Chí Mạng',
    desc: '+28% tỉ lệ bạo kích gây 1.85× sát thương kèm chớp vàng anime!',
    tag: 'SÁT THƯƠNG',
  },
  {
    id: 'haste',
    icon: '🌪',
    name: 'Thần Phong Tốc Chiến',
    desc: 'Toàn bộ đội hình tăng +22% tốc độ đánh và tạo ánh nắng!',
    tag: 'TỐC ĐỘ',
  },
  {
    id: 'leech',
    icon: '💖',
    name: 'Hút Linh Lực',
    desc: 'Hạ Yokai hồi 18 máu cho đồng đội yếu nhất & nạp thêm +8% Linh Lực!',
    tag: 'SINH TỒN',
  },
  {
    id: 'sakura_rain',
    icon: '🌸',
    name: 'Mưa Pháo Anh Đào',
    desc: 'Mỗi 7 giây tự triệu hồi 2 quả pháo anh đào rơi từ trời nổ lan!',
    tag: 'TRIỆU HỒI',
  },
  {
    id: 'golden_sun',
    icon: '☀',
    name: 'Bội Thu Ánh Nắng',
    desc: 'Nhận ngay +100 nắng và mỗi cầu nắng rơi được cộng thêm +15!',
    tag: 'KINH TẾ',
  },
];

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const ROWS = 5;
export const COLS = 9;

export const STARTING_SUN = 175;
export const SKY_SUN_VALUE = 25;
export const MAX_PLANT_LEVEL = 3;

export const DEFAULT_LAWN_QUAD = {
  tl: { x: 336, y: 216 },
  tr: { x: 964, y: 216 },
  bl: { x: 218, y: 642 },
  br: { x: 1046, y: 642 },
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
    skySunInterval: 6.2,
    waveBonus: 0,
    lawnQuad: {
      tl: { x: 336, y: 216 },
      tr: { x: 964, y: 216 },
      bl: { x: 218, y: 642 },
      br: { x: 1046, y: 642 },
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
    skySunInterval: 6.6,
    waveBonus: 1,
    lawnQuad: {
      tl: { x: 322, y: 230 },
      tr: { x: 968, y: 230 },
      bl: { x: 180, y: 652 },
      br: { x: 1084, y: 652 },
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
    startingSun: 225,
    skySunInterval: 8.2,
    waveBonus: 2,
    lawnQuad: {
      tl: { x: 362, y: 220 },
      tr: { x: 944, y: 220 },
      bl: { x: 176, y: 696 },
      br: { x: 1090, y: 696 },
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
    skySunInterval: 6.8,
    waveBonus: 3,
    lawnQuad: {
      tl: { x: 326, y: 212 },
      tr: { x: 980, y: 212 },
      bl: { x: 160, y: 656 },
      br: { x: 1120, y: 656 },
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
  if (y < LAWN_QUAD.tl.y - 18 || y > LAWN_QUAD.bl.y + 18) return null;
  const cy = Math.max(LAWN_QUAD.tl.y, Math.min(LAWN_QUAD.bl.y - 1, y));
  const vp = (cy - LAWN_QUAD.tl.y) / (LAWN_QUAD.bl.y - LAWN_QUAD.tl.y);
  const v = Math.pow(Math.max(0, Math.min(1, vp)), 1 / 1.07);
  const leftX = LAWN_QUAD.tl.x + (LAWN_QUAD.bl.x - LAWN_QUAD.tl.x) * vp;
  const rightX = LAWN_QUAD.tr.x + (LAWN_QUAD.br.x - LAWN_QUAD.tr.x) * vp;
  if (x < leftX - 18 || x > rightX + 18) return null;
  const cx = Math.max(leftX, Math.min(rightX - 1, x));
  const u = (cx - leftX) / (rightX - leftX);
  const row = Math.floor(v * ROWS);
  const col = Math.floor(u * COLS);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
  return { row, col };
}

export const PLANT_ORDER: PlantId[] = [
  'sun',
  'pea',
  'wall',
  'ice',
  'bamboo',
  'chili',
  'mortar',
  'lotus',
  'wasabi',
];

export const PLANTS: Record<PlantId, PlantDef> = {
  sun: {
    id: 'sun',
    name: 'Tinh Linh Nắng',
    desc: 'Tạo Ánh Nắng. Ghép cấp để tăng tốc & lượng nắng!',
    hotkey: '1',
    cost: 50,
    cooldown: 4.8,
    hp: 110,
    sprite: './assets/sun_blossom.png',
    sunInterval: 6.2,
    sunValue: 25,
  },
  pea: {
    id: 'pea',
    name: 'Cung Thủ Matcha',
    desc: 'Bắn tên trà năng lượng đẩy lùi nhẹ. Kích Bão Phấn Hoa!',
    hotkey: '2',
    cost: 100,
    cooldown: 3.8,
    hp: 120,
    sprite: './assets/matcha_pea.png',
    fireRate: 1.28,
    damage: 28,
    projectileSpeed: 6.2,
    knockback: 0.14,
  },
  wall: {
    id: 'wall',
    name: 'Hiệp Sĩ Hạt Dẻ',
    desc: 'Chiến binh khiên giáp siêu cứng. Ghép để hồi đầy máu & tăng giáp!',
    hotkey: '3',
    cost: 50,
    cooldown: 9.5,
    hp: 600,
    sprite: './assets/coconut_wall.png',
  },
  ice: {
    id: 'ice',
    name: 'Pháp Sư Yuzu',
    desc: 'Phóng tinh thể băng làm chậm 55%. Combo với Lửa hoặc Thương!',
    hotkey: '4',
    cost: 150,
    cooldown: 5.2,
    hp: 125,
    sprite: './assets/yuzu_ice.png',
    fireRate: 1.48,
    damage: 25,
    projectileSpeed: 5.8,
    knockback: 0.16,
    slowFactor: 0.45,
    slowDuration: 3.6,
  },
  bamboo: {
    id: 'bamboo',
    name: 'Thương Sĩ Trúc',
    desc: 'Đâm thương xuyên giáp 1.8 ô. Đánh địch đóng băng gây Vỡ Băng!',
    hotkey: '5',
    cost: 125,
    cooldown: 5.5,
    hp: 250,
    sprite: './assets/bamboo_lancer.png',
    fireRate: 0.95,
    damage: 46,
    isMelee: true,
    meleeRange: 1.85,
    knockback: 0.24,
  },
  chili: {
    id: 'chili',
    name: 'Vu Nữ Hỏa Ớt',
    desc: 'Bùng nổ hỏa phù 3×3 gây 500 sát thương & kích Tan Chảy!',
    hotkey: '6',
    cost: 150,
    cooldown: 12.5,
    hp: 160,
    sprite: './assets/chili_bomber.png',
    damage: 500,
    isExplosive: true,
  },
  mortar: {
    id: 'mortar',
    name: 'Pháo Hoa Anh Đào',
    desc: 'Bắn pháo hoa Matsuri nổ lan & đánh dấu Bão Phấn Hoa!',
    hotkey: '7',
    cost: 175,
    cooldown: 6.8,
    hp: 130,
    sprite: './assets/sakura_mortar.png',
    fireRate: 2.3,
    damage: 60,
    isLobbed: true,
    splashRadius: 1.3,
    knockback: 0.28,
  },
  lotus: {
    id: 'lotus',
    name: 'Vu Nữ Sen Vàng',
    desc: 'Hồi máu & tăng +35% tốc đánh cho đồng đội 3×3 xung quanh.',
    hotkey: '8',
    cost: 125,
    cooldown: 8.5,
    hp: 150,
    sprite: './assets/lotus_healer.png',
    isHealer: true,
    healInterval: 3.2,
    healAmount: 36,
  },
  wasabi: {
    id: 'wasabi',
    name: 'Xạ Thủ Song Pháo',
    desc: 'Bắn liên thanh 2 mũi năng lượng tốc độ cao, hất lùi mạnh.',
    hotkey: '9',
    cost: 200,
    cooldown: 6.2,
    hp: 135,
    sprite: './assets/wasabi_gatling.png',
    fireRate: 1.38,
    damage: 25,
    burstCount: 2,
    projectileSpeed: 7.0,
    knockback: 0.2,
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
    hp: 215,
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
    hp: 1220,
    speed: 0.2,
    damage: 58,
    knockbackResist: 0.9,
    score: 950,
    sunDrop: 50,
    sprite: './assets/boss_tengu.png',
    scale: 1.32,
    isArmored: true,
    isBoss: true,
  },
};

export const WAVES: WaveSpawn[] = [
  { enemy: 'slime', count: 5, interval: 3.7, label: 'Đợt 1: Slime Oni xuất hiện!' },
  { enemy: 'kappa', count: 6, interval: 2.9, mix: ['slime'], label: 'Đợt 2: Kappa Ninja lao tới!' },
  { enemy: 'beetle', count: 5, interval: 3.2, mix: ['slime', 'kappa'], label: 'Đợt 3: Bọ Giáp Samurai!' },
  { enemy: 'ghost', count: 6, interval: 2.8, mix: ['kappa'], label: 'Đợt 4: Ma Lồng Đèn bay vào!' },
  { enemy: 'tanuki', count: 5, interval: 3.3, mix: ['beetle', 'ghost'], label: 'Đợt 5: Tanuki Trống Taiko!' },
  { enemy: 'boss', count: 2, interval: 7.5, mix: ['tanuki', 'kappa'], label: 'Đợt cuối: Boss Bí Ngô Oni!' },
];

/** Classic Plants vs. Zombies style 8-Level Campaign — each level introduces a new Yokai & unlocks a new Plant! */
export const LEVELS: LevelDef[] = [
  {
    id: 1,
    stage: 'spring',
    title: 'Vòng 1: Khởi Đầu',
    shortTitle: 'V1',
    availablePlants: ['sun', 'pea'],
    featuredEnemy: 'slime',
    unlockReward: 'wall',
    startingSun: 175,
    waves: [
      { enemy: 'slime', count: 4, interval: 4.0, label: 'Đợt 1: Slime Oni tiến vào!' },
      { enemy: 'slime', count: 5, interval: 3.2, label: 'Đợt 2: Đàn Slime đông hơn!' },
      { enemy: 'slime', count: 6, interval: 2.6, label: 'Đợt cuối: Bảo vệ khu vườn!' },
    ],
  },
  {
    id: 2,
    stage: 'spring',
    title: 'Vòng 2: Kappa Ninja',
    shortTitle: 'V2',
    availablePlants: ['sun', 'pea', 'wall'],
    featuredEnemy: 'kappa',
    unlockReward: 'ice',
    startingSun: 175,
    waves: [
      { enemy: 'slime', count: 4, interval: 3.6, label: 'Đợt 1: Slime Oni mở đường!' },
      { enemy: 'kappa', count: 4, interval: 3.3, mix: ['slime'], label: 'Đợt 2: Quái mới — Kappa Ninja!' },
      { enemy: 'kappa', count: 6, interval: 2.7, mix: ['slime'], label: 'Đợt cuối: Bão Kappa tốc độ!' },
    ],
  },
  {
    id: 3,
    stage: 'autumn',
    title: 'Vòng 3: Giáp Samurai',
    shortTitle: 'V3',
    availablePlants: ['sun', 'pea', 'wall', 'ice'],
    featuredEnemy: 'beetle',
    unlockReward: 'bamboo',
    startingSun: 175,
    waves: [
      { enemy: 'slime', count: 4, interval: 3.5, label: 'Đợt 1: Lá đỏ mùa thu!' },
      { enemy: 'beetle', count: 3, interval: 3.8, mix: ['slime'], label: 'Đợt 2: Quái mới — Bọ Giáp Samurai!' },
      { enemy: 'beetle', count: 5, interval: 3.1, mix: ['kappa'], label: 'Đợt 3: Cận vệ bọc thép!' },
      { enemy: 'beetle', count: 6, interval: 2.8, mix: ['kappa', 'slime'], label: 'Đợt cuối: Phá vỡ lớp giáp!' },
    ],
  },
  {
    id: 4,
    stage: 'autumn',
    title: 'Vòng 4: Bão Lá Đỏ',
    shortTitle: 'V4',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo'],
    featuredEnemy: 'beetle',
    unlockReward: 'chili',
    startingSun: 200,
    waves: [
      { enemy: 'kappa', count: 5, interval: 3.2, label: 'Đợt 1: Kappa tập kích!' },
      { enemy: 'beetle', count: 5, interval: 3.2, mix: ['kappa'], label: 'Đợt 2: Thương Sĩ Trúc xuyên giáp!' },
      { enemy: 'beetle', count: 6, interval: 2.7, mix: ['slime', 'kappa'], label: 'Đợt 3: Đợt tấn công lớn!' },
      { enemy: 'beetle', count: 7, interval: 2.5, mix: ['kappa'], label: 'Đợt cuối: Giữ vững phòng tuyến!' },
    ],
  },
  {
    id: 5,
    stage: 'night',
    title: 'Vòng 5: Ma Lồng Đèn',
    shortTitle: 'V5',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili'],
    featuredEnemy: 'ghost',
    unlockReward: 'mortar',
    startingSun: 225,
    waves: [
      { enemy: 'slime', count: 5, interval: 3.4, label: 'Đợt 1: Đêm trăng đình cổ!' },
      { enemy: 'ghost', count: 4, interval: 3.3, mix: ['slime'], label: 'Đợt 2: Quái mới — Ma Lồng Đèn bay!' },
      { enemy: 'ghost', count: 6, interval: 2.8, mix: ['kappa'], label: 'Đợt 3: Bóng ma rực sáng!' },
      { enemy: 'ghost', count: 6, interval: 2.6, mix: ['beetle'], label: 'Đợt cuối: Dùng Vu Nữ Hỏa Ớt dọn sân!' },
    ],
  },
  {
    id: 6,
    stage: 'night',
    title: 'Vòng 6: Trống Taiko',
    shortTitle: 'V6',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili', 'mortar'],
    featuredEnemy: 'tanuki',
    unlockReward: 'lotus',
    startingSun: 225,
    waves: [
      { enemy: 'ghost', count: 5, interval: 3.1, label: 'Đợt 1: Ma Lồng Đèn tuần tra!' },
      { enemy: 'tanuki', count: 3, interval: 3.9, mix: ['ghost'], label: 'Đợt 2: Quái mới — Tanuki Trống Taiko!' },
      { enemy: 'tanuki', count: 5, interval: 3.2, mix: ['beetle'], label: 'Đợt 3: Pháo Hoa Anh Đào nổ lan!' },
      { enemy: 'tanuki', count: 6, interval: 2.9, mix: ['ghost', 'kappa'], label: 'Đợt cuối: Trống trận vang rền!' },
    ],
  },
  {
    id: 7,
    stage: 'winter',
    title: 'Vòng 7: Tuyết Trắng',
    shortTitle: 'V7',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili', 'mortar', 'lotus'],
    featuredEnemy: 'tanuki',
    unlockReward: 'wasabi',
    startingSun: 225,
    waves: [
      { enemy: 'kappa', count: 6, interval: 2.9, mix: ['slime'], label: 'Đợt 1: Bão tuyết kéo đến!' },
      { enemy: 'ghost', count: 6, interval: 2.8, mix: ['beetle'], label: 'Đợt 2: Vu Nữ Sen Vàng hồi máu 3×3!' },
      { enemy: 'tanuki', count: 5, interval: 3.1, mix: ['ghost'], label: 'Đợt 3: Binh đoàn mùa đông!' },
      { enemy: 'tanuki', count: 6, interval: 2.7, mix: ['beetle', 'kappa'], label: 'Đợt 4: Đợt tấn công lớn!' },
      { enemy: 'tanuki', count: 7, interval: 2.5, mix: ['ghost', 'beetle'], label: 'Đợt cuối: Mở khóa Xạ Thủ Song Pháo!' },
    ],
  },
  {
    id: 8,
    stage: 'winter',
    title: 'Vòng 8: Boss Bí Ngô',
    shortTitle: 'V8',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili', 'mortar', 'lotus', 'wasabi'],
    featuredEnemy: 'boss',
    startingSun: 250,
    waves: [
      { enemy: 'kappa', count: 6, interval: 2.8, mix: ['slime'], label: 'Đợt 1: Tiền trạm của Boss!' },
      { enemy: 'beetle', count: 5, interval: 3.0, mix: ['ghost'], label: 'Đợt 2: Xạ Thủ Song Pháo khai hỏa!' },
      { enemy: 'tanuki', count: 5, interval: 3.1, mix: ['kappa', 'ghost'], label: 'Đợt 3: Tổng tấn công!' },
      { enemy: 'boss', count: 1, interval: 6.0, mix: ['tanuki', 'beetle'], label: 'Đợt 4: 👹 Boss Bí Ngô Oni xuất trận!' },
      { enemy: 'boss', count: 2, interval: 7.2, mix: ['tanuki', 'ghost'], label: 'Đợt cuối: 👹 ĐẠI CHIẾN SONG BOSS!' },
    ],
  },
];
