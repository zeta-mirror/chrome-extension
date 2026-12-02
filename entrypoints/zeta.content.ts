// 제타 페이지(top frame)에서 실행된다.
// 화면에 보이는 내용만 읽는다. 비공개 API와 인증 토큰은 쓰지 않는다 (NFR-05).
// 채팅 본문은 frame.pingpong.ai iframe 안에 있어 scene.content.ts가 읽는다.
export default defineContentScript({
  matches: ['https://zeta-ai.io/*', 'https://*.zeta-ai.io/*'],
  main() {
    // PoC (chrome-extension#3): iframe에서 온 구조 요약을 콘솔에 남긴다.
    browser.runtime.onMessage.addListener((message: { type?: string; payload?: unknown }) => {
      if (message?.type === 'zeta-mirror/probe') {
        console.info('[zeta-mirror:probe]', JSON.stringify(message.payload));
      }
    });
    console.info('[zeta-mirror] content script loaded');
  },
});
