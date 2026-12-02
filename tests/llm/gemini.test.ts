import { describe, expect, it } from 'vitest';
import { GeminiProvider, mapHttpError } from '@/lib/llm/gemini';
import type { AnalysisInput } from '@/lib/llm/provider';

const input: AnalysisInput = { chats: [{ chatId: 'c1', title: '테스트', lines: [{ speaker: 'user', key: 'k1', text: '안녕' }] }] };

function fakeFetch(status: number, body: unknown, capture?: { headers?: Headers | Record<string, string>; body?: string }) {
  return (async (_url: string, init?: RequestInit) => {
    if (capture) {
      capture.headers = init?.headers as Record<string, string>;
      capture.body = init?.body as string;
    }
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}

describe('GeminiProvider', () => {
  it('JSON 응답을 파싱하고 키는 헤더로만 보낸다', async () => {
    const capture: { headers?: Record<string, string>; body?: string } = {};
    const provider = new GeminiProvider('test-key', fakeFetch(200, {
      modelVersion: 'gemini-x',
      candidates: [{ content: { parts: [{ text: '{"a":1}' }] }, finishReason: 'STOP' }],
    }, capture as never));
    const out = await provider.analyze(input);
    expect(out).toEqual({ model: 'gemini-2.5-flash', modelVersion: 'gemini-x', raw: { a: 1 } });
    expect(capture.headers?.['x-goog-api-key']).toBe('test-key');
    expect(capture.body).not.toContain('test-key');
  });

  it('안전 차단은 LLM_REFUSED', async () => {
    const provider = new GeminiProvider('k', fakeFetch(200, { candidates: [{ finishReason: 'SAFETY' }] }));
    await expect(provider.reply({ avatar: { name: 'a', personality: ['b'], tone: 'c' }, history: [], text: 'hi' })).rejects.toMatchObject({ code: 'LLM_REFUSED' });
  });

  it('JSON이 아니면 LLM_BAD_RESPONSE', async () => {
    const provider = new GeminiProvider('k', fakeFetch(200, { candidates: [{ content: { parts: [{ text: 'not json' }] } }] }));
    await expect(provider.analyze(input)).rejects.toMatchObject({ code: 'LLM_BAD_RESPONSE' });
  });

  it('네트워크 실패는 LLM_UNAVAILABLE', async () => {
    const provider = new GeminiProvider('k', (async () => { throw new TypeError('network'); }) as unknown as typeof fetch);
    await expect(provider.analyze(input)).rejects.toMatchObject({ code: 'LLM_UNAVAILABLE' });
  });
});

describe('mapHttpError', () => {
  it.each([
    [401, {}, 'LLM_AUTH'],
    [400, { details: [{ reason: 'API_KEY_INVALID' }] }, 'LLM_AUTH'],
    [429, {}, 'LLM_RATE_LIMIT'],
    [503, {}, 'LLM_UNAVAILABLE'],
    [400, { status: 'INVALID_ARGUMENT' }, 'LLM_BAD_RESPONSE'],
  ])('%i → %s', (status, error, code) => {
    expect(mapHttpError(status, error)).toBe(code);
  });
});
