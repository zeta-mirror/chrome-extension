import { describe, expect, it } from 'vitest';
import { emblemSvg, spriteSvg } from '@/lib/avatar/emblem';

const profile = { name: '레오', personality: ['대담함'] };

describe('픽셀 아바타', () => {
  it('같은 입력이면 같은 그림이다', () => {
    expect(emblemSvg('LERS', profile)).toBe(emblemSvg('LERS', profile));
  });

  it('16유형이 모두 다른 그림이다', () => {
    const codes = ['L', 'F'].flatMap((a) => ['E', 'P'].flatMap((b) => ['R', 'T'].flatMap((c) => ['S', 'K'].map((d) => a + b + c + d))));
    expect(new Set(codes.map((c) => emblemSvg(c, profile))).size).toBe(16);
    expect(new Set(codes.map((c) => spriteSvg(c, profile))).size).toBeGreaterThanOrEqual(8);
  });

  it('32×32 픽셀 그림이며 이름 글자를 쓰지 않는다', () => {
    const svg = emblemSvg('LPTK', profile);
    expect(svg).toContain('viewBox="0 0 32 32"');
    expect(svg).toContain('crispEdges');
    expect(svg).not.toContain('<text');
  });

  it('이름의 특수문자를 이스케이프한다', () => {
    expect(emblemSvg('LERS', { name: '<b>&"', personality: [] })).toContain('&lt;b&gt;&amp;&quot;');
  });
});
