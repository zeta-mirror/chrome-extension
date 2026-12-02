// 개발 빌드 전용 시험 통로 (wxt build --mode development). 배포 빌드에는 포함되지 않는다.
// 자동 시험에서 제타 탭의 "담기"를 실행하고, 수집 결과를 텍스트 없이 요약해 돌려준다.
import { handlers, browserDeps, toSummary } from './handlers';
import { read } from './store';

export const DEV_BRIDGE_ENABLED = import.meta.env.MODE === 'development';

export async function handleDevMessage(type: string, tabId: number): Promise<unknown> {
  if (type === 'dev/addCurrent') return handlers['chats/addCurrent']({ tabId }, browserDeps);
  if (type === 'dev/stopAll') {
    for (const c of await read('chats')) if (c.status === 'collecting') await handlers['chats/stop']({ chatId: c.id }, browserDeps);
    return null;
  }
  if (type === 'dev/summary') {
    const chats = await read('chats');
    const debug = (await browser.storage.local.get('zm:debug'))['zm:debug'];
    return {
      chats: chats.map((c) => ({
        ...toSummary(c),
        speakers: c.messages.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.speaker]: (acc[m.speaker] ?? 0) + 1 }), {}),
        withName: c.messages.filter((m) => m.name).length,
        withAction: c.messages.filter((m) => /\*[^*]+\*/.test(m.text)).length,
        ordered: c.messages.every((m, i, all) => i === 0 || (m.order ?? 0) >= (all[i - 1]!.order ?? 0)),
        lengths: c.messages.slice(0, 12).map((m) => `${m.speaker[0]}${m.text.length}`),
      })),
      debug,
    };
  }
  return null;
}
