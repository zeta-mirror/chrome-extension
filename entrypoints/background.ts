export default defineBackground(() => {
  // 툴바 아이콘을 누르면 사이드 패널을 연다.
  browser.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error: unknown) => console.error('[zeta-mirror] side panel behavior', error));

  // PoC (chrome-extension#3): scene iframe의 구조 요약을 같은 탭의 top frame으로 전달한다.
  browser.runtime.onMessage.addListener((message: { type?: string; payload?: unknown }, sender) => {
    if (message?.type !== 'zeta-mirror/probe' || sender.tab?.id === undefined) return;
    browser.tabs.sendMessage(sender.tab.id, message, { frameId: 0 }).catch(() => {});
  });
});
