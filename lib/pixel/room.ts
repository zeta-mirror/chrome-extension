// My House 픽셀 그림: 테마별 방 배경과 가구. 모두 코드로 직접 그린 원본 픽셀 아트다 (타일 1칸 = 16px).
import { ROOM, type RoomTheme } from '@/lib/contract/model';
import { FURNITURE_BY_ID } from '@/lib/house/catalog';
import { createGrid, ellipse, gridSvg, hash, outline, px, rect, svgDataUrl, type Grid } from './grid';

const T = 16;
const LINE = '#2e1f1a';
const W = '#b07040';
const WD = '#7d4a2a';
const WL = '#d0915a';
const WDD = '#5a3420';

// ── 방 배경 ────────────────────────────────────────────────

interface ThemeLook {
  wall: string; wallAlt: string; pattern: 'stripe' | 'flower' | 'diamond' | 'brick' | 'sky';
  trim: string; trimLight: string; panel: string; panelLine: string;
  floor: [string, string]; seam: string; floorKind: 'planks' | 'checker' | 'carpet' | 'tile' | 'grass';
  stage: [string, string];
}

export const THEME_LOOKS: Record<RoomTheme, ThemeLook> = {
  bar: { wall: '#4a2b3a', wallAlt: '#553245', pattern: 'diamond', trim: '#2a1720', trimLight: '#7a4a2a', panel: '#5a3420', panelLine: '#3f2414', floor: ['#6b4128', '#62391f'], seam: '#43271a', floorKind: 'planks', stage: ['#1b1026', '#2d1838'] },
  cafe: { wall: '#f3e3c8', wallAlt: '#ead5b2', pattern: 'stripe', trim: '#8a5a3b', trimLight: '#c98b52', panel: '#7aa37a', panelLine: '#5e8a5e', floor: ['#efe6da', '#a5826b'], seam: '#cfc2b0', floorKind: 'checker', stage: ['#f6d8b8', '#e9b98f'] },
  library: { wall: '#2f5a46', wallAlt: '#356550', pattern: 'stripe', trim: '#3a2418', trimLight: '#9a6a43', panel: '#7a4a2a', panelLine: '#5a3420', floor: ['#9a6a43', '#8d5f3a'], seam: '#6b4128', floorKind: 'planks', stage: ['#1d2b24', '#2c3f35'] },
  bedroom: { wall: '#f6c9d8', wallAlt: '#fbe0e9', pattern: 'flower', trim: '#b07a8a', trimLight: '#ffffff', panel: '#f4f0ea', panelLine: '#e0d6cc', floor: ['#c79a6e', '#bb8f63'], seam: '#9e7350', floorKind: 'planks', stage: ['#f9dce6', '#e8b8cb'] },
  studio: { wall: '#e9e6df', wallAlt: '#dcd7cd', pattern: 'brick', trim: '#6b7280', trimLight: '#d1d5db', panel: '#9ca3af', panelLine: '#7b8290', floor: ['#a3a7ad', '#989ca3'], seam: '#868a91', floorKind: 'tile', stage: ['#dfe5ec', '#c3ccd8'] },
  garden: { wall: '#9fdcf7', wallAlt: '#ffffff', pattern: 'sky', trim: '#4f9a45', trimLight: '#7cc26b', panel: '#5fae4e', panelLine: '#4a8f3c', floor: ['#7cc26b', '#72b862'], seam: '#5fa452', floorKind: 'grass', stage: ['#c9ecfb', '#9ed7a1'] },
};

