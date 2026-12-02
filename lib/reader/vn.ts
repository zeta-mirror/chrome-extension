// 비주얼 노벨(labs.zeta-ai.io) 화면에서 지금 표시된 대사를 읽는다 (chat-reader-poc.md 2.4).
// 화면 구조: [data-slot="vn-dialogue-box"] 안에 vn-speaker-name(화자), vn-dialogue-text(대사).
// 지난 대사는 화면에 남지 않아, 표시되는 대사를 하나씩 모은다. 다음 대사로 넘기는 클릭은 하지 않는다.
import type { CollectedMessage, Speaker } from '@/lib/contract/model';
import { textOf } from './text';

export interface VnLine {
  /** 대사가 다 표시되었는지 (스트리밍 중이면 false) */
  settled: boolean;
  message: CollectedMessage | null;
}

function hash(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const attr = (el: Element | null, name: string) => el?.getAttribute(name) ?? null;

/** 화자 판별: 상자·이름표의 data 속성에 사용자 표시가 있으면 사용자, 이름이 없으면 해설 */
function speakerOf(box: Element, name: string | undefined): Speaker {
  const marks = [box, box.querySelector('[data-slot="vn-speaker-name"]')]
    .flatMap((el) => (el ? Array.from(el.attributes) : []))
    .filter((a) => a.name.startsWith('data-') && a.name !== 'data-slot')
    .map((a) => `${a.name}=${a.value}`.toLowerCase());
  if (marks.some((m) => /user|player|me|self|guest/.test(m))) return 'user';
  return name ? 'character' : 'narration';
}

export function readVnLine(doc: Document): VnLine {
  const box = doc.querySelector('[data-slot="vn-dialogue-box"]');
  const textEl = box?.querySelector('[data-slot="vn-dialogue-text"]');
  if (!box || !textEl) return { settled: false, message: null };
  const text = textOf(textEl);
  if (!text) return { settled: false, message: null };
  const name = box.querySelector('[data-slot="vn-speaker-name"]')?.textContent?.trim() || undefined;
  const streaming = [box, textEl, ...Array.from(box.querySelectorAll('[data-streaming]'))].some((el) => attr(el, 'data-streaming') === 'true');
  return {
    settled: !streaming,
    message: { key: `vn:${hash(`${name ?? ''}|${text}`)}`, speaker: speakerOf(box, name), name, text },
  };
}

/** 진단: 대사 영역의 속성을 텍스트 없이 요약한다 */
export function summarizeVn(doc: Document): unknown {
  const pick = (slot: string) =>
    Array.from(doc.querySelectorAll(`[data-slot="${slot}"]`)).map((el) => ({
      attrs: Array.from(el.attributes)
        .filter((a) => a.name.startsWith('data-') || a.name.startsWith('aria-') || a.name === 'role')
        .map((a) => `${a.name}=${a.value.slice(0, 24)}`),
      textLength: (el.textContent ?? '').trim().length,
    }));
  return {
    dialogueBox: pick('vn-dialogue-box'),
    speakerName: pick('vn-speaker-name'),
    dialogueText: pick('vn-dialogue-text'),
    advance: pick('vn-advance-indicator'),
  };
}
