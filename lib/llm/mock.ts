// mock 어댑터: 키 없이 화면과 흐름을 개발·시연한다 (llm-decision.md L8). 외부로 아무것도 보내지 않는다.
import { AppFailure } from '@/lib/core/errors';
import type { ErrorCode } from '@/lib/contract/messages';
import type { AnalysisInput, AnalysisOutput, LlmProvider, MirrorReplyInput } from './provider';

export const MOCK_MODEL = 'mock';

export class MockProvider implements LlmProvider {
  readonly id = 'mock' as const;
  /** 시험용: 다음 호출에서 낼 오류 */
  static failNext: ErrorCode | null = null;

  constructor(private readonly delayMs = 600) {}

  async analyze(input: AnalysisInput): Promise<AnalysisOutput> {
    await this.pause();
    const userLines = input.chats.flatMap((c) => c.lines.filter((l) => l.speaker === 'user').map((l) => ({ chatId: c.chatId, ...l })));
    const actionRatio = userLines.filter((l) => /\*[^*]+\*/.test(l.text)).length / Math.max(1, userLines.length);
    const avgLen = userLines.reduce((s, l) => s + l.text.length, 0) / Math.max(1, userLines.length);
    const r = actionRatio >= 0.3 ? 'R' : 'T';
    const l = avgLen >= 40 ? 'L' : 'F';
    const raw = {
      zbti: {
        title: '모의 분석 결과',
        summary: `모의 모드 결과예요. 실제 AI가 아니라 담긴 사용자 메시지 ${userLines.length}개의 길이와 행동 묘사 비율로 만든 예시입니다.`,
        axes: [
          { axis: 'drive', pole: l, score: 68, reason: `메시지 평균 길이 ${Math.round(avgLen)}자 기준 예시` },
          { axis: 'focus', pole: 'E', score: 60, reason: '모의 모드 고정값' },
          { axis: 'expression', pole: r, score: 70, reason: `행동 묘사 비율 ${Math.round(actionRatio * 100)}% 기준 예시` },
          { axis: 'attitude', pole: 'S', score: 62, reason: '모의 모드 고정값' },
        ],
      },
      evidence: userLines.slice(0, 3).map((line) => ({
        chatId: line.chatId,
        messageKey: line.key,
        quote: line.text.slice(0, 60),
        reason: '모의 모드 예시 근거',
      })),
      memories: userLines.slice(0, 4).map((line, i) => ({
        emoji: ['🕯️', '🗝️', '🌧️', '📜'][i]!,
        name: `추억 조각 ${i + 1}`,
        description: '모의 모드 예시 아이템',
        chatId: line.chatId,
        messageKey: line.key,
        quote: line.text.slice(0, 40),
      })),
      room: { theme: 'library', reason: '모의 모드 예시 테마' },
      avatar: {
        name: '거울 속 나',
        personality: ['호기심', '다정함', '즉흥적'],
        tone: '편하게 반말로 말하고, 가끔 *웃으며* 같은 행동 묘사를 섞는다.',
        relationship: '오늘 처음 마주친 또 다른 나',
        setting: '제타의 이야기들이 모이는 거울의 방',
      },
    };
    return { model: MOCK_MODEL, raw };
  }

  async reply(input: MirrorReplyInput): Promise<string> {
    await this.pause();
    return `*${input.avatar.name}가 고개를 기울인다* "${input.text.slice(0, 40)}"라니, 역시 나답네. (모의 모드 응답)`;
  }

  private async pause() {
    if (this.delayMs) await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    const code = MockProvider.failNext;
    if (code) {
      MockProvider.failNext = null;
      throw new AppFailure(code);
    }
  }
}
