import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { ROOM_THEMES, type CollectedChat, type PlacedObject } from '@/lib/contract/model';
import { buildAnalysisInput } from '@/lib/core/analysis';
import { setProviderFactory } from '@/lib/core/gateway';
import type { HandlerDeps } from '@/lib/core/handlers';
import { handleRequest } from '@/lib/core/router';
import { read, write } from '@/lib/core/store';
import { FURNITURE, buildHouse, layoutError, objectAt } from '@/lib/house/catalog';
import { MockProvider } from '@/lib/llm/mock';
import { normalizeAnalysis } from '@/lib/llm/schemas';
import { furnitureDataUrl, roomSvg } from '@/lib/pixel/room';

const chat: CollectedChat = {
  id: 'c1', mode: 'chat', roomId: 'r', title: 't', status: 'stopped', charCount: 0, createdAt: '', updatedAt: '',
  messages: [
    { key: 'm1', speaker: 'character', name: '점원', text: '찾으시는 책이 있나요?' },
    { key: 'm2', speaker: 'user', text: '비밀 서가를 찾고 있어' },
    { key: 'm3', speaker: 'user', text: '자정에 다시 올게' },
  ],
};
let n = 0;
const deps: HandlerDeps = { getTabInfo: async () => ({}), sendToTab: async () => undefined, now: () => 't', newId: () => `id${++n}` };
const items = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: `i${i}`, emoji: '✨', name: `n${i}`, description: '', chatId: 'c1', messageKey: 'm2', quote: 'q' }));

beforeEach(() => {
  fakeBrowser.reset();
  setProviderFactory(() => new MockProvider(0));
});

describe('추억 아이템과 방 테마 검사', () => {
  const input = buildAnalysisInput([chat]);
  const base = {
    zbti: { title: 't', summary: 's', axes: [
      { axis: 'drive', pole: 'L', score: 60, reason: 'r' }, { axis: 'focus', pole: 'E', score: 60, reason: 'r' },
      { axis: 'expression', pole: 'T', score: 60, reason: 'r' }, { axis: 'attitude', pole: 'S', score: 60, reason: 'r' }] },
    evidence: [],
    avatar: { name: 'a', personality: ['b'], tone: 'c' },
  };

  it('맥락 줄 인용도 허용하고, 입력에 없는 인용은 버린다', () => {
    const out = normalizeAnalysis({ ...base, memories: [
      { emoji: '📚', name: '첫 질문', description: 'd', chatId: 'c1', messageKey: 'm1', quote: '찾으시는 책이 있나요?' },
      { emoji: '👻', name: '지어낸 장면', description: 'd', chatId: 'c1', messageKey: 'm3', quote: '없는 문장' },
    ] }, input);
    expect(out.memories.map((m) => m.name)).toEqual(['첫 질문']);
  });

  it('추천 테마를 받고, 없거나 모르는 테마면 서재로 한다', () => {
    expect(normalizeAnalysis({ ...base, room: { theme: 'bar', reason: '바에서 만남' } }, input).room).toEqual({ theme: 'bar', reason: '바에서 만남' });
    expect(normalizeAnalysis({ ...base, room: { theme: 'castle', reason: '' } }, input).room.theme).toBe('library');
    expect(normalizeAnalysis(base, input).room.theme).toBe('library');
  });
});

