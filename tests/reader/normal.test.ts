// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { readNormalChat } from '@/lib/reader/normal';
import { textOf } from '@/lib/reader/text';

// chat-reader-poc.md 2.3의 구조를 본뜬 합성 화면 (실제 대화 아님)
const fixture = `
<div role="log" aria-label="Chat messages">
  <div class="relative">
    <div data-index="3" data-key="message-MESSAGE-a">
      <div class="relative flex flex-col" id="g3">
        <div class="flex flex-row items-start gap-1.5">
          <img alt="" />
          <div class="flex flex-col"><div class="flex"><span class="caption1">하루</span></div>
            <div class="relative"><div class="flex w-fit flex-col px-3"><div class="whitespace-pre-wrap chat"><em>고개를 든다</em> 왔어?</div></div></div></div>
        </div>
        <div class="flex flex-row items-start px-2">
          <div class="flex"><svg></svg><div class="flex flex-col"><div class="chat text-gray-200"><p>창밖에 비가 내린다.</p></div></div></div>
        </div>
      </div>
    </div>
    <div data-index="4" data-key="message-MESSAGE-b">
      <div class="relative flex flex-col" id="g4">
        <div class="ml-auto flex flex-row items-start">
          <div class="flex flex-col items-end"><span class="caption1">나</span>
            <div class="relative flex"><div class="flex w-fit flex-col px-3"><div class="chat whitespace-pre-wrap">응, 늦어서 미안</div></div></div></div>
          <button class="shrink-0"><img alt="" /></button>
        </div>
      </div>
    </div>
  </div>
</div>`;

describe('readNormalChat', () => {
  it('화자 종류·이름·텍스트·순서를 읽는다', () => {
    document.body.innerHTML = fixture;
    expect(readNormalChat(document)).toEqual([
      { key: 'message-MESSAGE-a:0', speaker: 'character', name: '하루', text: '*고개를 든다* 왔어?', order: 300 },
      { key: 'message-MESSAGE-a:1', speaker: 'narration', name: undefined, text: '창밖에 비가 내린다.', order: 301 },
      { key: 'message-MESSAGE-b:0', speaker: 'user', name: '나', text: '응, 늦어서 미안', order: 400 },
    ]);
  });

  it('메시지 목록이 없으면 빈 배열', () => {
    document.body.innerHTML = '<div>로딩 중</div>';
    expect(readNormalChat(document)).toEqual([]);
  });
});

describe('textOf', () => {
  it('기울임을 *…*로, 문단을 줄바꿈으로 바꾼다', () => {
    document.body.innerHTML = '<div id="x"><p>첫 줄 <i>웃는다</i></p><p>둘째 줄</p></div>';
    expect(textOf(document.getElementById('x')!)).toBe('첫 줄 *웃는다*\n둘째 줄');
  });
});

describe('readVnLine', () => {
  it('화자 이름과 대사를 읽고, 스트리밍 중이면 settled=false', async () => {
    const { readVnLine } = await import('@/lib/reader/vn');
    document.body.innerHTML = `<div data-slot="vn-dialogue-box"><div data-slot="vn-speaker-name">아르헨</div><div data-slot="vn-dialogue-text" data-streaming="true"><em>미소 짓는다</em> 어서 와.</div></div>`;
    expect(readVnLine(document)).toMatchObject({ settled: false, message: { speaker: 'character', name: '아르헨', text: '*미소 짓는다* 어서 와.' } });
    document.querySelector('[data-slot="vn-dialogue-text"]')!.setAttribute('data-streaming', 'false');
    expect(readVnLine(document).settled).toBe(true);
  });

  it('이름이 없으면 해설', async () => {
    const { readVnLine } = await import('@/lib/reader/vn');
    document.body.innerHTML = `<div data-slot="vn-dialogue-box"><div data-slot="vn-dialogue-text">창밖에 비가 내린다.</div></div>`;
    expect(readVnLine(document).message?.speaker).toBe('narration');
  });
});