export function roomSvg(theme: RoomTheme): string {
  const l = THEME_LOOKS[theme];
  const width = ROOM.width * T;
  const wallH = ROOM.wallRows * T;
  const g = createGrid(width, ROOM.height * T);

  // 벽지
  for (let y = 0; y < wallH; y += 1)
    for (let x = 0; x < width; x += 1) {
      let c = l.wall;
      if (l.pattern === 'stripe' && x % 12 < 5) c = l.wallAlt;
      if (l.pattern === 'diamond' && (Math.abs((x % 12) - 6) + Math.abs((y % 12) - 6)) === 4) c = l.wallAlt;
      if (l.pattern === 'brick' && (y % 6 === 5 || (x + (Math.floor(y / 6) % 2) * 6) % 12 === 0)) c = l.wallAlt;
      if (l.pattern === 'sky' && y > 18) c = '#b9e6fa';
      g[y]![x] = c;
    }
  if (l.pattern === 'flower')
    for (let y = 6; y < wallH - 8; y += 10)
      for (let x = (y / 10) % 2 === 0 ? 4 : 9; x < width; x += 10) {
        px(g, x, y - 1, '#ffffff'); px(g, x - 1, y, '#ffffff'); px(g, x + 1, y, '#ffffff'); px(g, x, y + 1, '#ffffff'); px(g, x, y, '#f59eb5');
      }
  if (l.pattern === 'sky')
    for (const [cx, cy] of [[18, 7], [70, 4], [108, 10]] as const) {
      rect(g, cx, cy, 14, 4, '#ffffff'); rect(g, cx + 3, cy - 2, 7, 2, '#ffffff'); rect(g, cx - 2, cy + 2, 18, 2, '#ffffff');
    }

  // 몰딩, 징두리 판벽, 걸레받이 (정원은 덤불)
  if (theme === 'garden') {
    for (let x = 0; x < width; x += 1) {
      const top = 22 - Math.round(2 * Math.abs(Math.sin(x / 5)));
      for (let y = top; y < wallH; y += 1) g[y]![x] = (x + y) % 7 === 0 ? l.panelLine : l.panel;
    }
  } else {
    rect(g, 0, 0, width, 2, l.trim); rect(g, 0, 2, width, 1, l.trimLight);
    rect(g, 0, 21, width, 1, l.trimLight); rect(g, 0, 22, width, 8, l.panel);
    for (let x = 0; x < width; x += 16) { rect(g, x, 22, 1, 8, l.panelLine); rect(g, x + 3, 24, 10, 1, l.panelLine); rect(g, x + 3, 27, 10, 1, l.panelLine); }
    rect(g, 0, 30, width, 2, l.trim);
  }

  // 바닥
  for (let y = wallH; y < g.length; y += 1)
    for (let x = 0; x < width; x += 1) {
      const fy = y - wallH;
      let c = l.floor[0];
      if (l.floorKind === 'planks') {
        const row = Math.floor(fy / 5);
        c = row % 2 === 0 ? l.floor[0] : l.floor[1];
        if (fy % 5 === 4 || (x + row * 11) % 32 === 0) c = l.seam;
      } else if (l.floorKind === 'checker') {
        c = (Math.floor(x / 8) + Math.floor(fy / 8)) % 2 === 0 ? l.floor[0] : l.floor[1];
      } else if (l.floorKind === 'tile') {
        c = x % 16 === 0 || fy % 16 === 0 ? l.seam : (hash(`${Math.floor(x / 16)},${Math.floor(fy / 16)}`) % 2 ? l.floor[0] : l.floor[1]);
      } else if (l.floorKind === 'grass') {
        const n = hash(`${x},${y}`) % 23;
        c = n === 0 ? '#9fd88a' : n === 1 ? l.seam : l.floor[0];
        if ((x > 52 && x < 76) && fy > 40) c = (x + fy) % 5 === 0 ? '#c9a473' : '#d8b98a'; // 흙길
      }
      g[y]![x] = c;
    }
  // 벽 아래 그림자
  if (theme !== 'garden') for (let x = 0; x < width; x += 1) { g[wallH]![x] = l.seam; if (x % 2 === 0) g[wallH + 1]![x] = l.seam; }
  return gridSvg(g);
}

// ── 가구 ───────────────────────────────────────────────────

const LETTERS: Record<string, string[]> = {
  B: ['110', '101', '110', '101', '110'],
  A: ['010', '101', '111', '101', '101'],
  R: ['110', '101', '110', '101', '101'],
};

