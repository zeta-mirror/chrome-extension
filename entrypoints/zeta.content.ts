// 제타 페이지(top frame)에서 실행된다. 채팅 본문은 iframe 안에 있어 Chat Reader는 채팅 iframe에서 돈다 (#11).
// 화면에 보이는 내용만 읽는다. 비공개 API와 인증 토큰은 쓰지 않는다 (NFR-05).
export default defineContentScript({
  matches: ['https://zeta-ai.io/*', 'https://*.zeta-ai.io/*'],
  main() {},
});
