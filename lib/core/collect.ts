// 담기 중인 채팅에 화면에서 읽은 메시지를 합친다 (data-model.md 4장).
import type { CollectedChat, CollectedMessage, ChatMode } from '@/lib/contract/model';
import { COLLECT_CHAR_LIMIT, MESSAGE_CHAR_LIMIT } from '@/lib/contract/model';

export interface MergeResult {
  chats: CollectedChat[];
  chat: CollectedChat | null;
  added: number;
  limitReached: boolean;
}

export function mergeMessages(
  chats: CollectedChat[],
  chatId: string,
  source: { mode: ChatMode; title: string },
  incoming: CollectedMessage[],
  now: string,
): MergeResult {
  const chat = chats.find((c) => c.id === chatId);
  if (!chat || chat.status !== 'collecting') return { chats, chat: chat ?? null, added: 0, limitReached: false };

  if (source.title && !chat.title) chat.title = source.title.slice(0, 60);
  const others = chats.filter((c) => c.id !== chatId).reduce((sum, c) => sum + c.charCount, 0);
  const known = new Set(chat.messages.map((m) => m.key));
  let added = 0;
  let limitReached = false;

  for (const raw of incoming) {
    if (known.has(raw.key) || !raw.text.trim()) continue;
    const message: CollectedMessage = { ...raw, text: raw.text.slice(0, MESSAGE_CHAR_LIMIT) };
    if (others + chat.charCount + message.text.length > COLLECT_CHAR_LIMIT) {
      limitReached = true;
      break;
    }
    chat.messages.push(message);
    chat.charCount += message.text.length;
    known.add(message.key);
    added += 1;
  }

  // 화면 순서 정렬 (order가 있는 메시지끼리), 없는 메시지는 들어온 순서 유지
  if (chat.messages.every((m) => m.order !== undefined)) chat.messages.sort((a, b) => a.order! - b.order!);
  if (limitReached) chat.status = 'limit';
  if (added) delete chat.error;
  chat.updatedAt = now;
  return { chats, chat, added, limitReached };
}
