// PoC 전용 구조 탐색기 (chrome-extension#3).
// 제타 채팅 본문은 zeta-ai.io 안의 frame.pingpong.ai iframe(title="scene")에 그려진다.
// 이 스크립트는 그 iframe 안에서 메시지 목록의 "구조"만 콘솔에 남긴다.
// - 메시지 텍스트는 길이만 기록하고 내용은 기록하지 않는다.
// - location.hash 등 URL 정보는 읽지 않는다 (세션 정보가 있을 수 있음).
// PoC가 끝나면 실제 Chat Reader로 교체한다.
export default defineContentScript({
  // 일반 채팅: frame.pingpong.ai, 비주얼 노벨: labs.zeta-ai.io (둘 다 zeta-ai.io 안의 iframe)
  matches: ['https://frame.pingpong.ai/*', 'https://labs.zeta-ai.io/*'],
  allFrames: true,
  runAt: 'document_idle',
  main() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reported = 0;

    const report = () => {
      if (reported >= 3) return;
      reported += 1;
      // iframe의 콘솔은 상위 페이지에서 보이지 않으므로 background를 거쳐 제타 페이지(top frame)로 보낸다.
      browser.runtime.sendMessage({ type: 'zeta-mirror/probe', payload: summarize() }).catch(() => {});
    };

    new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(report, 1500);
    }).observe(document.documentElement, { childList: true, subtree: true });

    timer = setTimeout(report, 1500);
  },
});

const SKIP_ATTRS = new Set(['style', 'class', 'src', 'srcset', 'href', 'alt', 'title']);

function shape(el: Element, depth = 0, maxDepth = 7): string {
  if (depth > maxDepth) return '';
  const attrs = [...el.attributes]
    .filter((a) => !SKIP_ATTRS.has(a.name))
    .map((a) => (a.name.startsWith('data-') || a.name.startsWith('aria-') || a.name === 'role' ? `${a.name}=${a.value.slice(0, 20)}` : a.name))
    .join(' ');
  const ownText = [...el.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent?.trim() ?? '')
    .join('');
  const cls = typeof el.className === 'string' && el.className ? `.${el.className.split(/\s+/).slice(0, 4).join('.')}` : '';
  const line = `${'  '.repeat(depth)}${el.tagName.toLowerCase()}${cls}${attrs ? ` [${attrs}]` : ''}${ownText ? ` «text:${ownText.length}»` : ''}`;
  return [line, ...[...el.children].slice(0, 5).map((c) => shape(c, depth + 1, maxDepth))].filter(Boolean).join('\n');
}

function summarize() {
  const all = [...document.querySelectorAll('*')];
  const scroller = all
    .filter((e) => {
      const s = getComputedStyle(e);
      return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 50;
    })
    .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];

  let list: Element | undefined = scroller;
  while (list && list.children.length === 1) list = list.children[0];

  const children = list ? [...list.children] : [];
  const attrNames = [...new Set(all.flatMap((e) => [...e.attributes].map((a) => a.name)).filter((n) => /^(data-|aria-|role$)/.test(n)))];

  return {
    frameHost: location.host,
    elementCount: all.length,
    textLength: document.body?.innerText.length ?? 0,
    scroller: scroller ? shape(scroller, 0, 0) : null,
    listChildCount: children.length,
    attrNames: attrNames.slice(0, 40),
    firstItems: children.slice(0, 3).map((c) => shape(c)),
    lastItems: children.slice(-3).map((c) => shape(c)),
  };
}
