// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/contract/messages', () => ({
  request: vi.fn(async (type: string) => {
    if (type === 'mirror/start') return { ok: true, data: { avatarUpdatedAt: 'v1', turns: [] } };
    return { ok: true, data: null };
  }),
}));

import { MirrorView } from '@/entrypoints/sidepanel/views/MirrorView';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('MirrorView', () => {
  it('scrollIntoView가 Promise를 돌려줘도 깨지지 않는다 (최신 Chrome)', async () => {
    Element.prototype.scrollIntoView = function () { return Promise.resolve() as unknown as void; };
    const host = document.createElement('div');
    document.body.appendChild(host);
    const avatar = { generated: { name: '거울', personality: ['다정함'], tone: '반말' }, current: { name: '거울', personality: ['다정함'], tone: '반말' }, updatedAt: 'v1' };
    const errors: unknown[] = [];
    const root = createRoot(host, { onUncaughtError: (e) => errors.push(e) });
    await act(async () => {
      root.render(<MirrorView avatar={avatar} code="FETS" providerName="모의 모드" onNeedConsent={async () => {}} onGoSettings={() => {}} onGoZbti={() => {}} />);
    });
    await act(async () => root.unmount());
    expect(errors).toEqual([]);
  });

  it('아바타가 있으면 대화 화면을 그린다', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const avatar = { generated: { name: '거울', personality: ['다정함'], tone: '반말' }, current: { name: '거울', personality: ['다정함'], tone: '반말' }, updatedAt: 'v1' };
    await act(async () => {
      createRoot(host).render(
        <MirrorView avatar={avatar} code="FETS" providerName="모의 모드" onNeedConsent={async () => {}} onGoSettings={() => {}} onGoZbti={() => {}} />,
      );
    });
    expect(host.textContent).toContain('거울');
  });
});
