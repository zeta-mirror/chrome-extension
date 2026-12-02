// background 요청 처리 (message-contract.md 2장). #10: chats, settings, consent, data.
// analysis, avatar, mirror는 #13, #15, #16에서 채운다.
import type { RequestPayload, RequestType, ResponseData } from '@/lib/contract/messages';
import type { ChatSummary, CollectedChat, ProviderId, Settings, SettingsView, StoredDataSummary } from '@/lib/contract/model';
import { COLLECT_CHAR_LIMIT } from '@/lib/contract/model';
import { buildPreview, runAnalysis, validateAvatar } from './analysis';
import { AppFailure } from './errors';
import { read, update, write } from './store';
import { parseZetaChatUrl } from './zeta-url';

/** 테스트에서 바꿔 끼울 수 있는 브라우저 의존성 */
export interface HandlerDeps {
  getTabUrl(tabId: number): Promise<string | undefined>;
  sendToTab(tabId: number, message: unknown): Promise<void>;
  now(): string;
  newId(): string;
}

export const browserDeps: HandlerDeps = {
  async getTabUrl(tabId) {
    try {
      return (await browser.tabs.get(tabId)).url;
    } catch {
      return undefined;
    }
  },
  async sendToTab(tabId, message) {
    // 탭의 모든 프레임(채팅 iframe 포함)에 보낸다. 받을 리더가 없으면 무시한다.
    await browser.tabs.sendMessage(tabId, message).catch(() => undefined);
  },
  now: () => new Date().toISOString(),
  newId: () => crypto.randomUUID(),
};

/** 수집 중인 채팅이 열려 있는 탭 (메모리에만 둔다) */
const collectingTabs = new Map<string, number>();

export function toSummary(chat: CollectedChat): ChatSummary {
  const { messages, roomId: _roomId, ...rest } = chat;
  return { ...rest, messageCount: messages.length };
}

export function toSettingsView(settings: Settings): SettingsView {
  return {
    provider: settings.provider,
    hasApiKey: Boolean(settings.apiKey),
    maskedKey: settings.apiKey ? `${settings.apiKey.slice(0, 4)}••••` : undefined,
    consent: settings.consent,
  };
}

function totalChars(chats: CollectedChat[]): number {
  return chats.reduce((sum, chat) => sum + chat.charCount, 0);
}

type Handler<T extends RequestType> = (payload: RequestPayload<T>, deps: HandlerDeps) => Promise<ResponseData<T>>;
type HandlerMap = { [T in RequestType]: Handler<T> };

const notReady = async (): Promise<never> => {
  throw new AppFailure('UNKNOWN', '아직 준비 중인 기능이에요.');
};

export const handlers: HandlerMap = {
  'chats/list': async () => (await read('chats')).map(toSummary),

  'chats/addCurrent': async ({ tabId }, deps) => {
    const location = parseZetaChatUrl(await deps.getTabUrl(tabId));
    if (!location) throw new AppFailure('NOT_ZETA_CHAT');

    const chats = await read('chats');
    if (totalChars(chats) >= COLLECT_CHAR_LIMIT) throw new AppFailure('LIMIT_REACHED');

    const now = deps.now();
    let chat = chats.find((c) => c.roomId === location.roomId);
    if (chat) {
      chat.status = 'collecting';
      chat.updatedAt = now;
    } else {
      chat = {
        id: deps.newId(),
        mode: location.mode,
        roomId: location.roomId,
        title: '',
        status: 'collecting',
        messages: [],
        charCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      chats.push(chat);
    }
    await write('chats', chats);
    collectingTabs.set(chat.id, tabId);
    await deps.sendToTab(tabId, { type: 'reader/start', payload: { chatId: chat.id } });
    return toSummary(chat);
  },

  'chats/stop': async ({ chatId }, deps) => {
    const chats = await read('chats');
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) throw new AppFailure('INVALID_INPUT', '담긴 채팅을 찾지 못했어요.');
    if (chat.status === 'collecting') chat.status = 'stopped';
    chat.updatedAt = deps.now();
    await write('chats', chats);
    await stopReader(chatId, deps);
    return toSummary(chat);
  },

  'chats/remove': async ({ chatId }, deps) => {
    await update('chats', (chats) => chats.filter((c) => c.id !== chatId));
    await stopReader(chatId, deps);
    return null;
  },

  'settings/get': async () => toSettingsView(await read('settings')),

  'settings/saveApiKey': async ({ provider, apiKey }) => {
    const key = apiKey.trim();
    if (!key) throw new AppFailure('INVALID_INPUT', 'API 키를 입력해 주세요.');
    const settings = await update('settings', (s) => ({ ...s, provider, apiKey: key }));
    return toSettingsView(settings);
  },

  'settings/deleteApiKey': async () => {
    const settings = await update('settings', ({ apiKey: _apiKey, ...rest }) => ({ ...rest, provider: 'mock' as ProviderId }));
    return toSettingsView(settings);
  },

  'consent/give': async ({ provider }, deps) => {
    const settings = await update('settings', (s) => ({ ...s, consent: { provider, givenAt: deps.now() } }));
    return settings.consent!;
  },

  'consent/revoke': async () => {
    await update('settings', (s) => ({ ...s, consent: null }));
    return null;
  },

  'data/list': async (): Promise<StoredDataSummary> => {
    const [chats, analysis, avatar, mirror] = await Promise.all([read('chats'), read('analysis'), read('avatar'), read('mirror')]);
    return {
      chats: chats.map(toSummary),
      hasAnalysis: analysis !== null,
      hasAvatar: avatar !== null,
      mirrorTurnCount: mirror?.turns.length ?? 0,
    };
  },

  'data/delete': async ({ target }, deps) => {
    if (typeof target === 'object') {
      await update('chats', (chats) => chats.filter((c) => c.id !== target.chatId));
      await stopReader(target.chatId, deps);
      return null;
    }
    if (target === 'all' || target === 'chats') {
      for (const chatId of [...collectingTabs.keys()]) await stopReader(chatId, deps);
      await write('chats', []);
    }
    if (target === 'all' || target === 'analysis') await write('analysis', null);
    if (target === 'all' || target === 'avatar') await write('avatar', null);
    if (target === 'all' || target === 'mirror') await write('mirror', null);
    return null;
  },

  'analysis/preview': async () => buildPreview(await read('chats'), await read('settings')),

  'analysis/run': async (_payload, deps) => {
    const { result, avatar } = await runAnalysis(await read('chats'), await read('settings'), deps);
    await write('analysis', result);
    await write('avatar', avatar);
    await write('mirror', null); // 새 아바타로 대화를 새로 시작한다
    return result;
  },

  'analysis/latest': async () => read('analysis'),

  'avatar/get': async () => read('avatar'),

  'avatar/save': async ({ profile }, deps) => {
    const avatar = await read('avatar');
    if (!avatar) throw new AppFailure('NO_AVATAR');
    const next = { ...avatar, current: validateAvatar(profile), updatedAt: deps.now() };
    await write('avatar', next);
    return next;
  },
  'mirror/start': notReady,
  'mirror/send': notReady,
};

async function stopReader(chatId: string, deps: HandlerDeps): Promise<void> {
  const tabId = collectingTabs.get(chatId);
  if (tabId === undefined) return;
  collectingTabs.delete(chatId);
  await deps.sendToTab(tabId, { type: 'reader/stop', payload: { chatId } });
}
