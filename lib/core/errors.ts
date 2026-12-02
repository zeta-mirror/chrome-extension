// 오류 코드와 사용자 안내 문구 (message-contract.md 5장).
import type { AppError, ErrorCode } from '@/lib/contract/messages';

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  NOT_ZETA_CHAT: '제타 채팅 화면에서 다시 시도해 주세요.',
  READER_FAILED: '채팅을 읽지 못했어요. 페이지를 새로고침한 뒤 다시 담아 주세요.',
  LIMIT_REACHED: '분석할 수 있는 분량을 다 채웠어요.',
  NO_CHATS: '먼저 채팅을 담아 주세요.',
  NO_API_KEY: '설정에서 API 키를 입력해 주세요.',
  CONSENT_REQUIRED: '외부 전송에 동의해야 진행할 수 있어요.',
  NO_AVATAR: '먼저 ZBTI 분석을 받아 주세요.',
  INVALID_INPUT: '표시된 항목을 확인해 주세요.',
  LLM_AUTH: 'API 키가 올바르지 않아요.',
  LLM_RATE_LIMIT: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.',
  LLM_UNAVAILABLE: 'AI 서버가 응답하지 않아요. 다시 시도해 주세요.',
  LLM_REFUSED: '이 내용으로는 결과를 만들 수 없어요.',
  LLM_BAD_RESPONSE: '결과를 만들지 못했어요. 다시 시도해 주세요.',
  STORAGE_FAILED: '저장하지 못했어요.',
  UNKNOWN: '알 수 없는 오류가 났어요.',
};

/** 처리 중 던지는 오류. message는 사용자에게 그대로 보여줄 수 있는 문장만 넣는다. */
export class AppFailure extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string = ERROR_MESSAGES[code],
  ) {
    super(message);
    this.name = 'AppFailure';
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppFailure) return { code: error.code, message: error.message };
  return { code: 'UNKNOWN', message: ERROR_MESSAGES.UNKNOWN };
}
