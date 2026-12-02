// 공통 메시지 계약. 기준 문서: zeta-mirror/docs 02-elaboration/message-contract.md
// frontend(Side Panel UI)와 core(background, content script)는 이 메시지로만 대화한다.
import type {
  AnalysisPreview,
  AnalysisResult,
  AvatarProfile,
  AvatarState,
  ChatMode,
  ChatSummary,
  CollectedMessage,
  Consent,
  DeleteTarget,
  HouseState,
  PlacedObject,
  RoomTheme,
  MirrorSession,
  MirrorTurn,
  ProviderId,
  SettingsView,
  StoredDataSummary,
} from './model';

export type ErrorCode =
  | 'NOT_ZETA_CHAT'
  | 'READER_FAILED'
  | 'LIMIT_REACHED'
  | 'NO_CHATS'
  | 'NO_API_KEY'
  | 'CONSENT_REQUIRED'
  | 'NO_AVATAR'
  | 'INVALID_INPUT'
  | 'LLM_AUTH'
  | 'LLM_RATE_LIMIT'
  | 'LLM_UNAVAILABLE'
  | 'LLM_REFUSED'
  | 'LLM_BAD_RESPONSE'
  | 'STORAGE_FAILED'
  | 'UNKNOWN';

export interface AppError {
  code: ErrorCode;
  /** 사용자에게 그대로 보여줄 한국어 문장. 키·채팅 원문·URL을 넣지 않는다. */
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

/** UI → background 요청: type → [payload, 응답 data] */
export interface RequestMap {
  'chats/list': [undefined, ChatSummary[]];
  'chats/addCurrent': [{ tabId: number }, ChatSummary];
  'chats/stop': [{ chatId: string }, ChatSummary];
  'chats/remove': [{ chatId: string }, null];
  'analysis/preview': [undefined, AnalysisPreview];
  'consent/give': [{ provider: ProviderId }, Consent];
  'consent/revoke': [undefined, null];
  'analysis/run': [undefined, AnalysisResult];
  'analysis/latest': [undefined, AnalysisResult | null];
  'avatar/get': [undefined, AvatarState | null];
  'avatar/save': [{ profile: AvatarProfile }, AvatarState];
  'avatar/setImage': [{ image: string | null }, AvatarState];
  'mirror/start': [undefined, MirrorSession];
  'mirror/send': [{ text: string; retry?: boolean }, MirrorTurn];
  'data/list': [undefined, StoredDataSummary];
  'data/delete': [{ target: DeleteTarget }, null];
  'settings/get': [undefined, SettingsView];
  'settings/saveApiKey': [{ provider: Exclude<ProviderId, 'mock'>; apiKey: string }, SettingsView];
  'settings/deleteApiKey': [undefined, SettingsView];
  'house/get': [undefined, HouseState | null];
  'house/save': [{ objects: PlacedObject[]; avatar: { x: number; y: number } }, HouseState];
  'house/reset': [{ theme: RoomTheme }, HouseState];
}

export type RequestType = keyof RequestMap;
export type RequestPayload<T extends RequestType> = RequestMap[T][0];
export type ResponseData<T extends RequestType> = RequestMap[T][1];

export type Request<T extends RequestType = RequestType> = { type: T; payload: RequestPayload<T> };

/** background → UI 알림 */
export type Notification = { type: 'chats/updated'; payload: ChatSummary };

/** content script ↔ background */
export type ReaderMessage =
  | { type: 'reader/start'; payload: { chatId: string } }
  | { type: 'reader/stop'; payload: { chatId: string } }
  | { type: 'reader/messages'; payload: { chatId: string; source: { mode: ChatMode; title: string }; messages: CollectedMessage[] } }
  | { type: 'reader/error'; payload: { chatId: string; code: Extract<ErrorCode, 'NOT_ZETA_CHAT' | 'READER_FAILED'> } }
  /** 개발 진단: 화면 구조 요약만 (텍스트 내용 없음) */
  | { type: 'reader/debug'; payload: { host: string; summary: unknown } };

/** UI에서 background로 타입 안전하게 요청을 보낸다. */
export async function request<T extends RequestType>(type: T, payload: RequestPayload<T>): Promise<Result<ResponseData<T>>> {
  try {
    return (await browser.runtime.sendMessage({ type, payload } satisfies Request<T>)) as Result<ResponseData<T>>;
  } catch {
    return { ok: false, error: { code: 'UNKNOWN', message: '확장 프로그램과 연결하지 못했어요. 새로고침해 주세요.' } };
  }
}
