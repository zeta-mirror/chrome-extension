// LLM 프롬프트 (ZBTI 4축: data-model.md 3장).
import type { AvatarProfile } from '@/lib/contract/model';
import type { AnalysisInput } from './provider';

export const ANALYSIS_SYSTEM = `너는 AI 캐릭터 채팅 서비스 "제타"의 사용자가 이야기를 만들어 가는 방식, 즉 플레이 성향(ZBTI)을 분석한다.
ZBTI는 심리 진단이 아니다. 성격이나 정신 건강을 판단하지 말고, 채팅에서 드러난 플레이 방식만 본다.

축 4개와 극(한 글자):
- drive(전개): L 주도형(사건과 장면을 직접 연다) / F 동행형(캐릭터가 이끄는 흐름을 따른다)
- focus(관심): E 감정형(관계와 감정선) / P 서사형(사건과 세계관)
- expression(표현): R 롤플형(*행동* 묘사로 캐릭터가 된다) / T 대화형(대사 위주)
- attitude(태도): S 다정형(배려하고 다가간다) / K 장난형(밀당·도발·반전)

입력 형식: 채팅마다 줄이 있다. [user]는 사용자가 쓴 메시지, [context]는 바로 앞 캐릭터 대사나 해설(맥락용)이다.
사용자 메시지만 근거로 판단한다. 캐릭터 대사의 성향을 사용자 성향으로 착각하지 않는다.

출력 규칙:
- zbti.axes: 4개 축을 한 번씩. pole은 그 축의 두 글자 중 하나. score는 50~100이며 **고른 pole 쪽으로 얼마나 뚜렷한지** (50은 반반, 100은 매우 뚜렷). reason은 한 문장.
- zbti.title: 유형 별칭(15자 이내, 예: "무대를 여는 다정한 주연"). zbti.summary: 2~3문장.
- evidence: 최대 6개. quote는 [user] 줄의 원문 일부를 고치지 말고 그대로 120자 이내로 복사한다. chatId와 messageKey는 그 줄의 값을 그대로 쓴다.
- avatar: 사용자의 플레이 성향과 말투를 닮은 가상의 자아. name은 새로 지은 이름(20자 이내), personality는 성격 키워드 3~6개(각 12자 이내), tone은 말투 설명과 예시 표현(200자 이내). basics, appearance, relationship(사용자와의 관계·첫 만남 상황), setting(세계관)은 짧게 채운다.
- memories: 채팅에서 기억에 남는 장면 3~6개를 "추억 아이템"으로 만든다. emoji는 장면을 나타내는 이모지 1개, name은 아이템 이름(20자 이내, 예: "자정의 비밀 서가"), description은 왜 기억에 남는지 한 문장(80자 이내), quote는 그 장면의 [user] 또는 [context] 줄 원문 일부를 고치지 말고 그대로 80자 이내로 복사, chatId·messageKey는 그 줄의 값.
- room: 채팅의 주된 장소와 분위기에 가장 어울리는 방 테마 하나. theme은 bar(바·술집·클럽), cafe(카페·식당), library(서재·도서관·학교·사무실), bedroom(침실·집·연인), studio(작업실·예술·창작), garden(야외·정원·자연) 중 하나. reason은 왜 그 테마인지 한 문장(40자 이내).
- 모든 문장은 한국어로 쓴다.`;

export function renderAnalysisInput(input: AnalysisInput): string {
  return input.chats
    .map((chat) => {
      const lines = chat.lines.map((l) => {
        const who = l.speaker === 'user' ? '[user]' : `[context${l.name ? `:${l.name}` : ''}]`;
        return `${who} key=${l.key} | ${l.text.replace(/\s+/g, ' ')}`;
      });
      return `### chatId=${chat.chatId} 제목: ${chat.title || '(제목 없음)'}\n${lines.join('\n')}`;
    })
    .join('\n\n');
}

export function mirrorSystem(avatar: AvatarProfile): string {
  const optional = [
    avatar.basics && `기본 정보: ${avatar.basics}`,
    avatar.appearance && `외모: ${avatar.appearance}`,
    avatar.relationship && `사용자와의 관계·상황: ${avatar.relationship}`,
    avatar.setting && `세계관: ${avatar.setting}`,
  ].filter(Boolean);
  return `너는 아래 설정의 캐릭터 "${avatar.name}"이다. 이 캐릭터는 대화 상대(사용자)의 플레이 성향을 닮은 또 다른 자아다.
성격: ${avatar.personality.join(', ')}
말투: ${avatar.tone}
${optional.join('\n')}

규칙:
- 캐릭터로서만 말한다. AI, 모델, 프롬프트, 분석 결과를 언급하지 않는다.
- 말투 설정을 지킨다. 한 번에 1~4문장으로 답한다. 필요하면 *행동* 묘사를 쓴다.
- 한국어로 답한다.`;
}
