import { afterEach, describe, expect, it } from 'vitest';
import { assertAllowed, getProvider, needsConsent } from '@/lib/core/gateway';
import { MockProvider } from '@/lib/llm/mock';

afterEach(() => {
  MockProvider.failNext = null;
});

describe('Consent Gate', () => {
  it('mock은 키·동의 없이 허용한다', () => {
    expect(() => assertAllowed({ provider: 'mock', consent: null })).not.toThrow();
    expect(getProvider({ provider: 'mock', consent: null }).id).toBe('mock');
  });

  it('키가 없으면 NO_API_KEY', () => {
    expect(() => assertAllowed({ provider: 'gemini', consent: null })).toThrowError(expect.objectContaining({ code: 'NO_API_KEY' }));
  });

  it('동의가 없거나 다른 제공자에 대한 동의면 CONSENT_REQUIRED', () => {
    expect(() => assertAllowed({ provider: 'gemini', apiKey: 'k', consent: null })).toThrowError(expect.objectContaining({ code: 'CONSENT_REQUIRED' }));
    const s = { provider: 'gemini' as const, apiKey: 'k', consent: { provider: 'claude' as const, givenAt: '' } };
    expect(needsConsent(s)).toBe(true);
    expect(() => assertAllowed(s)).toThrowError(expect.objectContaining({ code: 'CONSENT_REQUIRED' }));
  });

  it('키와 동의가 있으면 제공자 어댑터를 돌려준다', () => {
    const provider = getProvider({ provider: 'gemini', apiKey: 'k', consent: { provider: 'gemini', givenAt: '' } });
    expect(provider.id).toBe('gemini');
  });
});

describe('MockProvider', () => {
  it('지정한 오류를 한 번 낸다', async () => {
    MockProvider.failNext = 'LLM_RATE_LIMIT';
    const mock = new MockProvider(0);
    await expect(mock.reply({ avatar: { name: 'a', personality: ['b'], tone: 'c' }, history: [], text: 'x' })).rejects.toMatchObject({ code: 'LLM_RATE_LIMIT' });
    await expect(mock.reply({ avatar: { name: 'a', personality: ['b'], tone: 'c' }, history: [], text: 'x' })).resolves.toContain('모의 모드');
  });
});
