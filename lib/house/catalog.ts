// My House 가구 목록, 테마별 기본 배치, 배치 검사. core와 UI가 함께 쓰는 순수 함수만 둔다.
import { ROOM, ROOM_THEMES, type HouseState, type MemoryItem, type PlacedObject, type RoomTheme } from '@/lib/contract/model';

export type Layer = 'wall' | 'floor' | 'rug';
export interface FurnitureDef { id: string; name: string; w: number; h: number; layer: Layer; themes: readonly RoomTheme[] }

const ALL = ROOM_THEMES;
export const FURNITURE: readonly FurnitureDef[] = [
  { id: 'window', name: '창문', w: 2, h: 1, layer: 'wall', themes: ['cafe', 'library', 'bedroom', 'studio'] },
  { id: 'frame', name: '풍경 액자', w: 1, h: 1, layer: 'wall', themes: ['bedroom', 'cafe', 'studio'] },
  { id: 'clock', name: '벽시계', w: 1, h: 1, layer: 'wall', themes: ['library', 'cafe', 'bedroom'] },
  { id: 'neon', name: '네온사인', w: 2, h: 1, layer: 'wall', themes: ['bar'] },
  { id: 'bottle_shelf', name: '술병 선반', w: 2, h: 1, layer: 'wall', themes: ['bar'] },
  { id: 'wall_shelf', name: '벽 선반', w: 2, h: 1, layer: 'wall', themes: ['library', 'studio', 'cafe'] },
  { id: 'fence', name: '울타리', w: 2, h: 1, layer: 'wall', themes: ['garden'] },
  { id: 'bar_counter', name: '카운터', w: 3, h: 1, layer: 'floor', themes: ['bar', 'cafe'] },
  { id: 'stool', name: '바 의자', w: 1, h: 1, layer: 'floor', themes: ['bar'] },
  { id: 'round_table', name: '원형 테이블', w: 1, h: 1, layer: 'floor', themes: ['bar', 'cafe', 'garden'] },
  { id: 'chair', name: '의자', w: 1, h: 1, layer: 'floor', themes: ['cafe', 'library', 'studio', 'garden', 'bedroom'] },
  { id: 'armchair', name: '안락의자', w: 1, h: 1, layer: 'floor', themes: ['library', 'bedroom'] },
  { id: 'sofa', name: '소파', w: 2, h: 1, layer: 'floor', themes: ['bedroom', 'studio'] },
  { id: 'bed', name: '침대', w: 2, h: 2, layer: 'floor', themes: ['bedroom'] },
  { id: 'desk', name: '책상', w: 2, h: 1, layer: 'floor', themes: ['library', 'studio', 'bedroom'] },
  { id: 'bookshelf', name: '책장', w: 1, h: 2, layer: 'floor', themes: ['library'] },
  { id: 'jukebox', name: '주크박스', w: 1, h: 2, layer: 'floor', themes: ['bar'] },
  { id: 'easel', name: '이젤', w: 1, h: 2, layer: 'floor', themes: ['studio'] },
  { id: 'plant', name: '화분', w: 1, h: 1, layer: 'floor', themes: ALL },
  { id: 'lamp', name: '스탠드', w: 1, h: 1, layer: 'floor', themes: ['library', 'bedroom', 'studio'] },
  { id: 'tree', name: '나무', w: 2, h: 2, layer: 'floor', themes: ['garden'] },
  { id: 'flower_bed', name: '꽃밭', w: 2, h: 1, layer: 'floor', themes: ['garden'] },
  { id: 'rug', name: '러그', w: 3, h: 2, layer: 'rug', themes: ['bar', 'library', 'bedroom', 'studio'] },
];
export const FURNITURE_BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));

export const THEME_NAMES: Record<RoomTheme, string> = {
  bar: '바', cafe: '카페', library: '서재', bedroom: '침실', studio: '작업실', garden: '정원',
};

type Spot = [string, number, number];
interface Preset { furniture: Spot[]; avatar: [number, number]; memorySpots: [number, number][] }

/** 테마별 기본 배치 (AI 추천 배치) */
export const PRESETS: Record<RoomTheme, Preset> = {
  bar: {
    furniture: [['bottle_shelf', 1, 1], ['neon', 4, 0], ['rug', 3, 4], ['plant', 0, 2], ['bar_counter', 1, 2], ['stool', 1, 3], ['stool', 2, 3], ['stool', 3, 3], ['jukebox', 7, 2], ['round_table', 6, 4], ['stool', 6, 5]],
    avatar: [4, 4], memorySpots: [[0, 0], [7, 0], [3, 1], [6, 1], [0, 5], [7, 5]],
  },
  cafe: {
    furniture: [['window', 1, 0], ['wall_shelf', 5, 1], ['clock', 7, 0], ['bar_counter', 0, 2], ['plant', 7, 2], ['round_table', 2, 4], ['chair', 1, 4], ['chair', 3, 4], ['round_table', 6, 4], ['chair', 5, 4]],
    avatar: [4, 3], memorySpots: [[4, 0], [0, 1], [3, 1], [7, 5], [0, 5], [5, 2]],
  },
  library: {
    furniture: [['window', 3, 0], ['clock', 6, 0], ['rug', 2, 4], ['bookshelf', 0, 2], ['bookshelf', 1, 2], ['desk', 5, 2], ['chair', 5, 3], ['lamp', 7, 2], ['armchair', 3, 4], ['plant', 7, 5]],
    avatar: [4, 4], memorySpots: [[0, 0], [1, 0], [7, 0], [2, 1], [0, 5], [6, 5]],
  },
  bedroom: {
    furniture: [['window', 2, 0], ['clock', 6, 0], ['rug', 2, 4], ['bed', 0, 2], ['lamp', 2, 2], ['desk', 5, 2], ['chair', 5, 3], ['plant', 7, 2]],
    avatar: [3, 4], memorySpots: [[4, 0], [5, 1], [0, 0], [7, 1], [7, 5], [6, 5]],
  },
  studio: {
    furniture: [['window', 0, 0], ['window', 5, 0], ['wall_shelf', 2, 1], ['rug', 2, 4], ['easel', 1, 2], ['desk', 5, 2], ['chair', 5, 3], ['plant', 7, 2], ['lamp', 0, 5], ['sofa', 5, 5]],
    avatar: [3, 4], memorySpots: [[3, 0], [7, 0], [7, 1], [1, 5], [7, 4], [0, 4]],
  },
  garden: {
    furniture: [['fence', 0, 1], ['fence', 2, 1], ['fence', 4, 1], ['fence', 6, 1], ['tree', 0, 2], ['flower_bed', 5, 2], ['plant', 3, 2], ['round_table', 4, 4], ['chair', 3, 4], ['chair', 5, 4], ['flower_bed', 0, 5]],
    avatar: [6, 4], memorySpots: [[2, 0], [5, 0], [7, 3], [7, 5], [3, 5], [1, 0]],
  },
};

