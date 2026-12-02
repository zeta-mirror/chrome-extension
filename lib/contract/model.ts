// 저장 데이터 모델. 기준 문서: zeta-mirror/docs 02-elaboration/data-model.md
// 이 파일은 frontend·core 공통 계약이다. 바꿀 때는 문서와 함께 바꾸고 Shared Memory에 [lock]을 남긴다.

export type ChatMode = 'chat' | 'vn';
export type Speaker = 'user' | 'character' | 'narration';
export type ProviderId = 'gemini' | 'claude' | 'mock';

/** 담긴 채팅 전체 글자 수 상한 (llm-decision.md L7) */
export const COLLECT_CHAR_LIMIT = 60_000;
/** 메시지 한 개 텍스트 최대 길이 */
export const MESSAGE_CHAR_LIMIT = 4_000;

export interface CollectedMessage {
  key: string;
  speaker: Speaker;
  name?: string;
  text: string;
  /** 화면 순서 (일반 채팅: data-index 기반). 위로 스크롤해 나중에 담긴 메시지도 제자리에 둔다. */
  order?: number;
}

export interface CollectedChat {
  id: string;
  mode: ChatMode;
  /** 제타 채팅방 ID. 중복 담기 방지용. LLM으로 보내지 않는다. */
  roomId: string;
  title: string;
  status: 'collecting' | 'stopped' | 'limit';
  /** 마지막 읽기 오류 (화면 구조를 못 읽음 등) */
  error?: 'NOT_ZETA_CHAT' | 'READER_FAILED';
  messages: CollectedMessage[];
  charCount: number;
  createdAt: string;
  updatedAt: string;
}

/** UI에 보여주는 요약 (메시지 원문 제외) */
export type ChatSummary = Omit<CollectedChat, 'messages' | 'roomId'> & { messageCount: number };

// ZBTI 유형 체계는 초안이다 (data-model.md 3장). 축 정의를 바꾸기 쉽게 상수로 둔다.
export const ZBTI_AXES = [
  { axis: 'drive', poles: ['L', 'F'] },
  { axis: 'focus', poles: ['E', 'P'] },
  { axis: 'expression', poles: ['R', 'T'] },
  { axis: 'attitude', poles: ['S', 'K'] },
] as const;

export type ZbtiAxis = (typeof ZBTI_AXES)[number]['axis'];

export interface ZbtiAxisResult {
  axis: ZbtiAxis;
  pole: string;
  /** 0~100, 성향 A 쪽으로 기운 정도 */
  score: number;
  reason: string;
}

export interface ZbtiResult {
  code: string;
  title: string;
  summary: string;
  axes: ZbtiAxisResult[];
}

export interface Evidence {
  chatId: string;
  messageKey: string;
  /** 사용자 메시지에서만 인용, 최대 120자 */
  quote: string;
  reason: string;
}

export interface AvatarProfile {
  name: string;
  personality: string[];
  tone: string;
  basics?: string;
  appearance?: string;
  relationship?: string;
  setting?: string;
}

/** 아바타 항목별 길이 제한 (data-model.md 2.4) */
export const AVATAR_LIMITS = {
  name: 20,
  personalityCount: 6,
  personalityItem: 12,
  tone: 200,
  basics: 100,
  appearance: 300,
  relationship: 300,
  setting: 300,
} as const;

export interface AvatarState {
  generated: AvatarProfile;
  current: AvatarProfile;
  updatedAt: string;
  /** 사용자가 올린 프로필 사진 (data URL, 브라우저에만 저장, LLM으로 보내지 않음) */
  image?: string;
}

/** 프로필 사진 제한: 256px로 줄인 JPEG/PNG/WebP data URL */
export const AVATAR_IMAGE_MAX_LENGTH = 400_000;

export interface AnalysisResult {
  id: string;
  createdAt: string;
  provider: ProviderId;
  model: string;
  modelVersion?: string;
  chatIds: string[];
  zbti: ZbtiResult;
  evidence: Evidence[];
  disclaimer: string;
}

export interface MirrorTurn {
  role: 'user' | 'avatar';
  text: string;
  at: string;
}

export interface MirrorSession {
  avatarUpdatedAt: string;
  turns: MirrorTurn[];
}

/** My House 추억 아이템 (data-model.md 2.7) */
export interface MemoryItem {
  id: string;
  emoji: string;
  name: string;
  description: string;
  chatId: string;
  messageKey: string;
  quote: string;
}

/** My House 픽셀 방: 가로 8 × 세로 6 타일, 위 2줄은 벽, 아래 4줄은 바닥 (data-model.md 2.7) */
export const ROOM = { width: 8, height: 6, wallRows: 2, maxObjects: 40 } as const;
export const ROOM_THEMES = ['bar', 'cafe', 'library', 'bedroom', 'studio', 'garden'] as const;
export type RoomTheme = (typeof ROOM_THEMES)[number];

/** 방에 놓인 것: 가구(ref = 가구 종류) 또는 추억 아이템(ref = MemoryItem.id). x, y는 왼쪽 위 타일 */
export interface PlacedObject {
  id: string;
  kind: 'furniture' | 'memory';
  ref: string;
  x: number;
  y: number;
}

export interface HouseState {
  /** 지금 방 테마 */
  theme: RoomTheme;
  /** AI가 추천한 테마와 이유 */
  recommended: RoomTheme;
  themeReason: string;
  items: MemoryItem[];
  objects: PlacedObject[];
  /** 내 캐릭터가 서 있는 바닥 타일 */
  avatar: { x: number; y: number };
  updatedAt: string;
}

export const MEMORY_LIMITS = { count: 6, name: 20, description: 80, quote: 80 } as const;

export interface Consent {
  provider: ProviderId;
  givenAt: string;
}

/** 저장소 전용. UI로 보내지 않는다 (apiKey 포함). */
export interface Settings {
  provider: ProviderId;
  apiKey?: string;
  consent: Consent | null;
}

/** UI로 보내는 설정 보기. 키는 앞 4자리만. */
export interface SettingsView {
  provider: ProviderId;
  hasApiKey: boolean;
  maskedKey?: string;
  consent: Consent | null;
}

export interface AnalysisPreview {
  provider: ProviderId;
  model: string;
  chatCount: number;
  charCount: number;
  consentRequired: boolean;
  /** 외부 전송 범위 요약 문장 (data-model.md 5장) */
  scope: string[];
}

export interface StoredDataSummary {
  chats: ChatSummary[];
  hasAnalysis: boolean;
  hasAvatar: boolean;
  mirrorTurnCount: number;
  houseItemCount: number;
}

export type DeleteTarget = 'all' | 'chats' | 'analysis' | 'avatar' | 'mirror' | 'house' | { chatId: string };

/** chrome.storage.local 키 */
export const STORAGE_KEYS = {
  chats: 'zm:chats',
  analysis: 'zm:analysis',
  avatar: 'zm:avatar',
  mirror: 'zm:mirror',
  house: 'zm:house',
  settings: 'zm:settings',
} as const;
