import type { Notification, ReaderMessage } from '@/lib/contract/messages';
import { DEV_BRIDGE_ENABLED, handleDevMessage } from '@/lib/core/dev-bridge';
import { handleReaderMessage } from '@/lib/core/reader-inbox';
import { handleRequest, isRequest } from '@/lib/core/router';
import { restrictToTrustedContexts } from '@/lib/core/store';

const READER_HOSTS = new Set(['frame.pingpong.ai', 'labs.zeta-ai.io']);

export default defineBackground(() => {
  // 툴바 아이콘을 누르면 사이드 패널을 연다.
  browser.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error: unknown) => console.error('[zeta-mirror] side panel behavior', error));

  // API 키가 있는 저장소를 content script가 읽지 못하게 한다 (data-model.md 1장).
  void restrictToTrustedContexts();

  const notify = (notification: Notification) => {
    browser.runtime.sendMessage(notification).catch(() => undefined); // 열린 사이드 패널이 없으면 무시
  };

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const fromExtensionPage = sender.id === browser.runtime.id && (sender.url ?? '').startsWith(browser.runtime.getURL('/'));

    // UI 요청: 확장 프로그램 페이지(사이드 패널 등)에서만 받는다. 제타 페이지의 content script 요청은 거부한다.
    if (isRequest(message)) {
      if (!fromExtensionPage) return;
      handleRequest(message).then(sendResponse);
      return true;
    }

    // 개발 빌드 전용 시험 통로 (zeta-ai.io top frame)
    if (DEV_BRIDGE_ENABLED && (message as { devBridge?: boolean })?.devBridge && sender.tab?.id !== undefined && sender.frameId === 0) {
      handleDevMessage((message as { type: string }).type, sender.tab.id)
        .then((result) => sendResponse(result))
        .catch((error: unknown) => sendResponse({ error: String((error as Error)?.message ?? error) }));
      return true;
    }

    // 리더 메시지: 제타 채팅 iframe의 content script에서만 받는다.
    const host = (() => {
      try {
        return new URL(sender.url ?? '').host;
      } catch {
        return '';
      }
    })();
    if (sender.id === browser.runtime.id && sender.tab && READER_HOSTS.has(host)) {
      void handleReaderMessage(message as ReaderMessage, notify);
    }
  });
});
