import { BoonDef, EnemyDef, EnemyId, LevelDef, LeylineDef, LeylineKind, PlantDef, PlantId, StageDef, StageId, WaveSpawn } from './types';

export const MAX_BOON_LEVEL = 3;

export const LEYLINES: Record<LeylineKind, LeylineDef> = {
  flame: {
    id: 'flame',
    icon: '🔥',
    name: 'Ô Hỏa Mạch',
    shortName: 'Hỏa Mạch',
    color: 0xff7b29,
    desc: 'Mọi đạn/chém từ ô này nhuốm 🔥 Lửa (+20% ST) — kích Tan Chảy / Quá Tải / Hỏa Hoa!',
  },
  spirit: {
    id: 'spirit',
    icon: '🌀',
    name: 'Ô Tụ Linh',
    shortName: 'Tụ Linh',
    color: 0xa474ff,
    desc: 'Nạp Chiêu MOBA nhanh ×1.75 & tăng +25% tốc tạo Ánh Nắng / hồi máu!',
  },
  echo: {
    id: 'echo',
    icon: '⭐',
    name: 'Ô Song Ảnh',
    shortName: 'Song Ảnh',
    color: 0xffd54f,
    desc: '35% tỉ lệ nhân đôi đòn bắn, cú chém hoặc Ánh Nắng kèm chớp vàng!',
  },
  frost: {
    id: 'frost',
    icon: '❄️',
    name: 'Ô Sương Hàn',
    shortName: 'Sương Hàn',
    color: 0x6cecff,
    desc: 'Yokai đi qua tự dính ❄️ Băng (-40% tốc) mở combo • Tướng đứng đây phản băng kẻ cắn!',
  },
};

