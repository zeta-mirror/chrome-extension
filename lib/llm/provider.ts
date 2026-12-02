// LLM 제공자 어댑터 인터페이스 (message-contract.md 6장).
import type { AvatarProfile, Evidence, MirrorTurn, ProviderId, ZbtiResult } from '@/lib/contract/model';

/** LLM으로 보내는 채팅 (data-model.md 5장 규칙을 적용한 뒤의 형태) */
export interface AnalysisChatInput {
  chatId: string;
  title: string;
  /** 사용자 메시지와, 각 사용자 메시지 바로 앞 캐릭터 대사·해설(300자까지) */
  lines: { speaker: 'user' | 'context'; name?: string; key: string; text: string }[];
}

export interface AnalysisInput {
  chats: AnalysisChatInput[];
}

export interface AnalysisOutput {
  model: string;
  modelVersion?: string;
  zbti: ZbtiResult;
  evidence: Evidence[];
  avatar: AvatarProfile;
}

export interface MirrorReplyInput {
  avatar: AvatarProfile;
  /** 최근 20턴 */
  history: MirrorTurn[];
  text: string;
}

export interface LlmProvider {
  id: ProviderId;
  analyze(input: AnalysisInput): Promise<AnalysisOutput>;
  reply(input: MirrorReplyInput): Promise<string>;
}
