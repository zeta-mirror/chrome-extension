import { describe, expect, it } from 'vitest';
import { normalizeAnalysis } from '@/lib/llm/schemas';
import type { AnalysisInput } from '@/lib/llm/provider';

const input: AnalysisInput = {
  chats: [{ chatId: 'c1', title: 't', lines: [
    { speaker: 'context', key: 'k0', text: '캐릭터가 문을 연다' },
    { speaker: 'user', key: 'k1', text: '*문을 박차고 들어간다* 여기서 뭐 하는 거야?' },
  ] }],
};

const good = {
  zbti: {
    title: '무대를 여는 주연',
    summary: '요약',
    axes: [
      { axis: 'drive', pole: 'L', score: 120, reason: 'r' },
      { axis: 'focus', pole: 'p', score: 40, reason: 'r' },
      { axis: 'expression', pole: 'R', score: 80, reason: 'r' },
      { axis: 'attitude', pole: 'K', score: -5, reason: 'r' },
    ],
  },
  evidence: [
    { chatId: 'c1', messageKey: 'k1', quote: '여기서 뭐 하는 거야?', reason: '직접 질문' },
    { chatId: 'c1', messageKey: 'k0', quote: '캐릭터가 문을 연다', reason: '캐릭터 대사는 근거가 아님' },
    { chatId: 'c1', messageKey: 'k1', quote: '없는 문장', reason: '지어낸 인용' },
  ],
  avatar: { name: '거울', personality: ['대담함', '아주아주아주아주아주긴키워드입니다'], tone: '반말' },
};

describe('normalizeAnalysis', () => {
  it('코드를 축 순서로 만들고, 고른 극 쪽 점수(50~100)를 A극 기준(0~100)으로 바꾼다', () => {
    const out = normalizeAnalysis(good, input);
    expect(out.zbti.code).toBe('LPRK');
    // L 120→100, P 40→50→(B극)50, R 80→80, K -5→50→(B극)50
    expect(out.zbti.axes.map((a) => a.score)).toEqual([100, 50, 80, 50]);
  });

  it('B극을 뚜렷하게 고르면 점이 B쪽(A극 점수가 낮게)으로 간다', () => {
    const b = structuredClone(good);
    b.zbti.axes[1] = { axis: 'focus', pole: 'P', score: 85, reason: 'r' };
    expect(normalizeAnalysis(b, input).zbti.axes[1]!.score).toBe(15);
  });

  it('사용자 메시지에 실제로 있는 인용만 근거로 남긴다', () => {
    const out = normalizeAnalysis(good, input);
    expect(out.evidence).toEqual([{ chatId: 'c1', messageKey: 'k1', quote: '여기서 뭐 하는 거야?', reason: '직접 질문' }]);
  });

  it('아바타 키워드를 길이 제한에 맞춘다', () => {
    const out = normalizeAnalysis(good, input);
    expect(out.avatar.personality[1]).toHaveLength(12);
  });

  it('축 극이 틀리면 LLM_BAD_RESPONSE', () => {
    const bad = structuredClone(good);
    bad.zbti.axes[0]!.pole = 'X';
    expect(() => normalizeAnalysis(bad, input)).toThrowError(expect.objectContaining({ code: 'LLM_BAD_RESPONSE' }));
  });

  it('스키마가 맞지 않으면 LLM_BAD_RESPONSE', () => {
    expect(() => normalizeAnalysis({ zbti: {} }, input)).toThrowError(expect.objectContaining({ code: 'LLM_BAD_RESPONSE' }));
  });
});