type Draw = (g: Grid) => void;
const SPRITES: Record<string, { draw: Draw; flat?: boolean }> = {
  window: { draw: (g) => {
    rect(g, 3, 1, 26, 13, WL); rect(g, 5, 3, 10, 9, '#8fd3f4'); rect(g, 17, 3, 10, 9, '#8fd3f4');
    rect(g, 5, 3, 10, 3, '#b8e6fb'); rect(g, 17, 3, 10, 3, '#b8e6fb'); px(g, 6, 7, '#e8f7ff'); px(g, 18, 7, '#e8f7ff');
    rect(g, 0, 0, 32, 1, WDD); rect(g, 0, 1, 4, 14, '#c0504d'); rect(g, 28, 1, 4, 14, '#c0504d'); rect(g, 1, 1, 1, 14, '#d8706a'); rect(g, 29, 1, 1, 14, '#d8706a');
    rect(g, 2, 13, 28, 2, W);
  } },
  frame: { draw: (g) => {
    rect(g, 2, 2, 12, 11, WL); rect(g, 4, 4, 8, 7, '#9fd8f0'); rect(g, 4, 8, 8, 3, '#5fb34f'); rect(g, 6, 7, 4, 1, '#5fb34f'); rect(g, 9, 5, 2, 2, '#fbbf24');
  } },
  clock: { draw: (g) => {
    rect(g, 4, 1, 8, 14, WL); rect(g, 3, 3, 10, 10, WL); rect(g, 5, 3, 6, 10, '#fdf6e3'); rect(g, 4, 4, 8, 8, '#fdf6e3');
    rect(g, 8, 5, 1, 3, '#333'); rect(g, 8, 8, 3, 1, '#333'); px(g, 8, 4, '#b83b3b');
  } },
  neon: { draw: (g) => {
    rect(g, 1, 2, 30, 12, '#1b1530');
    const pink = '#ff5fa2';
    rect(g, 4, 4, 8, 1, pink); rect(g, 5, 5, 6, 1, pink); rect(g, 6, 6, 4, 1, pink); rect(g, 7, 7, 2, 3, pink); rect(g, 5, 10, 6, 1, pink); px(g, 9, 5, '#a3e635');
    ['B', 'A', 'R'].forEach((ch, i) => LETTERS[ch]!.forEach((row, ry) => [...row].forEach((bit, rx) => bit === '1' && px(g, 16 + i * 4 + rx, 5 + ry, '#5ef2ff'))));
  } },
  bottle_shelf: { draw: (g) => {
    const colors = ['#2f9e5b', '#d98a1f', '#b83b3b', '#7c4dbd', '#3b82c4', '#2f9e5b', '#d98a1f'];
    colors.forEach((c, i) => { const x = 2 + i * 4; rect(g, x, 2, 3, 4, c); rect(g, x + 1, 0, 1, 2, c); px(g, x, 3, '#ffffff66'); });
    for (let i = 0; i < 6; i += 1) rect(g, 3 + i * 5, 11, 2, 3, '#cfeaf5');
    rect(g, 0, 6, 32, 2, W); rect(g, 0, 14, 32, 2, W);
  } },
  wall_shelf: { draw: (g) => {
    ([[3, 7, '#c0504d'], [5, 8, '#3b82c4'], [7, 6, '#e0b040'], [9, 8, '#2f9e5b'], [11, 7, '#7c4dbd'], [13, 5, '#d98a1f']] as const).forEach(([x, h, c]) => rect(g, x, 11 - h, 2, h, c));
    rect(g, 21, 8, 5, 3, '#c2410c'); rect(g, 22, 5, 3, 3, '#3fa34d'); px(g, 21, 6, '#3fa34d'); px(g, 25, 6, '#3fa34d');
    rect(g, 1, 11, 30, 2, W); rect(g, 4, 13, 2, 2, WD); rect(g, 26, 13, 2, 2, WD);
  } },
  fence: { draw: (g) => {
    const c = '#f5f0e6';
    rect(g, 0, 7, 32, 2, c); rect(g, 0, 12, 32, 2, c);
    for (const x of [2, 14, 26]) { rect(g, x, 4, 4, 12, c); px(g, x + 1, 3, c); px(g, x + 2, 3, c); }
  } },
  bar_counter: { draw: (g) => {
    rect(g, 0, 3, 48, 3, WL); rect(g, 0, 6, 48, 10, W); rect(g, 0, 6, 48, 1, WDD);
    for (const x of [3, 18, 33]) rect(g, x, 8, 12, 6, WD);
    rect(g, 6, 0, 2, 3, '#cfeaf5'); rect(g, 22, 0, 2, 3, '#2f9e5b'); rect(g, 38, 1, 3, 2, '#f5f0e6');
  } },
  stool: { draw: (g) => {
    rect(g, 3, 5, 10, 3, '#b83b3b'); rect(g, 4, 4, 8, 1, '#d65a5a'); rect(g, 7, 8, 2, 6, '#6b6b6b'); rect(g, 5, 11, 6, 1, '#6b6b6b'); rect(g, 5, 14, 6, 1, '#4a4a4a');
  } },
  round_table: { draw: (g) => {
    rect(g, 1, 5, 14, 3, WL); rect(g, 2, 8, 12, 1, WD); rect(g, 7, 9, 2, 5, WD); rect(g, 4, 14, 8, 1, WD);
    rect(g, 7, 2, 2, 3, '#f5f0e6'); px(g, 7, 1, '#fbbf24'); px(g, 8, 0, '#fde68a');
  } },
  chair: { draw: (g) => {
    rect(g, 4, 1, 8, 7, W); rect(g, 6, 3, 1, 4, WD); rect(g, 9, 3, 1, 4, WD); rect(g, 3, 8, 10, 3, WL); rect(g, 3, 11, 2, 4, WD); rect(g, 11, 11, 2, 4, WD);
  } },
  armchair: { draw: (g) => {
    rect(g, 2, 2, 12, 7, '#9b4d6b'); rect(g, 1, 6, 3, 8, '#7d3a55'); rect(g, 12, 6, 3, 8, '#7d3a55'); rect(g, 4, 9, 8, 4, '#b8678a'); rect(g, 2, 14, 2, 1, WD); rect(g, 12, 14, 2, 1, WD);
  } },
  sofa: { draw: (g) => {
    rect(g, 1, 2, 30, 7, '#5b6fd6'); rect(g, 16, 3, 1, 6, '#4a5cc0'); rect(g, 2, 9, 28, 4, '#7286e6'); rect(g, 0, 5, 4, 9, '#4a5cc0'); rect(g, 28, 5, 4, 9, '#4a5cc0');
    rect(g, 2, 14, 2, 2, WD); rect(g, 28, 14, 2, 2, WD); rect(g, 6, 5, 6, 4, '#f0c05a');
  } },
  bed: { draw: (g) => {
    rect(g, 1, 0, 30, 7, W); rect(g, 3, 2, 26, 3, WL); rect(g, 1, 7, 30, 23, W); rect(g, 3, 7, 26, 22, '#f7f3ea');
    rect(g, 5, 8, 10, 5, '#ffffff'); rect(g, 17, 8, 10, 5, '#ffffff'); rect(g, 3, 15, 26, 14, '#e07a9b'); rect(g, 3, 15, 26, 2, '#f4a7bd');
    for (let y = 19; y < 29; y += 4) for (let x = 6; x < 28; x += 6) px(g, x + (y % 8 === 3 ? 3 : 0), y, '#f4a7bd');
    rect(g, 1, 29, 30, 3, WD);
  } },
  desk: { draw: (g) => {
    rect(g, 0, 4, 32, 3, WL); rect(g, 1, 7, 30, 8, W); rect(g, 19, 8, 10, 6, WD); px(g, 24, 10, '#f0c05a'); rect(g, 1, 7, 3, 9, WD);
    rect(g, 4, 0, 9, 4, '#374151'); rect(g, 5, 1, 7, 2, '#93c5fd'); rect(g, 23, 2, 3, 2, '#e05a5a');
  } },
  bookshelf: { draw: (g) => {
    rect(g, 0, 0, 16, 32, W); rect(g, 2, 2, 12, 28, WDD); rect(g, 2, 10, 12, 2, W); rect(g, 2, 20, 12, 2, W);
    const cs = ['#c0504d', '#3b82c4', '#e0b040', '#2f9e5b', '#7c4dbd', '#d98a1f'];
    for (const [top, bottom] of [[2, 10], [12, 20], [22, 30]] as const)
      for (let i = 0; i < 5; i += 1) { const h = 5 + ((top + i * 3) % 3); rect(g, 3 + i * 2, bottom - h, 2, h, cs[(top + i) % cs.length]!); }
  } },
  jukebox: { draw: (g) => {
    rect(g, 3, 2, 10, 4, '#c2334d'); rect(g, 2, 4, 12, 2, '#c2334d'); rect(g, 1, 6, 14, 26, '#c2334d');
    rect(g, 3, 7, 10, 9, '#fbd96a'); for (const y of [9, 12]) rect(g, 4, y, 8, 1, '#d99a2b');
    rect(g, 3, 19, 10, 9, '#7a1d2e'); for (const y of [21, 24]) rect(g, 3, y, 10, 1, '#c2334d');
    rect(g, 1, 6, 1, 26, '#ffd84d'); rect(g, 14, 6, 1, 26, '#ffd84d'); rect(g, 1, 30, 14, 2, '#5a1220');
  } },
  easel: { draw: (g) => {
    rect(g, 3, 6, 2, 26, W); rect(g, 11, 6, 2, 26, W); rect(g, 7, 2, 2, 30, WD);
    rect(g, 1, 3, 14, 13, '#fffdf5'); rect(g, 3, 6, 5, 4, '#60a5fa'); rect(g, 8, 9, 4, 4, '#f472b6'); rect(g, 4, 11, 3, 2, '#facc15'); rect(g, 1, 16, 14, 2, WD);
  } },
  plant: { draw: (g) => {
    rect(g, 7, 1, 2, 8, '#2f8f46'); rect(g, 3, 3, 4, 3, '#46b05c'); rect(g, 9, 2, 4, 3, '#46b05c'); rect(g, 2, 6, 4, 3, '#2f8f46'); rect(g, 10, 6, 4, 3, '#2f8f46');
    rect(g, 3, 9, 10, 2, '#e2622a'); rect(g, 4, 11, 8, 5, '#c2410c');
  } },
  lamp: { draw: (g) => {
    rect(g, 5, 0, 6, 1, '#f5d76e'); rect(g, 4, 1, 8, 4, '#f5d76e'); rect(g, 4, 5, 8, 1, '#d9b440'); rect(g, 7, 6, 2, 8, '#555555'); rect(g, 4, 14, 8, 2, '#444444');
  } },
  tree: { draw: (g) => {
    rect(g, 13, 18, 6, 14, WD); rect(g, 15, 20, 1, 10, W);
    ellipse(g, 16, 11, 14, 10.5, '#3f9a4b'); ellipse(g, 13, 8, 7, 4.5, '#5cb85f');
    for (const [x, y] of [[8, 12], [21, 9], [17, 15], [24, 14]] as const) px(g, x, y, '#e0483e');
  } },
  flower_bed: { draw: (g) => {
    rect(g, 0, 8, 32, 8, '#7a4a2d'); rect(g, 0, 8, 32, 1, '#5a3420');
    ['#f472b6', '#facc15', '#ffffff', '#a78bfa', '#ef4444', '#fb923c'].forEach((c, i) => {
      const x = 3 + i * 5; rect(g, x, 4, 1, 5, '#3f9a4b'); px(g, x + 1, 6, '#3f9a4b'); rect(g, x - 1, 2, 3, 3, c); px(g, x, 3, '#fbbf24');
    });
  } },
  rug: { flat: true, draw: (g) => {
    rect(g, 2, 3, 44, 26, '#8e3434'); rect(g, 4, 5, 40, 22, '#b84646'); rect(g, 8, 9, 32, 14, '#8e3434'); rect(g, 10, 11, 28, 10, '#c95a4a');
    for (let i = 0; i < 6; i += 1) { const cx = 24, cy = 16; rect(g, cx - 6 + i, cy - i + 2, 12 - i * 2, 1, '#e8b24a'); rect(g, cx - 6 + i, cy + i - 3, 12 - i * 2, 1, '#e8b24a'); }
    for (let x = 4; x < 46; x += 3) { px(g, x, 2, '#f5e6c8'); px(g, x, 29, '#f5e6c8'); }
  } },
};

