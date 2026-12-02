import { handleRequest, isRequest } from '@/lib/core/router';
import { restrictToTrustedContexts } from '@/lib/core/store';

export default defineBackground(() => {
  // 툴바 아이콘을 누르면 사이드 패널을 연다.
  browser.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error: unknown) => console.error('[zeta-mirror] side panel behavior', error));

  // API 키가 있는 저장소를 content script가 읽지 못하게 한다 (data-model.md 1장).
  void restrictToTrustedContexts();

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!isRequest(message)) return;
    // UI 요청은 확장 프로그램 페이지(사이드 패널)에서만 받는다. content script(sender.tab 있음)는 거부한다.
    if (sender.id !== browser.runtime.id || sender.tab) return;
    handleRequest(message).then(sendResponse);
    return true;
  });
});
