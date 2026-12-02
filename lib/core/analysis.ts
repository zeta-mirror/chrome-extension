// ZBTI 분석과 아바타 생성 (UC-01 6~10, data-model.md 5장).
import type { AnalysisPreview, AnalysisResult, AvatarProfile, AvatarState, CollectedChat, HouseState, Settings } from '@/lib/contract/model';
import { HOUSE_CENTER, HOUSE_SIZE } from '@/lib/contract/model';
import { AVATAR_LIMITS } from '@/lib/contract/model';
import { CLAUDE_MODEL } from '@/lib/llm/claude';
import { GEMINI_MODEL } from '@/lib/llm/gemini';
import { MOCK_MODEL } from '@/lib/llm/mock';
import type { AnalysisChatInput, AnalysisInput } from '@/lib/llm/provider';
import { normalizeAnalysis } from '@/lib/llm/schemas';
import { AppFailure } from './errors';
import { getProvider, needsConsent, PROVIDER_LABEL } from './gateway';

export const CONTEXT_CHAR_LIMIT = 300;
export const DISCLAIMER =
  'ZBTI는 심리 진단이 아니라 제타에서 이야기를 만들어 가는 방식(플레이 성향)을 나눈 것이에요. 화면에 보이는 최종 대화를 분석해서, 직접 고친 캐릭터 대사가 섞여 있을 수 있어요.';

export const MODEL_OF: Record<Settings['provider'], string> = { gemini: GEMINI_MODEL, claude: CLAUDE_MODEL, mock: MOCK_MODEL };

/**
 * LLM 입력 구성: 사용자 메시지는 전문, 각 사용자 메시지 바로 앞의 캐릭터 대사·해설 1개는 300자까지.
 * roomId, 채팅방 주소, 계정 정보는 넣지 않는다.
 */
export function buildAnalysisInput(chats: CollectedChat[]): AnalysisInput {
  const result: AnalysisChatInput[] = [];
  for (const chat of chats) {
    const lines: AnalysisChatInput['lines'] = [];
    chat.messages.forEach((message, index) => {
      if (message.speaker !== 'user') return;
      const prev = chat.messages[index - 1];
      if (prev && prev.speaker !== 'user' && !lines.some((l) => l.key === prev.key)) {
        lines.push({ speaker: 'context', name: prev.name, key: prev.key, text: prev.text.slice(0, CONTEXT_CHAR_LIMIT) });
      }
      lines.push({ speaker: 'user', name: message.name, key: message.key, text: message.text });
    });
    if (lines.some((l) => l.speaker === 'user')) result.push({ chatId: chat.id, title: chat.title, lines });
  }
  return { chats: result };
}

export function buildPreview(chats: CollectedChat[], settings: Settings): AnalysisPreview {
  const input = buildAnalysisInput(chats);
  if (input.chats.length === 0) throw new AppFailure('NO_CHATS', '사용자 메시지가 담긴 채팅이 없어요. 채팅을 담아 주세요.');
  const charCount = input.chats.reduce((sum, c) => sum + c.lines.reduce((s, l) => s + l.text.length, 0), 0);
  return {
    provider: settings.provider,
    model: MODEL_OF[settings.provider],
    chatCount: input.chats.length,
    charCount,
    consentRequired: needsConsent(settings),
    scope: [
      `보내는 곳: ${PROVIDER_LABEL[settings.provider]}`,
      '내가 쓴 메시지는 전부 보내요.',
      `캐릭터 대사·해설은 내 메시지 바로 앞 한 줄만 ${CONTEXT_CHAR_LIMIT}자까지 보내요.`,
      '채팅방 주소, 제타 계정 정보, API 키는 보내지 않아요.',
      ...(settings.provider === 'gemini' ? ['Gemini 무료 등급은 보낸 내용이 Google 서비스 개선에 쓰일 수 있어요.'] : []),
    ],
  };
}

