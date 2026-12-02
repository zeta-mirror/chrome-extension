// 말풍선 요소에서 텍스트를 꺼낸다. 기울임(행동 묘사)은 *…*로 감싸 행동 묘사 신호를 지킨다.
export function textOf(el: Element): string {
  let out = '';
  el.childNodes.forEach((node) => {
    if (node.nodeType === 3) {
      out += node.textContent ?? '';
    } else if (node.nodeType === 1) {
      const child = node as Element;
      const tag = child.tagName.toLowerCase();
      if (tag === 'br') out += '\n';
      else if (tag === 'em' || tag === 'i') out += `*${textOf(child).trim()}*`;
      else if (tag === 'p' || tag === 'div') out += `${out && !out.endsWith('\n') ? '\n' : ''}${textOf(child)}`;
      else if (tag !== 'svg' && tag !== 'img' && tag !== 'button') out += textOf(child);
    }
  });
  return out.replace(/\n{3,}/g, '\n\n').trim();
}
