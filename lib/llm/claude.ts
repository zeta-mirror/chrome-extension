// LLM Gateway PoC (zeta-mirror/docs#17).
// 사용자가 입력한 API 키로 Claude Messages API를 확장 프로그램에서 직접 호출한다 (BYOK, 결정 D1).
// 키는 로그·응답·오류 메시지에 넣지 않는다.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

export const CLAUDE_MODEL = 'claude-opus-5-5';

// 한국어 토큰 비율 측정용 합성 문장 (실제 사용자 대화가 아님).
const SAMPLE_KO =
  '비가 그친 저녁, 주인공은 오래된 서점 앞에서 걸음을 멈췄다. 문틈으로 새어 나오는 노란 불빛 아래에서 낯선 점원이 책장을 정리하고 있었다. ' +
  '"찾으시는 책이 있나요?" 점원이 물었다. 주인공은 잠시 망설이다가 어릴 적 읽었던 동화의 제목을 말했다. ' +
  '점원은 고개를 갸웃하더니 가장 안쪽 서가로 걸어갔다. 먼지 쌓인 상자를 열자 바랜 표지가 모습을 드러냈다. ' +
  '"이 책을 찾는 사람은 오랜만이네요." 점원은 웃으며 책을 건넸고, 주인공은 그 웃음이 어딘가 익숙하다고 느꼈다.';

const PingSchema = z.object({
  ok: z.boolean(),
  greeting: z.string(),
});

export type PingResult =
  | {
      ok: true;
      model: string;
      stopReason: string | null;
      parsed: z.infer<typeof PingSchema> | null;
      usage: { input: number; output: number };
      koSample: { chars: number; tokens: number; tokensPerChar: number };
      elapsedMs: number;
    }
  | { ok: false; error: string; status?: number };

export async function pingClaude(apiKey: string): Promise<PingResult> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });
  const started = Date.now();
  try {
    // 안전 분류기로 응답이 거절되면 서버가 다른 모델로 이어서 처리한다 (server-side fallback, beta).
    const response = await client.beta.messages.parse({
      model: CLAUDE_MODEL,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      max_tokens: 1024,
      output_config: { effort: 'low', format: betaZodOutputFormat(PingSchema) },
      messages: [{ role: 'user', content: '연결 확인입니다. ok를 true로, greeting에 한국어 인사 한 문장을 넣어 주세요.' }],
    });

    const count = await client.messages.countTokens({
      model: CLAUDE_MODEL,
      messages: [{ role: 'user', content: SAMPLE_KO }],
    });

    return {
      ok: true,
      model: response.model,
      stopReason: response.stop_reason,
      parsed: response.parsed_output ?? null,
      usage: { input: response.usage.input_tokens, output: response.usage.output_tokens },
      koSample: {
        chars: SAMPLE_KO.length,
        tokens: count.input_tokens,
        tokensPerChar: Number((count.input_tokens / SAMPLE_KO.length).toFixed(3)),
      },
      elapsedMs: Date.now() - started,
    };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return { ok: false, error: 'API 키가 올바르지 않습니다.', status: 401 };
    if (error instanceof Anthropic.PermissionDeniedError) return { ok: false, error: '이 키로 해당 모델을 쓸 권한이 없습니다.', status: 403 };
    if (error instanceof Anthropic.RateLimitError) return { ok: false, error: '요청 한도를 넘었습니다. 잠시 뒤 다시 시도하세요.', status: 429 };
    if (error instanceof Anthropic.APIError) return { ok: false, error: `API 오류 (${error.status ?? '네트워크'})`, status: error.status };
    return { ok: false, error: '알 수 없는 오류' };
  }
}
