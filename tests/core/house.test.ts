import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { CollectedChat } from '@/lib/contract/model';
import { HOUSE_CENTER } from '@/lib/contract/model';
import { buildAnalysisInput } from '@/lib/core/analysis';
import { setProviderFactory } from '@/lib/core/gateway';
import type { HandlerDeps } from '@/lib/core/handlers';
import { handleRequest } from '@/lib/core/router';
import { read, write } from '@/lib/core/store';
import { MockProvider } from '@/lib/llm/mock';
import { normalizeAnalysis } from '@/lib/llm/schemas';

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

beforeEach(() => {
  fakeBrowser.reset();
  setProviderFactory(() => new MockProvider(0));
});

describe('추억 아이템 검사', () => {
  const input = buildAnalysisInput([chat]);
  const base = {
    zbti: { title: 't', summary: 's', axes: [
      { axis: 'drive', pole: 'L', score: 60, reason: 'r' }, { axis: 'focus', pole: 'E', score: 60, reason: 'r' },
      { axis: 'expression', pole: 'T', score: 40, reason: 'r' }, { axis: 'attitude', pole: 'S', score: 60, reason: 'r' }] },
    evidence: [],
    avatar: { name: 'a', personality: ['b'], tone: 'c' },
  };

  it('맥락 줄 인용도 허용하고, 입력에 없는 인용은 버린다', () => {
    const out = normalizeAnalysis({ ...base, memories: [
      { emoji: '📚', name: '첫 질문', description: 'd', chatId: 'c1', messageKey: 'm1', quote: '찾으시는 책이 있나요?' },
      { emoji: '🗝️', name: '비밀 서가', description: 'd', chatId: 'c1', messageKey: 'm2', quote: '비밀 서가를 찾고' },
      { emoji: '👻', name: '지어낸 장면', description: 'd', chatId: 'c1', messageKey: 'm3', quote: '없는 문장' },
    ] }, input);
    expect(out.memories.map((m) => m.name)).toEqual(['첫 질문', '비밀 서가']);
  });

  it('memories가 없어도 분석은 성공한다', () => {
    expect(normalizeAnalysis(base, input).memories).toEqual([]);
  });
});

describe('house', () => {
  it('분석하면 아이템을 가운데를 뺀 칸에 놓는다', async () => {
    await write('chats', [chat]);
    await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    const house = await read('house');
    expect(house?.items.length).toBeGreaterThan(0);
    expect(house?.slots[HOUSE_CENTER]).toBeNull();
    expect(house?.slots.filter(Boolean)).toHaveLength(house!.items.length);
  });

  it('배치를 저장하고, 가운데·중복·없는 아이템은 거부한다', async () => {
    await write('chats', [chat]);
    await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    const house = (await read('house'))!;
    const id = house.items[0]!.id;
    const empty = Array(9).fill(null);
    const moved = [...empty]; moved[8] = id;
    expect((await handleRequest({ type: 'house/save', payload: { slots: moved } }, deps)).ok).toBe(true);
    const center = [...empty]; center[HOUSE_CENTER] = id;
    const dup = [...empty]; dup[0] = id; dup[1] = id;
    const unknown = [...empty]; unknown[0] = 'nope';
    for (const slots of [center, dup, unknown, [null]]) {
      const res = await handleRequest({ type: 'house/save', payload: { slots } }, deps);
      expect(res.ok ? null : res.error.code).toBe('INVALID_INPUT');
    }
  });

  it('분석 전에는 저장할 수 없다', async () => {
    const res = await handleRequest({ type: 'house/save', payload: { slots: Array(9).fill(null) } }, deps);
    expect(res.ok).toBe(false);
  });
});