export const BOONS: BoonDef[] = [
  {
    id: 'ricochet',
    icon: '🎯',
    name: 'Tên Nảy Liên Hoàn',
    tag: 'COMBO',
    tiers: [
      'Đạn trúng địch bật nảy theo vòng cung sang 1 Yokai kế bên (70% ST).',
      'Nảy sang tối đa 2 mục tiêu liên tiếp (85% ST) kèm tia chớp nhanh!',
      'CỰC Ý: Nảy chuỗi 3 mục tiêu (100% ST) + hất lùi mạnh mọi mục tiêu!',
    ],
  },
  {
    id: 'crit',
    icon: '⚡',
    name: 'Kiếm Khí Chí Mạng',
    tag: 'BẠO KÍCH',
    tiers: [
      '+25% tỉ lệ Bạo Kích gây 1.75× sát thương kèm chớp vàng anime!',
      '+42% tỉ lệ Bạo Kích gây 2.0× sát thương + rung giật chấn động!',
      'CỰC Ý: +62% Bạo Kích gây 2.35× sát thương & nạp thêm +4% Linh Lực!',
    ],
  },
  {
    id: 'haste',
    icon: '🌪',
    name: 'Thần Phong Tốc Chiến',
    tag: 'TỐC ĐỘ',
    tiers: [
      'Toàn đội hình tăng +20% tốc đánh và tốc độ tạo Ánh Nắng!',
      'Toàn đội hình tăng +40% tốc đánh và tốc độ tạo Ánh Nắng!',
      'CỰC Ý: Toàn đội hình tăng +65% tốc đánh, bắn như bão táp!',
    ],
  },
  {
    id: 'pierce_wind',
    icon: '🍃',
    name: 'Tên Xuyên Phong',
    tag: 'XUYÊN THẤU',
    tiers: [
      'Tên Matcha & Song Pháo xuyên thêm +1 Yokai phía sau (80% ST).',
      'Đạn xuyên thêm +2 Yokai trên cùng hàng (90% ST)!',
      'CỰC Ý: Đạn xuyên +3 Yokai (100% ST) kèm gió cắt đẩy lùi cả hàng!',
    ],
  },
  {
    id: 'twin_volleys',
    icon: '🏹',
    name: 'Song Tiễn Liên Xạ',
    tag: 'ĐA TIỄN',
    tiers: [
      '30% tỉ lệ bắn thêm 1 mũi tên/tinh thể phụ bay song song cực lực!',
      '55% tỉ lệ bắn thêm 1 đạn phụ (85% ST) cho mọi xạ thủ & pháp sư!',
      'CỰC Ý: 90% tỉ lệ bắn thêm đạn đôi liên hoàn như mưa tên!',
    ],
  },
  {
    id: 'flame_enchant',
    icon: '🔥',
    name: 'Hỏa Phù Gia Trì',
    tag: 'NGUYÊN TỐ',
    tiers: [
      'Mỗi phát bắn thứ 4 hóa Đạn Lửa (+40% ST) & kích 🔥 TAN CHẢY!',
      'Mỗi phát bắn thứ 3 hóa Đạn Lửa (+65% ST) & nổ lan nhỏ!',
      'CỰC Ý: Mỗi phát bắn thứ 2 hóa Đạn Lửa (+95% ST) & kích Tan Chảy liên tục!',
    ],
  },
  {
    id: 'frost_nova',
    icon: '❄️',
    name: 'Hàn Băng Kết Giới',
    tag: 'KHỐNG CHẾ',
    tiers: [
      'Hạ Yokai dính Băng sẽ nổ vòng băng làm chậm địch quanh 1.5 ô!',
      'Vòng băng gây thêm 65 ST & đóng băng cứng 1.1 giây mọi địch gần đó!',
      'CỰC Ý: Vòng băng nổ 120 ST, đóng băng 1.8 giây & làm chậm cả 3 hàng!',
    ],
  },
  {
    id: 'lightning_chain',
    icon: '🌩',
    name: 'Lôi Thần Giáng Thế',
    tag: 'TRIỆU HỒI',
    tiers: [
      'Mỗi 6.5 giây giáng Thiên Lôi (110 ST) vào Yokai máu cao nhất!',
      'Mỗi 5.0 giây giáng Thiên Lôi (165 ST) & giật lan 2 địch gần bên!',
      'CỰC Ý: Mỗi 3.6 giây giáng Song Lôi (230 ST) lan 3 địch + choáng nhẹ!',
    ],
  },
  {
    id: 'sakura_rain',
    icon: '🌸',
    name: 'Mưa Pháo Anh Đào',
    tag: 'TRIỆU HỒI',
    tiers: [
      'Mỗi 7 giây triệu hồi 2 pháo hoa Anh Đào nổ lan & đánh dấu Phấn Hoa!',
      'Mỗi 5.5 giây triệu hồi 3 pháo hoa Anh Đào (105 ST) phủ rộng sân!',
      'CỰC Ý: Mỗi 4.2 giây giáng 5 pháo hoa Anh Đào (145 ST) bùng nổ toàn sân!',
    ],
  },
  {
    id: 'iron_aegis',
    icon: '🛡',
    name: 'Giáp Thần Bất Hoại',
    tag: 'PHÒNG THỦ',
    tiers: [
      '+35% Máu tối đa cho cả đội & hồi ngay 35% máu hiện tại!',
      '+70% Máu tối đa & phản 35 ST/giây khi Yokai cắn Hiệp Sĩ Hạt Dẻ!',
      'CỰC Ý: +115% Máu tối đa & phản 75 ST/giây kèm đẩy lùi Yokai!',
    ],
  },
  {
    id: 'leech',
    icon: '💖',
    name: 'Hút Linh Lực',
    tag: 'SINH TỒN',
    tiers: [
      'Hạ Yokai hồi 20 máu cho đồng đội yếu nhất & +7% Linh Lực!',
      'Hạ Yokai hồi 36 máu cho 2 đồng đội yếu nhất & +11% Linh Lực!',
      'CỰC Ý: Hạ Yokai hồi 55 máu toàn hàng gần nhất & +16% Linh Lực!',
    ],
  },
  {
    id: 'golden_sun',
    icon: '☀',
    name: 'Bội Thu Ánh Nắng',
    tag: 'KINH TẾ',
    tiers: [
      'Nhận ngay +60 ☀ và mỗi Mặt Trời thu được cộng thêm +5 ☀!',
      'Nhận ngay +95 ☀ và mỗi Mặt Trời thu được cộng thêm +10 ☀!',
      'CỰC Ý: Nhận ngay +140 ☀ và mỗi Mặt Trời cộng thêm +18 ☀!',
    ],
  },
  {
    id: 'swift_deploy',
    icon: '📜',
    name: 'Ấn Triệu Hồi Thần Tốc',
    tag: 'CHIẾN THUẬT',
    tiers: [
      'Giảm 25% hồi chiêu đặt tướng & giảm 30% hồi chiêu nút ⇄ Đổi!',
      'Giảm 42% hồi chiêu đặt tướng & 50% hồi chiêu nút ⇄ Đổi!',
      'CỰC Ý: Giảm 58% hồi chiêu đặt tướng & ⇄ Đổi gần như tức thì!',
    ],
  },
  {
    id: 'katana_mastery',
    icon: '⚔️',
    name: 'Kiếm Đạo Cực Ý',
    tag: 'TUYỆT CHIÊU',
    tiers: [
      'Nạp Linh Lực nhanh +35% & Nhất Kiếm Anh Đào tăng lên 460 ST!',
      'Nạp Linh Lực nhanh +70% & Nhất Kiếm Anh Đào tăng lên 620 ST + rộng hơn!',
      'CỰC Ý: Nạp Linh Lực +110% & Nhất Kiếm Anh Đào chém 850 ST càn quét sân!',
    ],
  },
];

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const ROWS = 5;
export const COLS = 9;

