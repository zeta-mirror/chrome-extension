// Consent Gate + LLM Gateway (개념 아키텍처 D5). 외부로 나가는 요청은 여기서만 만든다.
import type { ProviderId, Settings } from '@/lib/contract/model';
import { ClaudeProvider } from '@/lib/llm/claude';
import { GeminiProvider } from '@/lib/llm/gemini';
import { MockProvider } from '@/lib/llm/mock';
import type { LlmProvider } from '@/lib/llm/provider';
import { AppFailure } from './errors';

/** 외부 전송을 허용해도 되는지 확인한다. mock은 외부로 보내지 않으므로 동의가 필요 없다. */
export function assertAllowed(settings: Settings): void {
  if (settings.provider === 'mock') return;
  if (!settings.apiKey) throw new AppFailure('NO_API_KEY');
  if (!settings.consent || settings.consent.provider !== settings.provider) throw new AppFailure('CONSENT_REQUIRED');
}

export function needsConsent(settings: Settings): boolean {
  return settings.provider !== 'mock' && (!settings.consent || settings.consent.provider !== settings.provider);
}

/** 테스트에서 바꿔 끼울 수 있다 */
export let providerFactory = (settings: Settings): LlmProvider => {
  switch (settings.provider) {
    case 'gemini':
      return new GeminiProvider(settings.apiKey!);
    case 'claude':
      return new ClaudeProvider(settings.apiKey!);
    default:
      return new MockProvider();
  }
};

export function setProviderFactory(factory: (settings: Settings) => LlmProvider): void {
  providerFactory = factory;
}

export function getProvider(settings: Settings): LlmProvider {
  assertAllowed(settings);
  return providerFactory(settings);
}

export const PROVIDER_LABEL: Record<ProviderId, string> = {
  gemini: 'Google Gemini API',
  claude: 'Anthropic Claude API',
  mock: '모의 모드 (외부 전송 없음)',
};
