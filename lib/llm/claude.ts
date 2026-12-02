// Claude 어댑터 (대안, llm-decision.md 2장). 사용자 키로 service worker에서 직접 호출한다.
// 실제 호출은 크레딧 충전 전이라 미검증이다 (chrome-extension#7).
import Anthropic from '@anthropic-ai/sdk';
import { AppFailure } from '@/lib/core/errors';
import { ANALYSIS_SYSTEM, mirrorSystem, renderAnalysisInput } from './prompts';
import type { AnalysisInput, AnalysisOutput, LlmProvider, MirrorReplyInput } from './provider';
import { GEMINI_ANALYSIS_SCHEMA } from './schemas';

export const CLAUDE_MODEL = 'claude-opus-5-5';

export class ClaudeProvider implements LlmProvider {
  readonly id = 'claude' as const;
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });
  }

  async analyze(input: AnalysisInput): Promise<AnalysisOutput> {
    const response = await this.guard(() =>
      this.client.beta.messages.create({
        model: CLAUDE_MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: ANALYSIS_SYSTEM,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: toJsonSchema(GEMINI_ANALYSIS_SCHEMA) } },
        messages: [{ role: 'user', content: renderAnalysisInput(input) }],
      }),
    );
    if (response.stop_reason === 'refusal') throw new AppFailure('LLM_REFUSED');
    const text = response.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    try {
      return { model: CLAUDE_MODEL, modelVersion: response.model, raw: JSON.parse(text) };
    } catch {
      throw new AppFailure('LLM_BAD_RESPONSE');
    }
  }

  async reply(input: MirrorReplyInput): Promise<string> {
    const response = await this.guard(() =>
      this.client.beta.messages.create({
        model: CLAUDE_MODEL,
        max_tokens: 2048,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: mirrorSystem(input.avatar),
        output_config: { effort: 'low' },
        messages: [
          ...input.history.map((t) => ({ role: t.role === 'user' ? ('user' as const) : ('assistant' as const), content: t.text })),
          { role: 'user' as const, content: input.text },
        ],
      }),
    );
    if (response.stop_reason === 'refusal') throw new AppFailure('LLM_REFUSED');
    const text = response.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
    if (!text) throw new AppFailure('LLM_BAD_RESPONSE');
    return text;
  }

  private async guard<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) throw new AppFailure('LLM_AUTH');
      if (error instanceof Anthropic.RateLimitError) throw new AppFailure('LLM_RATE_LIMIT');
      if (error instanceof Anthropic.APIError) throw new AppFailure('LLM_UNAVAILABLE');
      throw new AppFailure('LLM_UNAVAILABLE');
    }
  }
}

/** Gemini 스키마(OBJECT/STRING 대문자)를 JSON Schema로 바꾼다. */
function toJsonSchema(schema: unknown): Record<string, unknown> {
  if (Array.isArray(schema)) return schema.map(toJsonSchema) as unknown as Record<string, unknown>;
  if (!schema || typeof schema !== 'object') return schema as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === 'type' && typeof v === 'string') out[k] = v.toLowerCase();
    else if (k === 'properties' && v && typeof v === 'object') {
      out[k] = Object.fromEntries(Object.entries(v).map(([pk, pv]) => [pk, toJsonSchema(pv)]));
    } else out[k] = toJsonSchema(v);
  }
  if (out.type === 'object') out.additionalProperties = false;
  return out;
}
