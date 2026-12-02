import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { CollectedChat } from '@/lib/contract/model';
import { buildAnalysisInput, validateAvatar } from '@/lib/core/analysis';
import { setProviderFactory } from '@/lib/core/gateway';
import type { HandlerDeps } from '@/lib/core/handlers';
import { handleRequest } from '@/lib/core/router';
import { read, write } from '@/lib/core/store';
import { MockProvider } from '@/lib/llm/mock';

const chat: CollectedChat = {
  id: 'c1', mode: 'chat', roomId: 'room-secret', title: '테스트 채팅', status: 'stopped', charCount: 0, createdAt: '', updatedAt: '',
  messages: [
    { key: 'm1', speaker: 'narration', text: '비가 내린다.' },
    { key: 'm2', speaker: 'character', name: '하루', text: 'x'.repeat(500) },
    { key: 'm3', speaker: 'user', name: '나', text: '*우산을 건넨다* 같이 쓸래?' },
    { key: 'm4', speaker: 'user', name: '나', text: '어디 가는 길이야?' },
    { key: 'm5', speaker: 'character', name: '하루', text: '도서관.' },
  ],
};

const deps: HandlerDeps = {
  getTabUrl: async () => undefined,
  sendToTab: async () => undefined,
  now: () => '2026-12-03T00:00:00.000Z',
  newId: () => 'id-1',
};

beforeEach(() => {
  fakeBrowser.reset();
  setProviderFactory(() => new MockProvider(0));
});
afterEach(() => {
  MockProvider.failNext = null;
});

describe('buildAnalysisInput', () => {
  it('사용자 메시지 전문과 바로 앞 맥락 한 줄(300자)만 넣는다', () => {
    const input = buildAnalysisInput([chat]);
    expect(input.chats[0]!.lines).toEqual([
      { speaker: 'context', name: '하루', key: 'm2', text: 'x'.repeat(300) },
      { speaker: 'user', name: '나', key: 'm3', text: '*우산을 건넨다* 같이 쓸래?' },
      { speaker: 'user', name: '나', key: 'm4', text: '어디 가는 길이야?' },
    ]);
    expect(JSON.stringify(input)).not.toContain('room-secret');
    expect(JSON.stringify(input)).not.toContain('비가 내린다');
  });

  it('사용자 메시지가 없는 채팅은 뺀다', () => {
    expect(buildAnalysisInput([{ ...chat, messages: chat.messages.filter((m) => m.speaker !== 'user') }]).chats).toEqual([]);
  });
});

describe('analysis handlers (mock)', () => {
  it('미리보기는 mock이면 동의가 필요 없다고 알려준다', async () => {
    await write('chats', [chat]);
    const res = await handleRequest({ type: 'analysis/preview', payload: undefined }, deps);
    expect(res.ok && res.data).toMatchObject({ provider: 'mock', chatCount: 1, consentRequired: false });
  });

  it('담긴 채팅이 없으면 NO_CHATS', async () => {
    const res = await handleRequest({ type: 'analysis/preview', payload: undefined }, deps);
    expect(res.ok ? null : res.error.code).toBe('NO_CHATS');
  });

  it('분석 결과와 아바타를 저장하고 이전 대화를 비운다', async () => {
    await write('chats', [chat]);
    await write('mirror', { avatarUpdatedAt: 'old', turns: [{ role: 'user', text: 'x', at: '' }] });
    const res = await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.zbti.code).toMatch(/^[LF][EP][RT][SK]$/);
    expect(res.data.evidence.every((e) => ['m3', 'm4'].includes(e.messageKey))).toBe(true);
    expect((await read('avatar'))?.generated.name).toBeTruthy();
    expect(await read('mirror')).toBeNull();
  });

  it('제공자 오류는 그대로 오류 코드로 돌려준다', async () => {
    await write('chats', [chat]);
    MockProvider.failNext = 'LLM_UNAVAILABLE';
    const res = await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    expect(res.ok ? null : res.error.code).toBe('LLM_UNAVAILABLE');
    expect(await read('analysis')).toBeNull();
  });

  it('Gemini인데 동의가 없으면 CONSENT_REQUIRED', async () => {
    await write('chats', [chat]);
    await write('settings', { provider: 'gemini', apiKey: 'k', consent: null });
    const res = await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    expect(res.ok ? null : res.error.code).toBe('CONSENT_REQUIRED');
  });
});

describe('avatar', () => {
  it('편집한 아바타를 저장하고 생성 원본은 남긴다', async () => {
    await write('chats', [chat]);
    await handleRequest({ type: 'analysis/run', payload: undefined }, deps);
    const res = await handleRequest({ type: 'avatar/save', payload: { profile: { name: ' 새이름 ', personality: ['다정함'], tone: '존댓말' } } }, deps);
    expect(res.ok && res.data.current).toEqual({ name: '새이름', personality: ['다정함'], tone: '존댓말' });
    expect(res.ok && res.data.generated.name).toBe('거울 속 나');
  });

  it('필수 항목이 비면 INVALID_INPUT과 항목 이름', () => {
    expect(() => validateAvatar({ name: '', personality: [], tone: '' })).toThrowError(
      expect.objectContaining({ code: 'INVALID_INPUT', message: expect.stringContaining('이름') }),
    );
  });

  it('아바타가 없으면 NO_AVATAR', async () => {
    const res = await handleRequest({ type: 'avatar/save', payload: { profile: { name: 'a', personality: ['b'], tone: 'c' } } }, deps);
    expect(res.ok ? null : res.error.code).toBe('NO_AVATAR');
  });
});
