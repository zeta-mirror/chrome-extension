import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

// WxtVitest: 테스트에서 browser API와 WXT 자동 import를 쓸 수 있게 한다.
export default defineConfig({
  plugins: [WxtVitest()],
});
