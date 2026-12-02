import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'ZETA MIRROR',
    description: '제타 대화로 플레이 성향(ZBTI)을 찾고, 나를 닮은 아바타와 대화합니다. 스캐터랩 공식 제품이 아닙니다.',
    // 최소 권한: 사이드 패널, 로컬 저장소. LLM API 호스트 권한은 docs#17 결정 후 추가한다.
    permissions: ['sidePanel', 'storage'],
    action: {},
  },
});
