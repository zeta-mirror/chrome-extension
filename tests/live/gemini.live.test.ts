// 실제 Gemini 호출 검증 (chrome-extension#7). GEMINI_API_KEY가 있을 때만 실행한다.
// 입력은 합성 대화이며 실제 사용자 대화가 아니다. 키는 출력하지 않는다.
import { describe, expect, it } from 'vitest';
import type { CollectedChat } from '@/lib/contract/model';
import { buildAnalysisInput } from '@/lib/core/analysis';
import { GeminiProvider } from '@/lib/llm/gemini';
import { normalizeAnalysis } from '@/lib/llm/schemas';

const key = process.env.GEMINI_API_KEY;

const chat: CollectedChat = {
  id: 'synthetic-1', mode: 'chat', roomId: 'x', title: '비 오는 서점', status: 'stopped', charCount: 0, createdAt: '', updatedAt: '',
  messages: [
    { key: 'a1', speaker: 'narration', text: '비가 그친 저녁, 오래된 서점 앞.' },
    { key: 'a2', speaker: 'character', name: '점원', text: '찾으시는 책이 있나요?' },
    { key: 'a3', speaker: 'user', name: '나', text: '*젖은 우산을 접으며 문을 연다* 혹시 여기서 일하는 사람이 너야? 오늘 밤 이 서점에서 뭔가 일이 생길 것 같은데.' },
    { key: 'a4', speaker: 'character', name: '점원', text: '무슨 말씀이세요? 평범한 서점인데요.' },
    { key: 'a5', speaker: 'user', name: '나', text: '*씩 웃으며 카운터에 기댄다* 평범한 서점이 자정에 불을 켜 두진 않잖아. 같이 비밀 서가 찾으러 갈래?' },
    { key: 'a6', speaker: 'character', name: '점원', text: '…따라오세요.' },
    { key: 'a7', speaker: 'user', name: '나', text: '*앞장서서 가장 안쪽 책장을 밀어 본다* 역시! 문이 숨겨져 있었네. 무서우면 내 뒤에 있어.' },
  ],
};

describe.skipIf(!key)('Gemini live', () => {
  it('합성 대화로 ZBTI 분석 결과가 스키마를 통과한다', async () => {
    const provider = new GeminiProvider(key!);
    const input = buildAnalysisInput([chat]);
    const started = Date.now();
    const out = await provider.analyze(input);
    const result = normalizeAnalysis(out.raw, input);
    console.info('[live] modelVersion=%s elapsedMs=%d code=%s title=%s evidence=%d avatar=%s memories=%s room=%s',
      out.modelVersion, Date.now() - started, result.zbti.code, result.zbti.title, result.evidence.length, result.avatar.name, result.memories.map((m) => m.emoji + m.name).join(' | '), `${result.room.theme} (${result.room.reason})`);
    expect(result.zbti.code).toMatch(/^[LF][EP][RT][SK]$/);
    expect(result.avatar.personality.length).toBeGreaterThan(0);
  }, 90_000);

  it('아바타 설정으로 Mirror Chat 응답을 만든다', async () => {
    const provider = new GeminiProvider(key!);
    const started = Date.now();
    const text = await provider.reply({
      avatar: { name: '한밤의 탐험가', personality: ['대담함', '장난기'], tone: '반말, 자신감 있게, *행동* 묘사를 섞는다' },
      history: [],
      text: '안녕, 너는 누구야?',
    });
    console.info('[live] reply elapsedMs=%d length=%d', Date.now() - started, text.length);
    expect(text.length).toBeGreaterThan(0);
  }, 90_000);
});
