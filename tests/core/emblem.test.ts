import { describe, expect, it } from 'vitest';
import { emblemSvg } from '@/lib/avatar/emblem';

const profile = { name: '거울 속 나', personality: ['호기심', '다정함'] };

describe('emblemSvg', () => {
  it('같은 입력이면 같은 그림', () => {
    expect(emblemSvg('LERS', profile)).toBe(emblemSvg('LERS', profile));
  });

  it('ZBTI가 다르면 색·틀·장식이 달라진다', () => {
    const a = emblemSvg('LERS', profile);
    const b = emblemSvg('FPTK', profile);
    expect(a).not.toBe(b);
    expect(a).toContain('#f472b6'); // E+S 색
    expect(b).toContain('#4f46e5'); // P+K 색
    expect(a).toContain('<path d="M64 14'); // L: 아치 틀
    expect(b).toContain('<ellipse'); // F: 타원 틀
  });

  it('이름의 특수문자를 이스케이프한다', () => {
    const svg = emblemSvg('FETS', { name: '<b>&"', personality: ['x'] });
    expect(svg).toContain('&lt;');
    expect(svg).not.toContain('<b>');
  });
});
