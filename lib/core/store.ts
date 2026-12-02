// chrome.storage.local 접근 계층 (data-model.md 1장). background에서만 쓴다.
import type { AnalysisResult, AvatarState, CollectedChat, HouseState, MirrorSession, Settings } from '@/lib/contract/model';
import { STORAGE_KEYS } from '@/lib/contract/model';
import { AppFailure } from './errors';

export interface StoreShape {
  chats: CollectedChat[];
  analysis: AnalysisResult | null;
  avatar: AvatarState | null;
  mirror: MirrorSession | null;
  house: HouseState | null;
  settings: Settings;
}

export type StoreKey = keyof StoreShape;

const DEFAULTS: StoreShape = {
  chats: [],
  analysis: null,
  avatar: null,
  mirror: null,
  house: null,
  settings: { provider: 'mock', consent: null },
};

export async function read<K extends StoreKey>(key: K): Promise<StoreShape[K]> {
  try {
    const storageKey = STORAGE_KEYS[key];
    const result = await browser.storage.local.get(storageKey);
    const value = result[storageKey] as StoreShape[K] | undefined;
    return value ?? structuredClone(DEFAULTS[key]);
  } catch {
    throw new AppFailure('STORAGE_FAILED');
  }
}

export async function write<K extends StoreKey>(key: K, value: StoreShape[K]): Promise<void> {
  try {
    await browser.storage.local.set({ [STORAGE_KEYS[key]]: value });
  } catch {
    throw new AppFailure('STORAGE_FAILED');
  }
}

export async function update<K extends StoreKey>(key: K, change: (current: StoreShape[K]) => StoreShape[K]): Promise<StoreShape[K]> {
  const next = change(await read(key));
  await write(key, next);
  return next;
}

/** content script가 storage.local(API 키 포함)에 접근하지 못하게 한다. 지원되지 않으면 조용히 넘어간다. */
export async function restrictToTrustedContexts(): Promise<boolean> {
  try {
    await browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    return true;
  } catch {
    return false;
  }
}
