// 제타 페이지에서 실행되는 Chat Reader 자리.
// 화면에 보이는 내용만 읽는다. 비공개 API와 인증 토큰은 쓰지 않는다 (NFR-05).
// 읽기 로직은 chrome-extension#3 (제타 채팅 읽기 PoC)에서 구현한다.
export default defineContentScript({
  matches: ['https://zeta-ai.io/*', 'https://*.zeta-ai.io/*'],
  main() {},
});
