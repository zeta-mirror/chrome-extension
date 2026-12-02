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
    expect(a).toContain('#f9a8d4'); // E+S 배경
    expect(b).toContain('#4f46e5'); // P+K 배경
    expect(a).toContain('L40 26'); // L: 뻗친 머리
    expect(b).toContain('Q70 36 64 44'); // F: 가지런한 앞머리
    expect(b).toContain('stroke="#2a1f1a" stroke-width="2"/><path d="M61 62'); // P: 안경
  });

  it('이름 글자를 얼굴에 쓰지 않는다 (캐릭터 얼굴)', () => {
    expect(emblemSvg('LERS', profile)).not.toContain('>거<');
  });

  it('이름의 특수문자를 이스케이프한다', () => {
    const svg = emblemSvg('FETS', { name: '<b>&"', personality: ['x'] });
    expect(svg).toContain('&lt;');
    expect(svg).not.toContain('<b>');
  });
});
