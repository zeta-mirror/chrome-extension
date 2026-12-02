// background 요청 처리 (message-contract.md 2장). #10: chats, settings, consent, data.
// analysis, avatar, mirror는 #13, #15, #16에서 채운다.
import type { RequestPayload, RequestType, ResponseData } from '@/lib/contract/messages';
import type { ChatSummary, CollectedChat, ProviderId, Settings, SettingsView, StoredDataSummary } from '@/lib/contract/model';
import { AVATAR_IMAGE_MAX_LENGTH, COLLECT_CHAR_LIMIT, ROOM_THEMES } from '@/lib/contract/model';
import { buildHouse, layoutError } from '@/lib/house/catalog';
import type { HouseState } from '@/lib/contract/model';
import { buildPreview, runAnalysis, validateAvatar } from './analysis';
import { AppFailure } from './errors';
import { sendMirrorMessage, startSession } from './mirror';
import { read, update, write } from './store';
import { parseZetaChatUrl } from './zeta-url';

/** 테스트에서 바꿔 끼울 수 있는 브라우저 의존성 */
export interface HandlerDeps {
  /** reachable=false: 탭에 제타 페이지 스크립트가 없음 (제타가 아니거나, 설치·업데이트 후 새로고침 전) */
  getTabInfo(tabId: number): Promise<{ url?: string; title?: string; reachable?: boolean }>;
  sendToTab(tabId: number, message: unknown): Promise<void>;
  now(): string;
  newId(): string;
}