export async function runAnalysis(
  chats: CollectedChat[],
  settings: Settings,
  deps: { now(): string; newId(): string },
): Promise<{ result: AnalysisResult; avatar: AvatarState; house: HouseState }> {
  const input = buildAnalysisInput(chats);
  if (input.chats.length === 0) throw new AppFailure('NO_CHATS');
  const provider = getProvider(settings); // Consent Gate
  const output = await provider.analyze(input);
  const normalized = normalizeAnalysis(output.raw, input);
  const now = deps.now();
  return {
    result: {
      id: deps.newId(),
      createdAt: now,
      provider: settings.provider,
      model: output.model,
      modelVersion: output.modelVersion,
      chatIds: input.chats.map((c) => c.chatId),
      zbti: normalized.zbti,
      evidence: normalized.evidence,
      disclaimer: DISCLAIMER,
    },
    avatar: { generated: normalized.avatar, current: normalized.avatar, updatedAt: now },
    house: buildHouse(normalized.memories.map((m, i) => ({ ...m, id: `${deps.newId()}-${i}` })), now),
  };
}

/** 새 아이템을 가운데(아바타)를 뺀 칸에 차례로 놓는다 */
export function buildHouse(items: HouseState['items'], now: string): HouseState {
  const slots: (string | null)[] = Array(HOUSE_SIZE).fill(null);
  const free = slots.map((_, i) => i).filter((i) => i !== HOUSE_CENTER);
  items.slice(0, free.length).forEach((item, i) => {
    slots[free[i]!] = item.id;
  });
  return { items, slots, updatedAt: now };
}

/** 방 배치 검사: 9칸, 가운데는 비움, 있는 아이템만, 중복 없음 */
export function validateSlots(slots: (string | null)[], house: HouseState): (string | null)[] {
  const ids = new Set(house.items.map((i) => i.id));
  const placed = slots.filter((s): s is string => s !== null);
  const ok =
    slots.length === HOUSE_SIZE &&
    slots[HOUSE_CENTER] === null &&
    placed.every((id) => ids.has(id)) &&
    new Set(placed).size === placed.length;
  if (!ok) throw new AppFailure('INVALID_INPUT', '방 배치를 저장하지 못했어요.');
  return slots;
}

/** 아바타 편집값 검사 (UC-02 5a). 문제 있는 항목 이름을 오류 문구에 담는다. */
export function validateAvatar(profile: AvatarProfile): AvatarProfile {
  const problems: string[] = [];
  const name = profile.name?.trim() ?? '';
  const tone = profile.tone?.trim() ?? '';
  const personality = (profile.personality ?? []).map((p) => p.trim()).filter(Boolean);
  if (!name || name.length > AVATAR_LIMITS.name) problems.push(`이름(1~${AVATAR_LIMITS.name}자)`);
  if (personality.length === 0 || personality.length > AVATAR_LIMITS.personalityCount || personality.some((p) => p.length > AVATAR_LIMITS.personalityItem)) {
    problems.push(`성격(키워드 1~${AVATAR_LIMITS.personalityCount}개, 각 ${AVATAR_LIMITS.personalityItem}자)`);
  }
  if (!tone || tone.length > AVATAR_LIMITS.tone) problems.push(`말투(1~${AVATAR_LIMITS.tone}자)`);
  const optional = { basics: '기본 정보', appearance: '외모', relationship: '관계·상황', setting: '환경' } as const;
  for (const [key, label] of Object.entries(optional) as [keyof typeof optional, string][]) {
    const value = profile[key]?.trim();
    if (value && value.length > AVATAR_LIMITS[key]) problems.push(`${label}(${AVATAR_LIMITS[key]}자 이하)`);
  }
  if (problems.length) throw new AppFailure('INVALID_INPUT', `확인해 주세요: ${problems.join(', ')}`);
  const clean = (v?: string) => v?.trim() || undefined;
  return {
    name,
    personality,
    tone,
    basics: clean(profile.basics),
    appearance: clean(profile.appearance),
    relationship: clean(profile.relationship),
    setting: clean(profile.setting),
  };
}
