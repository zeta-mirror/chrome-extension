// 제타 탭 주소에서 채팅 종류와 채팅방 ID를 얻는다 (chat-reader-poc.md 2.1).
import type { ChatMode } from '@/lib/contract/model';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const ROOM = new RegExp(`^/[a-z]{2}(?:-[A-Za-z]{2})?/rooms/(${UUID})/?$`);
const VN_ROOM = new RegExp(`^/[a-z]{2}(?:-[A-Za-z]{2})?/vn/rooms/(${UUID})/?$`);

export interface ZetaChatLocation {
  mode: ChatMode;
  roomId: string;
}

export function parseZetaChatUrl(rawUrl: string | undefined): ZetaChatLocation | null {
  if (!rawUrl) return null;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;

  if (url.hostname === 'zeta-ai.io') {
    const room = url.pathname.match(ROOM);
    if (room?.[1]) return { mode: 'chat', roomId: room[1] };
    // 비주얼 노벨: /ko/zeta-labs?to=/ko/vn/rooms/<uuid>
    if (/^\/[a-z]{2}(?:-[A-Za-z]{2})?\/zeta-labs\/?$/.test(url.pathname)) {
      const vn = (url.searchParams.get('to') ?? '').match(VN_ROOM);
      if (vn?.[1]) return { mode: 'vn', roomId: vn[1] };
    }
  }
  if (url.hostname === 'labs.zeta-ai.io') {
    const vn = url.pathname.match(VN_ROOM);
    if (vn?.[1]) return { mode: 'vn', roomId: vn[1] };
  }
  return null;
}
