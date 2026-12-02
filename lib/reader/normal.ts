// 일반 채팅(frame.pingpong.ai) 화면에서 지금 그려진 메시지를 읽는다 (chat-reader-poc.md 2.3).
// 가상 스크롤이라 화면에 있는 묶음만 읽힌다. 스크롤·클릭은 하지 않는다.
import type { CollectedMessage, Speaker } from '@/lib/contract/model';
import { textOf } from './text';

export function findLog(doc: Document): Element | null {
  return doc.querySelector('[role="log"]');
}

function classify(block: Element): Speaker | null {
  if (!block.querySelector('.chat')) return null;
  // 사용자: 오른쪽 정렬 + 프로필 이미지가 버튼 안에 있다
  if (block.classList.contains('ml-auto') || block.querySelector(':scope > button img, button > img')) return 'user';
  // 해설: 아이콘(svg) + 문단
  if (block.querySelector('svg') && !block.querySelector('img')) return 'narration';
  return 'character';
}

export function readNormalChat(doc: Document): CollectedMessage[] {
  const log = findLog(doc);
  if (!log) return [];
  const out: CollectedMessage[] = [];
  log.querySelectorAll('[data-key^="message-"]').forEach((group) => {
    const groupKey = group.getAttribute('data-key') ?? '';
    const index = Number(group.getAttribute('data-index') ?? 'NaN');
    const container = group.firstElementChild;
    if (!container) return;
    let position = 0;
    for (const block of Array.from(container.children)) {
      const speaker = classify(block);
      if (!speaker) continue;
      const bubbles = block.querySelectorAll('.chat');
      const text = Array.from(bubbles).map(textOf).filter(Boolean).join('\n');
      if (!text) continue;
      const name = speaker === 'narration' ? undefined : block.querySelector('span')?.textContent?.trim() || undefined;
      out.push({
        key: `${groupKey}:${position}`,
        speaker,
        name,
        text,
        order: Number.isFinite(index) ? index * 100 + position : undefined,
      });
      position += 1;
    }
  });
  return out;
}