export const STARTING_SUN = 125;
export const SKY_SUN_VALUE = 25;
export const MAX_PLANT_LEVEL = 3;

export const DEFAULT_LAWN_QUAD = {
  tl: { x: 338, y: 212 },
  tr: { x: 965, y: 212 },
  bl: { x: 218, y: 641 },
  br: { x: 1049, y: 641 },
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
    startingSun: 125,
    skySunInterval: 10.5,
    waveBonus: 0,
    lawnQuad: {
      tl: { x: 338, y: 212 },
      tr: { x: 965, y: 212 },
      bl: { x: 218, y: 641 },
      br: { x: 1049, y: 641 },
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
    startingSun: 125,
    skySunInterval: 11.0,
    waveBonus: 1,
    lawnQuad: {
      tl: { x: 325, y: 230 },
      tr: { x: 970, y: 230 },
      bl: { x: 180, y: 653 },
      br: { x: 1085, y: 653 },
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
    startingSun: 150,
    skySunInterval: 13.5,
    waveBonus: 2,
    lawnQuad: {
      tl: { x: 363, y: 218 },
      tr: { x: 944, y: 218 },
      bl: { x: 162, y: 720 },
      br: { x: 1096, y: 720 },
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
    startingSun: 150,
    skySunInterval: 11.5,
    waveBonus: 3,
    lawnQuad: {
      tl: { x: 326, y: 214 },
      tr: { x: 980, y: 214 },
      bl: { x: 160, y: 654 },
      br: { x: 1122, y: 654 },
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
  if (y < LAWN_QUAD.tl.y - 8 || y > LAWN_QUAD.bl.y + 10) return null;
  const cy = Math.max(LAWN_QUAD.tl.y, Math.min(LAWN_QUAD.bl.y - 1, y));
  const vp = (cy - LAWN_QUAD.tl.y) / (LAWN_QUAD.bl.y - LAWN_QUAD.tl.y);
  const v = Math.pow(Math.max(0, Math.min(1, vp)), 1 / 1.07);
  const leftX = LAWN_QUAD.tl.x + (LAWN_QUAD.bl.x - LAWN_QUAD.tl.x) * vp;
  const rightX = LAWN_QUAD.tr.x + (LAWN_QUAD.br.x - LAWN_QUAD.tr.x) * vp;
  if (x < leftX - 10 || x > rightX + 10) return null;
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
    desc: 'Tạo Ánh Nắng • 🌟 Bình Minh: Tặng thêm ☀ & nạp +18% chiêu cho đồng đội 3×3!',
    hotkey: '1',
    cost: 50,
    cooldown: 6.2,
    hp: 110,
    sprite: './assets/sun_blossom.png',
    sunInterval: 11.5,
    sunValue: 25,
    skillName: '☀️ Bình Minh Rực Rỡ',
    skillDesc: 'Tỏa sóng nắng tặng thêm Mặt Trời & nạp +18% hồi chiêu cho tinh linh xung quanh',
    skillCooldown: 22,
  },
  pea: {
    id: 'pea',
    name: 'Tinh Linh Trà Xanh',
    desc: '🍃 Hệ Thảo • Bắn lá năng lượng • 🌙 Cung Ánh Sáng: Xuyên cả hàng & kích 🌸 Bão Phấn Hoa!',
    hotkey: '2',
    cost: 100,
    cooldown: 3.8,
    hp: 120,
    sprite: './assets/matcha_pea.png',
    elementBadge: '🍃',
    fireRate: 1.28,
    damage: 28,
    projectileSpeed: 6.2,
    knockback: 0.14,
    skillName: '🌙 Cung Ánh Sáng',
    skillDesc: 'Phóng đại sóng trăng lưỡi liềm xuyên qua toàn bộ Yokai trên 1 hàng!',
    skillCooldown: 8.5,
  },
  wall: {
    id: 'wall',
    name: 'Tinh Linh Hạt Dẻ',
    desc: 'Lá chắn siêu bền • 🛡 Tường Rễ Bất Hoại (Braum): Đập sóng đẩy lùi + choáng 1.2s & hồi 15% máu!',
    hotkey: '3',
    cost: 50,
    cooldown: 9.5,
    hp: 620,
    sprite: './assets/coconut_wall.png',
    skillName: '🛡 Tường Rễ Bất Hoại',
    skillDesc: 'Đập sóng rễ vàng làm choáng & đẩy lùi Yokai phía trước + tự hồi 15% máu',
    skillCooldown: 9.0,
  },
  ice: {
    id: 'ice',
    name: 'Tinh Linh Sương Yuzu',
    desc: '❄️ Hệ Băng • Gắn ấn Băng (kích 🔥 Tan Chảy / ❄️ Vỡ Băng / ⚡ Siêu Dẫn) • 🌀 Cổng Truyền Tống!',
    hotkey: '4',
    cost: 150,
    cooldown: 5.2,
    hp: 125,
    sprite: './assets/yuzu_ice.png',
    elementBadge: '❄️',
    fireRate: 1.48,
    damage: 25,
    projectileSpeed: 5.8,
    knockback: 0.16,
    slowFactor: 0.45,
    slowDuration: 4.2,
    skillName: '🌀 Cổng Truyền Tống',
    skillDesc: 'Mở vòng cổ ngữ dưới nhóm Yokai đi đầu, dịch chuyển toàn bộ về cuối hàng!',
    skillCooldown: 11.0,
  },
  bamboo: {
    id: 'bamboo',
    name: 'Tinh Linh Măng Trúc',
    desc: '🎋 Hệ Phong • Cắt gió tầm gần (đứng sau Hạt Dẻ), kích ❄️ Vỡ Băng & 🌸 Bão Phấn Hoa • 🌪 Lốc Xoáy!',
    hotkey: '5',
    cost: 125,
    cooldown: 5.5,
    hp: 250,
    sprite: './assets/bamboo_lancer.png',
    elementBadge: '🎋',
    fireRate: 0.95,
    damage: 46,
    isMelee: true,
    meleeRange: 2.25,
    knockback: 0.24,
    skillName: '🌪 Lốc Xoáy Kiếm Khí',
    skillDesc: 'Phóng cơn lốc xanh cuồn cuộn xuyên hàng hất tung địch & kích Vỡ Băng!',
    skillCooldown: 7.5,
  },
  chili: {
    id: 'chili',
    name: 'Tinh Linh Hỏa Ớt',
    desc: '🔥 Hệ Hỏa • Nổ 500 ST + vùng dung nham 4.5s, kích 🔥 Tan Chảy / 💥 Quá Tải / 🌺 Hỏa Hoa!',
    hotkey: '6',
    cost: 150,
    cooldown: 12.5,
    hp: 160,
    sprite: './assets/chili_bomber.png',
    elementBadge: '🔥',
    damage: 500,
    isExplosive: true,
    skillName: '🌋 Địa Ngục Hỏa Trận',
    skillDesc: 'Sau khi nổ để lại vùng lửa dung nham 3×3 thiêu đốt 60 ST/giây trong 4.5 giây',
  },
  mortar: {
    id: 'mortar',
    name: 'Tinh Linh Hoa Anh Đào',
    desc: '🌸 Hệ Hoa • Gắn dấu Phấn Hoa (kích 🌸 Bão Phấn Hoa / 🌺 Hỏa Hoa) • 🌌 Hố Đen Anh Đào!',
    hotkey: '7',
    cost: 175,
    cooldown: 6.8,
    hp: 130,
    sprite: './assets/sakura_mortar.png',
    elementBadge: '🌸',
    fireRate: 2.3,
    damage: 60,
    isLobbed: true,
    splashRadius: 1.3,
    knockback: 0.28,
    skillName: '🌌 Hố Đen Anh Đào',
    skillDesc: 'Hút gom Yokai từ 3 hàng tụ lại 1 tâm điểm rồi kích nổ sóng chấn động hồng!',
    skillCooldown: 10.0,
  },
  lotus: {
    id: 'lotus',
    name: 'Tinh Linh Sen Vàng',
    desc: 'Hồi máu & tốc đánh 3×3 • ✨ Thánh Quang (Soraka): Hồi máu TOÀN SÂN & nạp +25% chiêu cho cả đội!',
    hotkey: '8',
    cost: 125,
    cooldown: 8.5,
    hp: 150,
    sprite: './assets/lotus_healer.png',
    isHealer: true,
    healInterval: 3.2,
    healAmount: 36,
    skillName: '✨ Thánh Quang Hồi Sinh',
    skillDesc: 'Hồi +45 máu toàn sân & tăng +25% tiến độ hồi chiêu đặc biệt cho mọi đồng đội',
    skillCooldown: 12.0,
  },
  wasabi: {
    id: 'wasabi',
    name: 'Tinh Linh Lôi Quất',
    desc: '⚡ Hệ Lôi • Bắn liên thanh 2 tia, kích ⚡ Siêu Dẫn & 💥 Quá Tải phá Giáp • ⚡ Đại Pháo Quang Năng!',
    hotkey: '9',
    cost: 200,
    cooldown: 6.2,
    hp: 135,
    sprite: './assets/wasabi_gatling.png',
    elementBadge: '⚡',
    fireRate: 1.38,
    damage: 25,
    burstCount: 2,
    projectileSpeed: 7.0,
    knockback: 0.2,
    skillName: '⚡ Đại Pháo Quang Năng',
    skillDesc: 'Khóa tia ngắm rồi bắn luồng Laser Quang Năng tức thì xuyên suốt cả hàng!',
    skillCooldown: 9.5,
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
    traitName: '🟣 Phân Thân (Slime Mẫu V3+)',
    traitDesc: 'Từ V3+, Slime Mẫu (vòng tím) khi chết tách thành 2 Slime Con chạy nhanh!',
    counterHint: '🔥 Lửa / ❄️ Đóng Băng / 💥 Nổ AOE triệt tiêu phân thân!',
  },
  kappa: {
    id: 'kappa',
    name: 'Kappa Ninja',
    hp: 155,
    speed: 0.52,
    damage: 30,
    knockbackResist: 0.25,
    score: 160,
    sunDrop: 0,
    sprite: './assets/kappa_jumper.png',
    scale: 1.0,
    canVault: true,
    traitName: '🤸 Nhảy Vượt Tuyến Đầu',
    traitDesc: 'Lao nhanh và nhảy nhào lộn qua đầu Tinh Linh đầu tiên để cắn tuyến sau!',
    counterHint: '🛡 Hạt Dẻ chặn đứng + choáng • ❄️ Băng khóa đà nhảy!',
  },
  beetle: {
    id: 'beetle',
    name: 'Bọ Giáp Samurai',
    hp: 290,
    speed: 0.28,
    damage: 35,
    knockbackResist: 0.62,
    score: 220,
    sunDrop: 5,
    sprite: './assets/armored_beetle.png',
    scale: 1.06,
    isArmored: true,
    frontShieldHp: 135,
    traitName: '🛡 Khiên Sắt Mặt Trước',
    traitDesc: 'Giơ khiên giảm 55% ST đạn bay thẳng (Matcha/Yuzu/Lôi) cho tới khi vỡ khiên!',
    counterHint: '🌸 Anh Đào bắn qua khiên • 🎋 Măng Trúc xuyên giáp • 🔥/Combo vỡ khiên!',
  },
  kitsune: {
    id: 'kitsune',
    name: 'Hồ Ly Ảo Ảnh',
    hp: 230,
    speed: 0.34,
    damage: 30,
    knockbackResist: 0.36,
    score: 270,
    sunDrop: 10,
    sprite: './assets/kitsune_mage.png',
    scale: 1.06,
    isFlying: true,
    isSupport: true,
    canBlink: true,
    traitName: '🦊 Hồ Hỏa & Ảo Ảnh Đổi Hàng',
    traitDesc: 'Hồi máu + tăng tốc bầy 3×3; dưới 55% HP lập tức dịch chuyển sang hàng kề né đòn!',
    counterHint: '❄️ Băng khóa phép đổi hàng • 🌸 Hố Đen gom lại xử lý!',
  },
  ghost: {
    id: 'ghost',
    name: 'Ma Lồng Đèn',
    hp: 215,
    speed: 0.39,
    damage: 28,
    knockbackResist: 0.3,
    score: 200,
    sunDrop: 5,
    sprite: './assets/lantern_ghost.png',
    scale: 1.04,
    isFlying: true,
    canPhase: true,
    traitName: '👻 U Linh Xuyên Vật Cản',
    traitDesc: 'Bay mờ ảo xuyên thẳng qua Hạt Dẻ & tuyến đầu, né chém tầm thấp khi đang bay!',
    counterHint: '⚡ Lôi / ❄️ Băng / 🌸 Hoa / 🔥 Lửa đánh rơi Lộ Nguyên Hình (+25% ST)!',
  },
  tanuki: {
    id: 'tanuki',
    name: 'Tanuki Trống Taiko',
    hp: 460,
    speed: 0.24,
    damage: 42,
    knockbackResist: 0.78,
    score: 340,
    sunDrop: 15,
    sprite: './assets/tanuki_bomber.png',
    scale: 1.12,
    isArmored: true,
    canBombard: true,
    traitName: '🥁 Pháo Thủ Ném Bom Tuyến Sau',
    traitDesc: 'Đập trống gồng 1.3s rồi ném Bom Taiko vòng cung nổ tuyến sau (hiện vòng ngắm đỏ)!',
    counterHint: '⇄ Đổi né vòng đỏ • 🪷 Sen Vàng cứu máu • ❄️/⚡/🎋 ngắt gồng trống!',
  },
  boss: {
    id: 'boss',
    name: 'Boss Bí Ngô Oni',
    hp: 1220,
    speed: 0.2,
    damage: 58,
    knockbackResist: 0.9,
    score: 950,
    sunDrop: 35,
    sprite: './assets/boss_tengu.png',
    scale: 1.32,
    isArmored: true,
    isBoss: true,
    traitName: '👹 Đập Đất & 2 Pha Cầu Lửa Triệu Hồi',
    traitDesc: 'Đập đất làm choáng 3×3; ở mốc 65% & 30% HP gọi 2 Slime Con + ném Cầu Lửa Bí Ngô!',
    counterHint: '⇄ Đổi né Cầu Lửa • 🪷 Sen Vàng hồi cả đội • Combo phá 🛡 Giáp!',
  },
};

export const WAVES: WaveSpawn[] = [
  { enemy: 'slime', count: 5, interval: 3.7, label: 'Đợt 1: Slime Oni xuất hiện!' },
  { enemy: 'kappa', count: 6, interval: 2.9, mix: ['slime'], label: 'Đợt 2: Kappa Ninja lao tới!' },
  { enemy: 'beetle', count: 5, interval: 3.2, mix: ['slime', 'kappa'], label: 'Đợt 3: Bọ Giáp Samurai!' },
  { enemy: 'kitsune', count: 5, interval: 3.1, mix: ['beetle', 'kappa'], label: 'Đợt 4: 🦊 Hồ Ly Ảo Ảnh tăng tốc bầy Yokai!' },
  { enemy: 'ghost', count: 6, interval: 2.8, mix: ['kitsune', 'kappa'], label: 'Đợt 5: Ma Lồng Đèn bay vào!' },
  { enemy: 'tanuki', count: 5, interval: 3.3, mix: ['beetle', 'kitsune', 'ghost'], label: 'Đợt 6: Tanuki Trống Taiko!' },
  { enemy: 'boss', count: 2, interval: 7.5, mix: ['tanuki', 'kitsune'], label: 'Đợt cuối: Boss Bí Ngô Oni!' },
];

/** Extended 8-Level Anime Campaign (5 to 8 rich waves per level; Levels 4–8 are Elemental Trial Rooms with 🛡 Elemental Wards!) */
export const LEVELS: LevelDef[] = [
  {
    id: 1,
    stage: 'spring',
    title: 'Vòng 1: Khởi Đầu',
    shortTitle: 'V1',
    availablePlants: ['sun', 'pea'],
    featuredEnemy: 'slime',
    unlockReward: 'wall',
    startingSun: 125,
    waves: [
      { enemy: 'slime', count: 5, interval: 4.1, label: 'Đợt 1: Slime Oni tiến vào khu vườn!' },
      { enemy: 'slime', count: 6, interval: 3.5, label: 'Đợt 2: Đàn Slime kéo đến đông hơn!' },
      { enemy: 'slime', count: 8, interval: 3.0, label: 'Đợt 3: Cờ đỏ — Ghép tướng & nâng thẻ bài!' },
      { enemy: 'slime', count: 9, interval: 2.6, label: 'Đợt 4: Làn sóng Slime tràn 5 hàng!' },
      { enemy: 'slime', count: 11, interval: 2.2, label: 'Đợt cuối: Bảo vệ Đền Anh Đào!' },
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
    startingSun: 125,
    waves: [
      { enemy: 'slime', count: 5, interval: 3.8, label: 'Đợt 1: Slime Oni mở đường!' },
      { enemy: 'kappa', count: 5, interval: 3.4, mix: ['slime'], label: 'Đợt 2: Quái mới — Kappa Ninja tốc độ!' },
      { enemy: 'kappa', count: 7, interval: 2.9, mix: ['slime'], label: 'Đợt 3: Tinh Linh Hạt Dẻ chặn tuyến đầu!' },
      { enemy: 'kappa', count: 8, interval: 2.5, mix: ['slime'], label: 'Đợt 4: Đột kích liên hoàn!' },
      { enemy: 'kappa', count: 10, interval: 2.2, mix: ['slime'], label: 'Đợt cuối: Bão Kappa đại náo!' },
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
    startingSun: 150,
    waves: [
      { enemy: 'slime', count: 5, interval: 3.6, label: 'Đợt 1: Lá đỏ mùa thu rơi!' },
      { enemy: 'kappa', count: 6, interval: 3.2, mix: ['slime'], label: 'Đợt 2: Tiền quân Kappa!' },
      { enemy: 'beetle', count: 4, interval: 3.8, mix: ['slime'], label: 'Đợt 3: Quái mới — Bọ Giáp Samurai!' },
      { enemy: 'beetle', count: 6, interval: 3.2, mix: ['kappa'], label: 'Đợt 4: Tinh Linh Sương Yuzu làm chậm & truyền tống!' },
      { enemy: 'beetle', count: 7, interval: 2.8, mix: ['kappa', 'slime'], label: 'Đợt 5: Cận vệ bọc thép tràn vào!' },
      { enemy: 'beetle', count: 9, interval: 2.4, mix: ['kappa', 'slime'], label: 'Đợt cuối: Phá tan đội hình Samurai!' },
    ],
  },
  {
    id: 4,
    stage: 'autumn',
    title: 'Vòng 4: Phòng Vỡ Băng',
    shortTitle: 'V4🧪',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo'],
    featuredEnemy: 'kitsune',
    unlockReward: 'chili',
    startingSun: 175,
    elementalTrial: true,
    wardChance: 0.6,
    elementalHint: '❄️ Sương Yuzu + 🎋 Măng Trúc (Vỡ Băng) phá 🛡 Giáp Kháng Thường cực nhanh!',
    waves: [
      { enemy: 'kappa', count: 6, interval: 3.4, mix: ['slime'], label: '🧪 Đợt 1: Chuẩn bị cặp ❄️+🎋 trước khi Giáp xuất hiện!' },
      { enemy: 'kitsune', count: 4, interval: 3.6, mix: ['beetle'], label: 'Đợt 2: 🛡 Giáp xuất hiện — Kích ❄️ VỠ BĂNG phá giáp!' },
      { enemy: 'beetle', count: 6, interval: 2.9, mix: ['kitsune', 'kappa'], label: 'Đợt 3: 🛡 Đội Giáp Kháng Thường tiến công!' },
      { enemy: 'kitsune', count: 7, interval: 2.6, mix: ['kappa', 'beetle'], label: 'Đợt 4: Lửa Hồ Ly dẫn đường Ninja!' },
      { enemy: 'beetle', count: 8, interval: 2.6, mix: ['kitsune', 'kappa'], label: 'Đợt 5: Phá giáp liên hoàn bằng ❄️ VỠ BĂNG!' },
      { enemy: 'kitsune', count: 9, interval: 2.3, mix: ['beetle', 'kappa'], label: 'Đợt cuối: Tổng tiến công Cửu Vĩ Hồ!' },
    ],
  },
  {
    id: 5,
    stage: 'night',
    title: 'Vòng 5: Phòng Tan Chảy',
    shortTitle: 'V5🧪',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili'],
    featuredEnemy: 'ghost',
    unlockReward: 'mortar',
    startingSun: 175,
    elementalTrial: true,
    wardChance: 0.68,
    elementalHint: '❄️ Sương Yuzu ↔ 🔥 Hỏa Ớt (Tan Chảy 2.15×) & ❄️+🎋 phá 🛡 Giáp đêm trăng!',
    waves: [
      { enemy: 'slime', count: 6, interval: 3.4, label: '🧪 Đợt 1: Lên ❄️ Băng & 🔥 Lửa chuẩn bị phá 🛡 Giáp!' },
      { enemy: 'ghost', count: 5, interval: 3.4, mix: ['slime'], label: 'Đợt 2: 🛡 Ma Lồng Đèn Giáp — Kích 🔥 TAN CHẢY!' },
      { enemy: 'ghost', count: 6, interval: 3.0, mix: ['kappa'], label: 'Đợt 3: Bóng ma lập lòe giữa đêm!' },
      { enemy: 'beetle', count: 6, interval: 3.1, mix: ['ghost', 'kitsune'], label: 'Đợt 4: Samurai kết hợp Hồ Ly & Ma Lồng Đèn!' },
      { enemy: 'ghost', count: 8, interval: 2.6, mix: ['kappa'], label: 'Đợt 5: Combo 🔥 TAN CHẢY quét sạch màn đêm!' },
      { enemy: 'ghost', count: 9, interval: 2.4, mix: ['beetle', 'kitsune'], label: 'Đợt 6: Bầy ma áp sát hiên gỗ!' },
      { enemy: 'ghost', count: 11, interval: 2.1, mix: ['beetle', 'kappa'], label: 'Đợt cuối: Thanh tẩy đêm trăng!' },
    ],
  },
  {
    id: 6,
    stage: 'night',
    title: 'Vòng 6: Phòng Phấn Hoa',
    shortTitle: 'V6🧪',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili', 'mortar'],
    featuredEnemy: 'tanuki',
    unlockReward: 'lotus',
    startingSun: 175,
    elementalTrial: true,
    wardChance: 0.74,
    elementalHint: '🌸 Anh Đào + 🍃 Trà Xanh (Bão Phấn Hoa) hoặc 🌸↔🔥 (Hỏa Hoa) phá 🛡 Giáp Taiko!',
    waves: [
      { enemy: 'ghost', count: 6, interval: 3.2, mix: ['slime'], label: '🧪 Đợt 1: Chuẩn bị 🌸 Anh Đào + 🍃/🔥 phá 🛡 Giáp!' },
      { enemy: 'tanuki', count: 3, interval: 4.1, mix: ['ghost'], label: 'Đợt 2: 🛡 Tanuki Trống Taiko siêu giáp!' },
      { enemy: 'tanuki', count: 5, interval: 3.4, mix: ['beetle', 'kitsune'], label: 'Đợt 3: 🌸 BÃO PHẤN HOA & 🌺 HỎA HOA phá giáp hàng loạt!' },
      { enemy: 'ghost', count: 8, interval: 2.7, mix: ['tanuki', 'kitsune'], label: 'Đợt 4: Không kích bóng ma & Hồ Ly!' },
      { enemy: 'tanuki', count: 6, interval: 3.0, mix: ['beetle', 'kappa'], label: 'Đợt 5: Đội trống trận hạng nặng!' },
      { enemy: 'tanuki', count: 7, interval: 2.7, mix: ['ghost', 'kitsune'], label: 'Đợt 6: Phòng tuyến căng như dây đàn!' },
      { enemy: 'tanuki', count: 9, interval: 2.4, mix: ['ghost', 'kappa'], label: 'Đợt cuối: Trống trận vang rền!' },
    ],
  },
  {
    id: 7,
    stage: 'winter',
    title: 'Vòng 7: Đại Thử Thách',
    shortTitle: 'V7🧪',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili', 'mortar', 'lotus'],
    featuredEnemy: 'tanuki',
    unlockReward: 'wasabi',
    startingSun: 200,
    elementalTrial: true,
    wardChance: 0.82,
    elementalHint: 'Đa số Yokai có 🛡 Giáp Kháng Thường! Phối đa nguyên tố ❄️/🔥/🌸/🎋 để tiêu diệt nhanh!',
    waves: [
      { enemy: 'kappa', count: 6, interval: 3.1, mix: ['slime'], label: '🧪 Đợt 1: Xây đội hình đa nguyên tố phá 🛡 Giáp!' },
      { enemy: 'ghost', count: 6, interval: 3.0, mix: ['beetle', 'kitsune'], label: 'Đợt 2: 🛡 Bão Giáp kéo tới — Phối combo phá giáp!' },
      { enemy: 'tanuki', count: 5, interval: 3.3, mix: ['ghost'], label: 'Đợt 3: Binh đoàn mùa đông siêu giáp!' },
      { enemy: 'beetle', count: 8, interval: 2.7, mix: ['kitsune', 'ghost'], label: 'Đợt 4: Thiết giáp hành quân trong tuyết!' },
      { enemy: 'tanuki', count: 6, interval: 2.9, mix: ['beetle', 'kappa'], label: 'Đợt 5: Đợt công thành dữ dội!' },
      { enemy: 'ghost', count: 9, interval: 2.4, mix: ['tanuki', 'kitsune'], label: 'Đợt 6: Bão Ma Lồng Đèn & Hồ Ly!' },
      { enemy: 'tanuki', count: 8, interval: 2.5, mix: ['ghost', 'beetle'], label: 'Đợt 7: Thử thách cuối trước khi mở ⚡ Lôi Quất!' },
      { enemy: 'tanuki', count: 10, interval: 2.2, mix: ['ghost', 'kitsune', 'beetle'], label: 'Đợt cuối: Đại quân tuyết trắng!' },
    ],
  },
  {
    id: 8,
    stage: 'winter',
    title: 'Vòng 8: Lôi Hỏa Boss',
    shortTitle: 'V8🧪',
    availablePlants: ['sun', 'pea', 'wall', 'ice', 'bamboo', 'chili', 'mortar', 'lotus', 'wasabi'],
    featuredEnemy: 'boss',
    startingSun: 200,
    elementalTrial: true,
    wardChance: 0.88,
    elementalHint: '⚡ Lôi Quất ↔ ❄️ Băng (Siêu Dẫn) / 🔥 Lửa (Quá Tải) phá 🛡 Giáp Boss cực gắt!',
    waves: [
      { enemy: 'kappa', count: 7, interval: 2.9, mix: ['slime'], label: '🧪 Đợt 1: Chuẩn bị ⚡ Lôi + ❄️/🔥 kích Siêu Dẫn & Quá Tải!' },
      { enemy: 'beetle', count: 6, interval: 3.0, mix: ['ghost', 'kitsune'], label: 'Đợt 2: 🛡 Tinh Linh Lôi Quất khai hỏa phá Giáp!' },
      { enemy: 'tanuki', count: 5, interval: 3.2, mix: ['kitsune', 'ghost'], label: 'Đợt 3: Binh đoàn Yokai tinh nhuệ!' },
      { enemy: 'ghost', count: 9, interval: 2.4, mix: ['beetle', 'tanuki'], label: 'Đợt 4: Phá vòng vây bóng đêm!' },
      { enemy: 'boss', count: 1, interval: 6.5, mix: ['beetle', 'kitsune'], label: 'Đợt 5: 👹 Boss Bí Ngô Oni mang 🛡 Giáp Nguyên Tố!' },
      { enemy: 'tanuki', count: 8, interval: 2.6, mix: ['ghost', 'kitsune'], label: 'Đợt 6: Đội hộ vệ hạng nặng!' },
      { enemy: 'boss', count: 1, interval: 6.0, mix: ['tanuki', 'ghost'], label: 'Đợt 7: 👹 Boss Tái Xuất — Dùng phản ứng phá giáp!' },
      { enemy: 'boss', count: 2, interval: 7.5, mix: ['tanuki', 'kitsune', 'beetle'], label: 'Đợt cuối: 👹 ĐẠI CHIẾN SONG BOSS TỐI THƯỢNG!' },
    ],
  },
];