/** 추억 아이템 받침: 벽에서는 액자, 바닥에서는 받침대 (이모지는 화면에서 위에 얹는다) */
const MEMORY_SPRITES: Record<'wall' | 'floor', Draw> = {
  wall: (g) => { rect(g, 1, 1, 14, 13, '#c98b52'); rect(g, 2, 2, 12, 11, '#e0a868'); rect(g, 3, 3, 10, 9, '#fdf6e3'); },
  floor: (g) => { rect(g, 2, 9, 12, 2, '#efe9df'); rect(g, 3, 11, 10, 4, '#d4cdbf'); rect(g, 2, 15, 12, 1, '#b9b0a0'); },
};

function draw(w: number, h: number, fn: Draw, flat = false): string {
  const g = createGrid(w * T, h * T);
  fn(g);
  if (!flat) outline(g, LINE);
  return gridSvg(g);
}

const cache = new Map<string, string>();
export function furnitureDataUrl(id: string): string {
  const key = `f:${id}`;
  if (!cache.has(key)) {
    const def = FURNITURE_BY_ID.get(id);
    const sprite = SPRITES[id];
    cache.set(key, def && sprite ? svgDataUrl(draw(def.w, def.h, sprite.draw, sprite.flat)) : '');
  }
  return cache.get(key)!;
}

export function memoryBaseDataUrl(layer: 'wall' | 'floor'): string {
  const key = `m:${layer}`;
  if (!cache.has(key)) cache.set(key, svgDataUrl(draw(1, 1, MEMORY_SPRITES[layer])));
  return cache.get(key)!;
}

export function roomDataUrl(theme: RoomTheme): string {
  const key = `r:${theme}`;
  if (!cache.has(key)) cache.set(key, svgDataUrl(roomSvg(theme)));
  return cache.get(key)!;
}

export const hasSprite = (id: string) => id in SPRITES;
