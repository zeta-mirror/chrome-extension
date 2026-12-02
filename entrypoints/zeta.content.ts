// 제타 페이지(top frame)에서 실행된다. 채팅 본문은 iframe 안에 있어 Chat Reader는 채팅 iframe에서 돈다 (scene.content.ts).
// 화면에 보이는 내용만 읽는다. 비공개 API와 인증 토큰은 쓰지 않는다 (NFR-05).
export default defineContentScript({
  matches: ['https://zeta-ai.io/*', 'https://*.zeta-ai.io/*'],
  main() {
    // background가 "이 탭이 어느 채팅인지" 물을 때 주소를 알려준다 (tabs 권한 대신).
    browser.runtime.onMessage.addListener((message: { type?: string }, _sender, sendResponse) => {
      if (message?.type === 'zeta/location') {
        sendResponse({ url: location.href, title: document.title });
        return true;
      }
    });

    // 개발 빌드 전용 시험 통로. 배포 빌드(import.meta.env.MODE=production)에서는 코드가 제거된다.
    if (import.meta.env.MODE !== 'development') return;
    window.addEventListener('message', (event) => {
      if (event.source !== window || event.data?.source !== 'zeta-mirror-dev' || typeof event.data.type !== 'string') return;
      const { type, nonce } = event.data as { type: string; nonce: string };
      browser.runtime
        .sendMessage({ type, devBridge: true })
        .then((result) => window.postMessage({ source: 'zeta-mirror-dev-result', nonce, result }, '*'))
        .catch((error: unknown) => window.postMessage({ source: 'zeta-mirror-dev-result', nonce, error: String(error) }, '*'));
    });
  },
});
