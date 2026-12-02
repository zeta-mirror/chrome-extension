// Gemini 어댑터 (llm-decision.md L1·L2). REST generateContent를 사용자 키로 직접 호출한다.
// 키는 x-goog-api-key 헤더로만 보내고, 로그·오류에 넣지 않는다.
import { AppFailure } from '@/lib/core/errors';
import { ANALYSIS_SYSTEM, mirrorSystem, renderAnalysisInput } from './prompts';
import type { AnalysisInput, AnalysisOutput, LlmProvider, MirrorReplyInput } from './provider';
import { GEMINI_ANALYSIS_SCHEMA } from './schemas';

export const GEMINI_MODEL = 'gemini-2.5-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 60_000;

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  modelVersion?: string;
  error?: { status?: string; message?: string; details?: unknown[] };
}

export class GeminiProvider implements LlmProvider {
  readonly id = 'gemini' as const;

  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = (...args) => fetch(...args),
  ) {}

  async analyze(input: AnalysisInput): Promise<AnalysisOutput> {
    const res = await this.call({
      systemInstruction: { parts: [{ text: ANALYSIS_SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: renderAnalysisInput(input) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: GEMINI_ANALYSIS_SCHEMA, temperature: 0.4 },
    });
    let raw: unknown;
    try {
      raw = JSON.parse(res.text);
    } catch {
      throw new AppFailure('LLM_BAD_RESPONSE');
    }
    return { model: GEMINI_MODEL, modelVersion: res.modelVersion, raw };
  }

  async reply(input: MirrorReplyInput): Promise<string> {
    const contents = [
      ...input.history.map((t) => ({ role: t.role === 'user' ? 'user' : 'model', parts: [{ text: t.text }] })),
      { role: 'user', parts: [{ text: input.text }] },
    ];
    const res = await this.call({
      systemInstruction: { parts: [{ text: mirrorSystem(input.avatar) }] },
      contents,
      generationConfig: { temperature: 0.9, maxOutputTokens: 1024 },
    });
    const text = res.text.trim();
    if (!text) throw new AppFailure('LLM_BAD_RESPONSE');
    return text;
  }

  private async call(body: unknown): Promise<{ text: string; modelVersion?: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let response: Response;
    try {
      response = await this.fetchImpl(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      throw new AppFailure('LLM_UNAVAILABLE');
    } finally {
      clearTimeout(timer);
    }

    const data = (await response.json().catch(() => ({}))) as GeminiResponse;
    if (!response.ok) throw new AppFailure(mapHttpError(response.status, data.error));

    if (data.promptFeedback?.blockReason) throw new AppFailure('LLM_REFUSED');
    const candidate = data.candidates?.[0];
    if (!candidate) throw new AppFailure('LLM_BAD_RESPONSE');
    if (candidate.finishReason && ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'].includes(candidate.finishReason)) {
      throw new AppFailure('LLM_REFUSED');
    }
    const text = (candidate.content?.parts ?? []).map((p) => p.text ?? '').join('');
    return { text, modelVersion: data.modelVersion };
  }
}

export function mapHttpError(status: number, error: unknown): 'LLM_AUTH' | 'LLM_RATE_LIMIT' | 'LLM_UNAVAILABLE' | 'LLM_BAD_RESPONSE' {
  if (status === 401 || status === 403) return 'LLM_AUTH';
  // 잘못된 키는 400 INVALID_ARGUMENT + reason API_KEY_INVALID로 온다
  if (status === 400 && JSON.stringify(error ?? {}).includes('API_KEY_INVALID')) return 'LLM_AUTH';
  if (status === 429) return 'LLM_RATE_LIMIT';
  if (status === 408 || status >= 500) return 'LLM_UNAVAILABLE';
  return 'LLM_BAD_RESPONSE';
}
