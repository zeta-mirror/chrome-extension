// Chat Reader (chrome-extension#11). 제타 채팅 iframe 안에서 실행된다.
// - 일반 채팅: frame.pingpong.ai, 비주얼 노벨: labs.zeta-ai.io
// - 사용자가 본 메시지만 모은다. 스크롤·클릭·페이지 이동을 하지 않는다 (이용약관 자동화 금지).
// - iframe 주소, 쿠키, 저장소, API 키를 읽지 않는다. background와 메시지로만 대화한다.
import type { ReaderMessage } from '@/lib/contract/messages';
import type { CollectedMessage } from '@/lib/contract/model';
import { findLog, readNormalChat } from '@/lib/reader/normal';
import { readVnLine, summarizeVn } from '@/lib/reader/vn';

export default defineContentScript({
  matches: ['https://frame.pingpong.ai/*', 'https://labs.zeta-ai.io/*'],
  allFrames: true,
  runAt: 'document_idle',
  main() {
    const mode = location.host === 'labs.zeta-ai.io' ? 'vn' : 'chat';
    let chatId: string | null = null;
    let observer: MutationObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failTimer: ReturnType<typeof setTimeout> | undefined;
    const sent = new Set<string>();
    let vnOrder = 0;

    const isMainFrame = () => window.innerWidth > 200 && window.innerHeight > 200;
    const send = (message: ReaderMessage) => browser.runtime.sendMessage(message).catch(() => undefined);
    const title = () => document.querySelector('header h1, header h2, h1')?.textContent?.trim().slice(0, 60) ?? '';

    const flush = () => {
      if (!chatId) return;
      let fresh: CollectedMessage[] = [];
      if (mode === 'chat') {
        fresh = readNormalChat(document).filter((m) => !sent.has(m.key));
      } else {
        const line = readVnLine(document);
        if (line.settled && line.message && !sent.has(line.message.key)) fresh = [{ ...line.message, order: vnOrder++ }];
        if (import.meta.env.MODE === 'development') void send({ type: 'reader/debug', payload: { host: location.host, summary: summarizeVn(document) } });
      }
      if (!fresh.length) return;
      fresh.forEach((m) => sent.add(m.key));
      void send({ type: 'reader/messages', payload: { chatId, source: { mode, title: title() }, messages: fresh } });
    };

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(flush, 500);
    };

    const start = (id: string) => {
      if (!isMainFrame()) return; // 보이지 않는 보조 iframe은 무시
      chatId = id;
      sent.clear();
      observer?.disconnect();
      observer = new MutationObserver(schedule);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-streaming', 'data-revealed'] });
      schedule();
      if (mode === 'vn') void send({ type: 'reader/debug', payload: { host: location.host, summary: summarizeVn(document) } });
      clearTimeout(failTimer);
      failTimer = setTimeout(() => {
        const ok = mode === 'chat' ? Boolean(findLog(document)) : document.querySelector('[data-slot="vn-dialogue-box"]') !== null;
        if (!ok && chatId) void send({ type: 'reader/error', payload: { chatId, code: 'READER_FAILED' } });
      }, 8000);
    };

    const stop = (id: string) => {
      if (chatId !== id) return;
      flush();
      chatId = null;
      observer?.disconnect();
      observer = null;
      clearTimeout(timer);
      clearTimeout(failTimer);
    };

    browser.runtime.onMessage.addListener((message: ReaderMessage) => {
      if (message?.type === 'reader/start') start(message.payload.chatId);
      if (message?.type === 'reader/stop') stop(message.payload.chatId);
    });
  },
});
