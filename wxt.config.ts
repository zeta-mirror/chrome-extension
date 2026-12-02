import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'ZETA MIRROR',
    description: '제타 대화로 플레이 성향(ZBTI)을 찾고, 나를 닮은 아바타와 대화합니다. 스캐터랩 공식 제품이 아닙니다.',
    // 최소 권한: 사이드 패널, 로컬 저장소, 사용자 키로 부르는 LLM API (docs llm-decision.md).
    permissions: ['sidePanel', 'storage'],
    host_permissions: ['https://generativelanguage.googleapis.com/*', 'https://api.anthropic.com/*'],
    action: {},
  },
});
