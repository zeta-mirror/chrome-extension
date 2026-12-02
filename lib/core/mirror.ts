// Mirror Chat (UC-03). 편집한 아바타와 대화한다. 최근 20턴만 LLM에 보낸다 (data-model.md 5장).
import type { AvatarState, MirrorSession, MirrorTurn, Settings } from '@/lib/contract/model';
import { AppFailure } from './errors';
import { assertAllowed, getProvider } from './gateway';

export const MIRROR_HISTORY_TURNS = 20;
export const MIRROR_MESSAGE_LIMIT = 1000;

export function startSession(avatar: AvatarState | null, settings: Settings, session: MirrorSession | null): MirrorSession {
  if (!avatar) throw new AppFailure('NO_AVATAR');
  assertAllowed(settings); // 동의·키 확인 (mock은 통과)
  // 아바타를 고친 뒤에도 대화는 이어 간다. 다음 응답부터 새 설정이 반영된다.
  return { avatarUpdatedAt: avatar.updatedAt, turns: session?.turns ?? [] };
}

export async function sendMirrorMessage(
  text: string,
  avatar: AvatarState | null,
  settings: Settings,
  session: MirrorSession | null,
  now: () => string,
): Promise<{ session: MirrorSession; reply: MirrorTurn }> {
  const message = text.trim();
  if (!message || message.length > MIRROR_MESSAGE_LIMIT) throw new AppFailure('INVALID_INPUT', `메시지는 1~${MIRROR_MESSAGE_LIMIT}자로 보내 주세요.`);
  if (!avatar) throw new AppFailure('NO_AVATAR');
  const provider = getProvider(settings); // Consent Gate
  const history = (session?.turns ?? []).slice(-MIRROR_HISTORY_TURNS);
  const replyText = await provider.reply({ avatar: avatar.current, history, text: message });
  // 실패하면 여기까지 오지 않으므로 사용자 메시지도 저장되지 않는다. UI는 보낸 메시지를 지우지 않는다.
  const userTurn: MirrorTurn = { role: 'user', text: message, at: now() };
  const reply: MirrorTurn = { role: 'avatar', text: replyText, at: now() };
  return {
    session: { avatarUpdatedAt: avatar.updatedAt, turns: [...(session?.turns ?? []), userTurn, reply] },
    reply,
  };
}
