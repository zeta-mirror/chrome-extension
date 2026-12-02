import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { COLLECT_CHAR_LIMIT, type CollectedChat } from '@/lib/contract/model';
import type { HandlerDeps } from '@/lib/core/handlers';
import { handleRequest, isRequest } from '@/lib/core/router';
import { read, write } from '@/lib/core/store';

const ROOM = 'd211e2b1-2a1f-4707-8b34-7825b1d6f27a';

function makeDeps(url: string | undefined) {
  const sent: unknown[] = [];
  let n = 0;
  const deps: HandlerDeps = {
    getTabInfo: async () => ({ url, title: '[GL] 강이현 - 제타' }),
    sendToTab: async (_tabId, message) => {
      sent.push(message);
    },
    now: () => '2026-12-03T00:00:00.000Z',
    newId: () => `chat-${++n}`,
  };
  return { deps, sent };
}

beforeEach(() => {
  fakeBrowser.reset();
});

describe('router', () => {
  it('계약에 없는 type은 요청으로 보지 않는다', () => {
    expect(isRequest({ type: 'zeta-mirror/probe' })).toBe(false);
    expect(isRequest({ type: 'chats/list' })).toBe(true);
  });

  it('처리 중 오류는 Result 오류로 바뀐다', async () => {
    const { deps } = makeDeps('https://zeta-ai.io/ko/my-page');
    const result = await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 1 } }, deps);
    expect(result).toEqual({ ok: false, error: { code: 'NOT_ZETA_CHAT', message: expect.any(String) } });
  });
});

describe('chats', () => {
  it('제타 탭에 스크립트가 없으면 새로고침을 안내한다', async () => {
    const deps: HandlerDeps = { getTabInfo: async () => ({ reachable: false }), sendToTab: async () => undefined, now: () => '', newId: () => 'x' };
    const result = await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 1 } }, deps);
    expect(result.ok ? null : result.error.message).toContain('새로고침');
  });

  it('제타 채팅을 담고 리더에 시작 신호를 보낸다', async () => {
    const { deps, sent } = makeDeps(`https://zeta-ai.io/ko/rooms/${ROOM}`);
    const result = await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 7 } }, deps);
    expect(result.ok).toBe(true);
    const chats = await read('chats');
    expect(chats).toHaveLength(1);
    expect(chats[0]).toMatchObject({ id: 'chat-1', mode: 'chat', roomId: ROOM, status: 'collecting', title: '[GL] 강이현' });
    expect(sent).toEqual([{ type: 'reader/start', payload: { chatId: 'chat-1' } }]);
    // UI 요약에는 roomId와 메시지 원문이 없다
    if (result.ok) expect(result.data).not.toHaveProperty('roomId');
  });

  it('같은 채팅방을 다시 담으면 새로 만들지 않는다', async () => {
    const { deps } = makeDeps(`https://zeta-ai.io/ko/rooms/${ROOM}`);
    await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 7 } }, deps);
    await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 7 } }, deps);
    expect(await read('chats')).toHaveLength(1);
  });

  it('상한에 도달하면 더 담지 않는다', async () => {
    const full: CollectedChat = {
      id: 'x', mode: 'chat', roomId: 'other', title: '', status: 'limit', messages: [],
      charCount: COLLECT_CHAR_LIMIT, createdAt: '', updatedAt: '',
    };
    await write('chats', [full]);
    const { deps } = makeDeps(`https://zeta-ai.io/ko/rooms/${ROOM}`);
    const result = await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 7 } }, deps);
    expect(result.ok ? null : result.error.code).toBe('LIMIT_REACHED');
  });

  it('담기를 멈추고 지울 수 있다', async () => {
    const { deps, sent } = makeDeps(`https://zeta-ai.io/ko/rooms/${ROOM}`);
    await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 7 } }, deps);
    const stopped = await handleRequest({ type: 'chats/stop', payload: { chatId: 'chat-1' } }, deps);
    expect(stopped.ok && stopped.data.status).toBe('stopped');
    expect(sent.at(-1)).toEqual({ type: 'reader/stop', payload: { chatId: 'chat-1' } });
    await handleRequest({ type: 'chats/remove', payload: { chatId: 'chat-1' } }, deps);
    expect(await read('chats')).toEqual([]);
  });
});

describe('settings · consent', () => {
  it('API 키는 가린 형태로만 돌려준다', async () => {
    const { deps } = makeDeps(undefined);
    const result = await handleRequest({ type: 'settings/saveApiKey', payload: { provider: 'gemini', apiKey: '  abcd-secret-value  ' } }, deps);
    expect(result).toEqual({ ok: true, data: { provider: 'gemini', hasApiKey: true, maskedKey: 'abcd••••', consent: null } });
    expect(JSON.stringify(result)).not.toContain('secret');
    expect((await read('settings')).apiKey).toBe('abcd-secret-value');
  });

  it('키를 지우면 mock으로 돌아간다', async () => {
    const { deps } = makeDeps(undefined);
    await handleRequest({ type: 'settings/saveApiKey', payload: { provider: 'gemini', apiKey: 'abcd1234' } }, deps);
    const result = await handleRequest({ type: 'settings/deleteApiKey', payload: undefined }, deps);
    expect(result.ok && result.data).toEqual({ provider: 'mock', hasApiKey: false, maskedKey: undefined, consent: null });
  });

  it('빈 키는 저장하지 않는다', async () => {
    const { deps } = makeDeps(undefined);
    const result = await handleRequest({ type: 'settings/saveApiKey', payload: { provider: 'gemini', apiKey: '   ' } }, deps);
    expect(result.ok ? null : result.error.code).toBe('INVALID_INPUT');
  });

  it('동의를 기록하고 철회한다', async () => {
    const { deps } = makeDeps(undefined);
    const given = await handleRequest({ type: 'consent/give', payload: { provider: 'gemini' } }, deps);
    expect(given).toEqual({ ok: true, data: { provider: 'gemini', givenAt: '2026-12-03T00:00:00.000Z' } });
    await handleRequest({ type: 'consent/revoke', payload: undefined }, deps);
    expect((await read('settings')).consent).toBeNull();
  });
});

describe('data', () => {
  it('전체 삭제는 설정(API 키, 동의)을 남긴다', async () => {
    const { deps } = makeDeps(`https://zeta-ai.io/ko/rooms/${ROOM}`);
    await handleRequest({ type: 'settings/saveApiKey', payload: { provider: 'gemini', apiKey: 'abcd1234' } }, deps);
    await handleRequest({ type: 'chats/addCurrent', payload: { tabId: 7 } }, deps);
    await handleRequest({ type: 'data/delete', payload: { target: 'all' } }, deps);
    const list = await handleRequest({ type: 'data/list', payload: undefined }, deps);
    expect(list.ok && list.data).toEqual({ chats: [], hasAnalysis: false, hasAvatar: false, mirrorTurnCount: 0, houseItemCount: 0 });
    expect((await read('settings')).apiKey).toBe('abcd1234');
  });
});
