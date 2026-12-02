// 채팅 iframe의 Chat Reader가 보낸 메시지를 처리한다.
import type { Notification, ReaderMessage } from '@/lib/contract/messages';
import { mergeMessages } from './collect';
import { stopAllReaders, toSummary } from './handlers';
import { read, write } from './store';

export async function handleReaderMessage(message: ReaderMessage, notify: (n: Notification) => void): Promise<void> {
  if (message?.type === 'reader/messages') {
    const { chatId, source, messages } = message.payload;
    const result = mergeMessages(await read('chats'), chatId, source, messages, new Date().toISOString());
    if (!result.chat || (!result.added && !result.limitReached)) return;
    await write('chats', result.chats);
    if (result.limitReached) await stopAllReaders();
    notify({ type: 'chats/updated', payload: toSummary(result.chat) });
    return;
  }
  if (message?.type === 'reader/error') {
    const chats = await read('chats');
    const chat = chats.find((c) => c.id === message.payload.chatId);
    if (!chat) return;
    chat.error = message.payload.code;
    await write('chats', chats);
    notify({ type: 'chats/updated', payload: toSummary(chat) });
    return;
  }
  if (message?.type === 'reader/debug') {
    // 개발 진단용 구조 요약 (텍스트 내용 없음). 최근 1개만 남긴다.
    await browser.storage.local.set({ 'zm:debug': { at: new Date().toISOString(), ...message.payload } });
  }
}