describe('방 배치 규칙', () => {
  it.each(ROOM_THEMES)('%s 기본 배치는 규칙에 맞고 추억 소품을 놓는다', (theme) => {
    const house = buildHouse(items, theme, 'r', 't');
    expect(layoutError(house.objects, house.avatar, items)).toBeNull();
    expect(house.objects.filter((o) => o.kind === 'memory')).toHaveLength(6);
  });

  it('겹침, 층, 범위, 중복을 막는다', () => {
    const house = buildHouse(items.slice(0, 1), 'bar', '', 't');
    const with_ = (o: PlacedObject) => layoutError([...house.objects, o], house.avatar, items);
    expect(with_({ id: 'x', kind: 'furniture', ref: 'plant', x: 1, y: 2 })).toBe('다른 것과 겹쳐요.');
    expect(with_({ id: 'x', kind: 'furniture', ref: 'neon', x: 0, y: 3 })).toBe('벽 장식은 벽에만 걸 수 있어요.');
    expect(with_({ id: 'x', kind: 'furniture', ref: 'plant', x: 5, y: 0 })).toBe('가구는 바닥에만 놓을 수 있어요.');
    expect(with_({ id: 'x', kind: 'furniture', ref: 'bed', x: 7, y: 5 })).toBe('방 밖으로 나가요.');
    expect(with_({ id: 'x', kind: 'furniture', ref: 'nope', x: 5, y: 5 })).toBe('없는 가구예요.');
    expect(with_({ id: 'x', kind: 'memory', ref: 'i1', x: 5, y: 5 })).toBe('추억 아이템을 찾을 수 없어요.');
    expect(with_({ id: 'x', kind: 'furniture', ref: 'rug', x: 0, y: 2 })).toBeNull(); // 러그는 가구 아래에 깔 수 있다
    expect(layoutError(house.objects, { x: 1, y: 2 }, items)).toBe('캐릭터 자리에 다른 것이 있어요.');
    expect(layoutError(house.objects, { x: 3, y: 0 }, items)).toBe('캐릭터는 바닥에 서 있어야 해요.');
  });

  it('클릭한 타일에서 러그보다 위에 있는 것을 고른다', () => {
    const house = buildHouse([], 'bar', '', 't');
    expect(objectAt(house, 4, 4)).toBe('avatar');
    expect(objectAt(house, 2, 2)).toMatchObject({ ref: 'bar_counter' });
    expect(objectAt(house, 5, 5)).toMatchObject({ ref: 'rug' });
    expect(objectAt(house, 5, 1)).toBeNull();
  });

  it('모든 가구와 테마 배경을 그릴 수 있다', () => {
    for (const f of FURNITURE) expect(decodeURIComponent(furnitureDataUrl(f.id))).toContain(`viewBox="0 0 ${f.w * 16} ${f.h * 16}"`);
    for (const t of ROOM_THEMES) expect(roomSvg(t)).toContain('viewBox="0 0 128 96"');
  });
});

describe('house 요청', () => {
  it('분석하면 추천 테마로 방을 꾸민다', async () => {
    await write('chats', [chat]);
    await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    const house = (await read('house'))!;
    expect(house.theme).toBe('library');
    expect(house.recommended).toBe('library');
    expect(house.objects.some((o) => o.kind === 'memory')).toBe(true);
  });

  it('옮긴 배치를 저장하고, 규칙에 어긋나면 거부한다', async () => {
    await write('chats', [chat]);
    await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    const house = (await read('house'))!;
    const moved = house.objects.map((o) => (o.ref === 'plant' ? { ...o, x: 6, y: 3 } : o));
    const ok = await handleRequest({ type: 'house/save', payload: { objects: moved, avatar: { x: 2, y: 3 } } }, deps);
    expect(ok.ok && ok.data.avatar).toEqual({ x: 2, y: 3 });
    const bad = await handleRequest({ type: 'house/save', payload: { objects: moved, avatar: { x: 0, y: 2 } } }, deps);
    expect(bad.ok ? null : bad.error.message).toBe('캐릭터 자리에 다른 것이 있어요.');
  });

  it('다른 테마로 다시 꾸며도 AI 추천과 추억 소품은 남는다', async () => {
    await write('chats', [chat]);
    await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    const res = await handleRequest({ type: 'house/reset', payload: { theme: 'bar' } }, deps);
    expect(res.ok && [res.data.theme, res.data.recommended]).toEqual(['bar', 'library']);
    expect(res.ok && res.data.objects.some((o) => o.ref === 'neon')).toBe(true);
    const unknown = await handleRequest({ type: 'house/reset', payload: { theme: 'castle' as never } }, deps);
    expect(unknown.ok).toBe(false);
  });

  it('예전 3×3 방이 저장돼 있으면 추억 소품을 살려 서재로 바꾼다', async () => {
    await write('house', { items: items.slice(0, 2), slots: ['i1', null, null, null, null, null, null, null, 'i2'], updatedAt: 'old' } as never);
    const res = await handleRequest({ type: 'house/get', payload: undefined }, deps);
    expect(res.ok && res.data?.theme).toBe('library');
    expect(res.ok && res.data?.objects.filter((o) => o.kind === 'memory').map((o) => o.ref)).toEqual(['i1', 'i2']);
  });

  it('분석 전에는 저장할 수 없다', async () => {
    const res = await handleRequest({ type: 'house/save', payload: { objects: [], avatar: { x: 3, y: 3 } } }, deps);
    expect(res.ok).toBe(false);
  });
});
