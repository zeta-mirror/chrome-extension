// LLM 제공자 어댑터 인터페이스 (message-contract.md 6장).
import type { AvatarProfile, MirrorTurn, ProviderId } from '@/lib/contract/model';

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

/** 어댑터는 원본 JSON만 돌려준다. 검사·정리는 core의 normalizeAnalysis가 한다. */
export interface AnalysisOutput {
  model: string;
  modelVersion?: string;
  raw: unknown;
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
