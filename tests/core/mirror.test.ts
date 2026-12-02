import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { setProviderFactory } from '@/lib/core/gateway';
import type { HandlerDeps } from '@/lib/core/handlers';
import { MIRROR_HISTORY_TURNS } from '@/lib/core/mirror';
import { handleRequest } from '@/lib/core/router';
import { read, write } from '@/lib/core/store';
import { MockProvider } from '@/lib/llm/mock';
import type { MirrorReplyInput } from '@/lib/llm/provider';

const deps: HandlerDeps = { getTabInfo: async () => ({}), sendToTab: async () => undefined, now: () => 't', newId: () => 'id' };
const avatar = { name: '거울', personality: ['다정함'], tone: '반말' };
let lastInput: MirrorReplyInput | null = null;

beforeEach(async () => {
  fakeBrowser.reset();
  lastInput = null;
  setProviderFactory(() => {
    const mock = new MockProvider(0);
    return { id: 'mock', analyze: mock.analyze.bind(mock), reply: async (input) => { lastInput = input; return '응답'; } };
  });
  await write('avatar', { generated: avatar, current: { ...avatar, tone: '존댓말' }, updatedAt: 'v1' });
});
afterEach(() => { MockProvider.failNext = null; });

describe('mirror', () => {
  it('아바타가 없으면 NO_AVATAR', async () => {
    await write('avatar', null);
    const res = await handleRequest({ type: 'mirror/start', payload: undefined }, deps);
    expect(res.ok ? null : res.error.code).toBe('NO_AVATAR');
  });

  it('편집한 아바타(current)로 응답을 만들고 두 턴을 저장한다', async () => {
    await handleRequest({ type: 'mirror/start', payload: undefined }, deps);
    const res = await handleRequest({ type: 'mirror/send', payload: { text: ' 안녕 ' } }, deps);
    expect(res).toEqual({ ok: true, data: { role: 'avatar', text: '응답', at: 't' } });
    expect(lastInput?.avatar.tone).toBe('존댓말');
    expect((await read('mirror'))?.turns.map((t) => t.role)).toEqual(['user', 'avatar']);
  });

  it('프로필 사진은 AI 요청에 들어가지 않는다', async () => {
    await write('avatar', { generated: avatar, current: avatar, updatedAt: 'v1', image: 'data:image/jpeg;base64,AAAA' });
    await handleRequest({ type: 'mirror/send', payload: { text: '안녕' } }, deps);
    expect(JSON.stringify(lastInput)).not.toContain('data:image');
  });

  it('사진은 이미지 data URL만 저장하고 지울 수 있다', async () => {
    const bad = await handleRequest({ type: 'avatar/setImage', payload: { image: 'https://example.com/a.png' } }, deps);
    expect(bad.ok ? null : bad.error.code).toBe('INVALID_INPUT');
    const ok = await handleRequest({ type: 'avatar/setImage', payload: { image: 'data:image/png;base64,iVBORw0KGgo=' } }, deps);
    expect(ok.ok && ok.data.image).toBe('data:image/png;base64,iVBORw0KGgo=');
    const cleared = await handleRequest({ type: 'avatar/setImage', payload: { image: null } }, deps);
    expect(cleared.ok && cleared.data.image).toBeUndefined();
  });

  it('최근 20턴만 보낸다', async () => {
    const turns = Array.from({ length: 30 }, (_, i) => ({ role: (i % 2 ? 'avatar' : 'user') as 'user' | 'avatar', text: `${i}`, at: '' }));
    await write('mirror', { avatarUpdatedAt: 'v1', turns });
    await handleRequest({ type: 'mirror/send', payload: { text: '다음' } }, deps);
    expect(lastInput?.history).toHaveLength(MIRROR_HISTORY_TURNS);
    expect(lastInput?.history[0]?.text).toBe('10');
  });

  it('실패하면 아무 턴도 저장하지 않는다', async () => {
    setProviderFactory(() => new MockProvider(0));
    MockProvider.failNext = 'LLM_UNAVAILABLE';
    const res = await handleRequest({ type: 'mirror/send', payload: { text: '안녕' } }, deps);
    expect(res.ok ? null : res.error.code).toBe('LLM_UNAVAILABLE');
    expect(await read('mirror')).toBeNull();
  });

  it('Gemini인데 동의가 없으면 시작하지 않는다', async () => {
    await write('settings', { provider: 'gemini', apiKey: 'k', consent: null });
    const res = await handleRequest({ type: 'mirror/start', payload: undefined }, deps);
    expect(res.ok ? null : res.error.code).toBe('CONSENT_REQUIRED');
  });
});