export const browserDeps: HandlerDeps = {
  async getTabInfo(tabId) {
    // tabs 권한 없이: 제타 페이지(top frame)의 content script에게 주소와 제목을 묻는다.
    try {
      const info = (await browser.tabs.sendMessage(tabId, { type: 'zeta/location' }, { frameId: 0 })) as { url?: unknown; title?: unknown };
      return { url: typeof info?.url === 'string' ? info.url : undefined, title: typeof info?.title === 'string' ? info.title : undefined, reachable: true };
    } catch {
      return { reachable: false }; // 제타 페이지가 아니거나, 확장 프로그램 설치·업데이트 뒤 탭을 새로고침하지 않았다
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

/** 탭 제목 "[GL] 강이현 - 제타"에서 채팅 제목만 남긴다 */
export function chatTitle(tabTitle?: string): string {
  const title = (tabTitle ?? '').replace(/\s*[-|]\s*제타\s*$/, '').trim().slice(0, 60);
  return title === '제타' ? '' : title; // 비주얼 노벨 탭은 제목이 "제타"뿐이다
}

function totalChars(chats: CollectedChat[]): number {
  return chats.reduce((sum, chat) => sum + chat.charCount, 0);
}

type Handler<T extends RequestType> = (payload: RequestPayload<T>, deps: HandlerDeps) => Promise<ResponseData<T>>;
type HandlerMap = { [T in RequestType]: Handler<T> };

/** 1.1.0의 3×3 방(slots)이 저장돼 있으면 같은 추억 소품으로 서재 기본 배치를 만든다 */
async function loadHouse(): Promise<HouseState | null> {
  const house = await read('house');
  if (!house || Array.isArray((house as Partial<HouseState>).objects)) return house;
  const next = buildHouse(house.items ?? [], 'library', '', house.updatedAt);
  await write('house', next);
  return next;
}

export const handlers: HandlerMap = {
  'chats/list': async () => (await read('chats')).map(toSummary),

  'chats/addCurrent': async ({ tabId }, deps) => {
    const info = await deps.getTabInfo(tabId);
    if (info.reachable === false) {
      throw new AppFailure('NOT_ZETA_CHAT', '제타 채팅 탭을 새로고침한 뒤 다시 눌러 주세요. (확장 프로그램을 설치·업데이트한 직후에는 새로고침이 필요해요)');
    }
    const location = parseZetaChatUrl(info.url);
    if (!location) throw new AppFailure('NOT_ZETA_CHAT', '제타에서 채팅방을 연 상태에서 눌러 주세요. (채팅 목록 화면에서는 담을 수 없어요)');

    const chats = await read('chats');
    if (totalChars(chats) >= COLLECT_CHAR_LIMIT) throw new AppFailure('LIMIT_REACHED');

    const now = deps.now();
    let chat = chats.find((c) => c.roomId === location.roomId);
    if (chat) {
      chat.status = 'collecting';
      chat.title ||= chatTitle(info.title);
      chat.updatedAt = now;
    } else {
      chat = {
        id: deps.newId(),
        mode: location.mode,
        roomId: location.roomId,
        title: chatTitle(info.title),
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
    const [chats, analysis, avatar, mirror, house] = await Promise.all([read('chats'), read('analysis'), read('avatar'), read('mirror'), read('house')]);
    return {
      chats: chats.map(toSummary),
      hasAnalysis: analysis !== null,
      hasAvatar: avatar !== null,
      mirrorTurnCount: mirror?.turns.length ?? 0,
      houseItemCount: house?.items.length ?? 0,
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
    if (target === 'all' || target === 'house') await write('house', null);
    return null;
  },

  'analysis/preview': async () => buildPreview(await read('chats'), await read('settings')),

  'analysis/run': async (_payload, deps) => {
    const { result, avatar, house } = await runAnalysis(await read('chats'), await read('settings'), deps);
    await write('analysis', result);
    await write('avatar', avatar);
    await write('house', house);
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
  'avatar/setImage': async ({ image }, deps) => {
    const avatar = await read('avatar');
    if (!avatar) throw new AppFailure('NO_AVATAR');
    if (image !== null && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > AVATAR_IMAGE_MAX_LENGTH)) {
      throw new AppFailure('INVALID_INPUT', '사진은 PNG·JPG·WebP 이미지만, 작게 줄여서 올릴 수 있어요.');
    }
    const { image: _old, ...rest } = avatar;
    const next = image ? { ...rest, image, updatedAt: deps.now() } : { ...rest, updatedAt: deps.now() };
    await write('avatar', next);
    return next;
  },

  'house/get': async () => loadHouse(),

  'house/save': async ({ objects, avatar }, deps) => {
    const house = await loadHouse();
    if (!house) throw new AppFailure('NO_AVATAR', '먼저 ZBTI 분석을 받아 주세요.');
    const problem = layoutError(objects, avatar, house.items);
    if (problem) throw new AppFailure('INVALID_INPUT', problem);
    const next = { ...house, objects: objects.map(({ id, kind, ref, x, y }) => ({ id, kind, ref, x, y })), avatar: { x: avatar.x, y: avatar.y }, updatedAt: deps.now() };
    await write('house', next);
    return next;
  },

  'house/reset': async ({ theme }, deps) => {
    const house = await loadHouse();
    if (!house) throw new AppFailure('NO_AVATAR', '먼저 ZBTI 분석을 받아 주세요.');
    if (!(ROOM_THEMES as readonly string[]).includes(theme)) throw new AppFailure('INVALID_INPUT', '없는 테마예요.');
    const next = buildHouse(house.items, house.recommended, house.themeReason, deps.now(), theme);
    await write('house', next);
    return next;
  },

  'mirror/start': async () => {
    const session = startSession(await read('avatar'), await read('settings'), await read('mirror'));
    await write('mirror', session);
    return session;
  },

  'mirror/send': async ({ text }, deps) => {
    const { session, reply } = await sendMirrorMessage(text, await read('avatar'), await read('settings'), await read('mirror'), deps.now);
    await write('mirror', session);
    return reply;
  },
};

/** 상한 도달 시 수집 중인 모든 리더를 멈춘다 */
export async function stopAllReaders(deps: HandlerDeps = browserDeps): Promise<void> {
  const chats = await read('chats');
  let changed = false;
  for (const chat of chats) {
    if (chat.status === 'collecting') {
      chat.status = 'limit';
      changed = true;
    }
  }
  if (changed) await write('chats', chats);
  for (const chatId of [...collectingTabs.keys()]) await stopReader(chatId, deps);
}

async function stopReader(chatId: string, deps: HandlerDeps): Promise<void> {
  const tabId = collectingTabs.get(chatId);
  if (tabId === undefined) return;
  collectingTabs.delete(chatId);
  await deps.sendToTab(tabId, { type: 'reader/stop', payload: { chatId } });
}
