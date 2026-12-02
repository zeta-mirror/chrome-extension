import { describe, expect, it } from 'vitest';
import { parseZetaChatUrl } from '@/lib/core/zeta-url';

const ID = 'd211e2b1-2a1f-4707-8b34-7825b1d6f27a';

describe('parseZetaChatUrl', () => {
  it('일반 채팅 주소에서 roomId를 얻는다', () => {
    expect(parseZetaChatUrl(`https://zeta-ai.io/ko/rooms/${ID}`)).toEqual({ mode: 'chat', roomId: ID });
  });

  it('비주얼 노벨 주소(zeta-labs?to=)를 인식한다', () => {
    const url = `https://zeta-ai.io/ko/zeta-labs?to=${encodeURIComponent(`/ko/vn/rooms/${ID}`)}`;
    expect(parseZetaChatUrl(url)).toEqual({ mode: 'vn', roomId: ID });
  });

  it('labs 도메인의 비주얼 노벨 주소를 인식한다', () => {
    expect(parseZetaChatUrl(`https://labs.zeta-ai.io/ko/vn/rooms/${ID}`)).toEqual({ mode: 'vn', roomId: ID });
  });

  it.each([
    undefined,
    'not a url',
    'https://zeta-ai.io/ko/rooms',
    'https://zeta-ai.io/ko/my-page',
    `http://zeta-ai.io/ko/rooms/${ID}`,
    `https://evil.example/ko/rooms/${ID}`,
  ])('채팅 화면이 아니면 null: %s', (url) => {
    expect(parseZetaChatUrl(url)).toBeNull();
  });
});
