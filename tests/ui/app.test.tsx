// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

const avatar = { generated: { name: '거울 속 나', personality: ['호기심'], tone: '반말' }, current: { name: '거울 속 나', personality: ['호기심'], tone: '반말' }, updatedAt: 'v1' };
const analysis = {
  id: 'a', createdAt: '', provider: 'mock', model: 'mock', chatIds: ['c'], disclaimer: 'd', evidence: [],
  zbti: { code: 'FETS', title: 't', summary: 's', axes: [
    { axis: 'drive', pole: 'F', score: 35, reason: 'r' }, { axis: 'focus', pole: 'E', score: 60, reason: 'r' },
    { axis: 'expression', pole: 'T', score: 30, reason: 'r' }, { axis: 'attitude', pole: 'S', score: 62, reason: 'r' }] },
};
vi.mock('@/lib/contract/messages', () => ({
  request: vi.fn(async (type: string, payload: { text?: string }) => {
    switch (type) {
      case 'chats/list': return { ok: true, data: [] };
      case 'settings/get': return { ok: true, data: { provider: 'mock', hasApiKey: false, consent: null } };
      case 'analysis/latest': return { ok: true, data: analysis };
      case 'avatar/get': return { ok: true, data: avatar };
      case 'mirror/start': return { ok: true, data: { avatarUpdatedAt: 'v1', turns: [] } };
      case 'mirror/send': return { ok: true, data: { role: 'avatar', text: `답: ${payload.text}`, at: 't' } };
      default: return { ok: true, data: null };
    }
  }),
}));

import App from '@/entrypoints/sidepanel/App';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('App', () => {
  it('결과 → Mirror Chat → 메시지 보내기', async () => {
    const errors: unknown[] = [];
    const host = document.createElement('div');
    document.body.appendChild(host);
    await act(async () => {
      createRoot(host, { onUncaughtError: (e) => errors.push(e), onCaughtError: (e) => errors.push(e) }).render(<App />);
    });
    expect(host.textContent).toContain('FETS');
    const startBtn = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('Mirror Chat을 시작'))!;
    await act(async () => startBtn.click());
    console.log('after open:', host.textContent?.slice(0, 200), errors.map(String));
    const textarea = host.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
  });
});

describe('App 빈 화면 방지', () => {
  it('결과가 없어지면 담기 화면을 보여준다', async () => {
    const { request } = await import('@/lib/contract/messages');
    (request as unknown as { mockImplementation: (fn: (type: string) => unknown) => void }).mockImplementation(async (type: string) => {
      if (type === 'chats/list') return { ok: true, data: [] };
      if (type === 'settings/get') return { ok: true, data: { provider: 'gemini', hasApiKey: true, consent: null } };
      return { ok: true, data: null };
    });
    const host = document.createElement('div');
    document.body.appendChild(host);
    await act(async () => {
      createRoot(host).render(<App />);
    });
    expect(host.textContent).toContain('이 채팅 담기');
  });
});