/** 차지하는 크기와 층. 추억 아이템은 1칸이며, 벽에 걸면 액자, 바닥에 두면 받침대다 */
export function objectSize(o: Pick<PlacedObject, 'kind' | 'ref' | 'y'>): { w: number; h: number; layer: Layer } {
  if (o.kind === 'memory') return { w: 1, h: 1, layer: o.y < ROOM.wallRows ? 'wall' : 'floor' };
  const def = FURNITURE_BY_ID.get(o.ref);
  return def ? { w: def.w, h: def.h, layer: def.layer } : { w: 1, h: 1, layer: 'floor' };
}

/** theme: AI 추천 테마, current: 꾸밀 테마 (기본은 추천 테마) */
export function buildHouse(items: MemoryItem[], theme: RoomTheme, reason: string, now: string, current: RoomTheme = theme): HouseState {
  const preset = PRESETS[current];
  const objects: PlacedObject[] = preset.furniture.map(([ref, x, y], i) => ({ id: `f${i}`, kind: 'furniture', ref, x, y }));
  items.slice(0, preset.memorySpots.length).forEach((item, i) => {
    const [x, y] = preset.memorySpots[i]!;
    objects.push({ id: `m-${item.id}`, kind: 'memory', ref: item.id, x, y });
  });
  return { theme: current, recommended: theme, themeReason: reason, items, objects, avatar: { x: preset.avatar[0], y: preset.avatar[1] }, updatedAt: now };
}

/** 배치가 규칙에 맞으면 null, 아니면 사용자에게 보여줄 이유 */
export function layoutError(objects: PlacedObject[], avatar: { x: number; y: number }, items: MemoryItem[]): string | null {
  if (!Array.isArray(objects) || objects.length > ROOM.maxObjects) return `방에는 ${ROOM.maxObjects}개까지 놓을 수 있어요.`;
  const ids = new Set<string>();
  const memories = new Set<string>();
  const itemIds = new Set(items.map((i) => i.id));
  const taken = new Set<string>(); // 차지한 타일 "x,y" (러그 제외)
  const occupy = (x: number, y: number) => {
    const cell = `${x},${y}`;
    if (taken.has(cell)) return false;
    taken.add(cell);
    return true;
  };
  for (const o of objects) {
    if (typeof o?.id !== 'string' || !o.id || o.id.length > 40 || ids.has(o.id)) return '배치를 저장하지 못했어요.';
    ids.add(o.id);
    if (o.kind === 'memory') {
      if (!itemIds.has(o.ref) || memories.has(o.ref)) return '추억 아이템을 찾을 수 없어요.';
      memories.add(o.ref);
    } else if (o.kind !== 'furniture' || !FURNITURE_BY_ID.has(o.ref)) return '없는 가구예요.';
    if (!Number.isInteger(o.x) || !Number.isInteger(o.y)) return '배치를 저장하지 못했어요.';
    const { w, h, layer } = objectSize(o);
    if (o.x < 0 || o.y < 0 || o.x + w > ROOM.width || o.y + h > ROOM.height) return '방 밖으로 나가요.';
    if (layer === 'wall' && o.y + h > ROOM.wallRows) return '벽 장식은 벽에만 걸 수 있어요.';
    if (layer !== 'wall' && o.y < ROOM.wallRows) return '가구는 바닥에만 놓을 수 있어요.';
    if (layer === 'rug') continue;
    for (let y = o.y; y < o.y + h; y += 1) for (let x = o.x; x < o.x + w; x += 1) if (!occupy(x, y)) return '다른 것과 겹쳐요.';
  }
  const x = avatar?.x;
  const y = avatar?.y;
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= ROOM.width || y < ROOM.wallRows || y >= ROOM.height) return '캐릭터는 바닥에 서 있어야 해요.';
  if (!occupy(x, y)) return '캐릭터 자리에 다른 것이 있어요.';
  return null;
}

/** 클릭한 타일에 있는 것 (위에 그려진 것부터: 캐릭터 → 가구·장식 → 러그) */
export function objectAt(house: Pick<HouseState, 'objects' | 'avatar'>, x: number, y: number): 'avatar' | PlacedObject | null {
  if (house.avatar.x === x && house.avatar.y === y) return 'avatar';
  const hits = house.objects.filter((o) => {
    const s = objectSize(o);
    return x >= o.x && x < o.x + s.w && y >= o.y && y < o.y + s.h;
  });
  return hits.find((o) => objectSize(o).layer !== 'rug') ?? hits[0] ?? null;
}
