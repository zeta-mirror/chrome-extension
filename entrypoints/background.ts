import { pingClaude } from '@/lib/llm/claude';

const API_KEY_STORAGE = 'llmApiKey';

export default defineBackground(() => {
  // 툴바 아이콘을 누르면 사이드 패널을 연다.
  browser.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error: unknown) => console.error('[zeta-mirror] side panel behavior', error));

  browser.runtime.onMessage.addListener((message: { type?: string; payload?: unknown }, sender, sendResponse) => {
    // PoC (chrome-extension#3): scene iframe의 구조 요약을 같은 탭의 top frame으로 전달한다.
    if (message?.type === 'zeta-mirror/probe' && sender.tab?.id !== undefined) {
      browser.tabs.sendMessage(sender.tab.id, message, { frameId: 0 }).catch(() => {});
      return;
    }

    // PoC (docs#17): 저장된 사용자 API 키로 Claude 호출 시험.
    if (message?.type === 'zeta-mirror/llm-ping') {
      browser.storage.local
        .get(API_KEY_STORAGE)
        .then(async (stored) => {
          const key = stored[API_KEY_STORAGE];
          sendResponse(typeof key === 'string' && key ? await pingClaude(key) : { ok: false, error: 'API 키가 없습니다.' });
        })
        .catch(() => sendResponse({ ok: false, error: '저장소를 읽지 못했습니다.' }));
      return true; // sendResponse를 비동기로 호출한다.
    }
  });
});
