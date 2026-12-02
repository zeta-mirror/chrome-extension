# 테스트

```bash
npm test                                   # 단위 테스트 (외부 호출 없음)
GEMINI_API_KEY=... npm run test:live       # 실제 Gemini 호출 (합성 대화, 키가 있을 때만)
```

| 파일 | 확인하는 것 | 관련 |
| --- | --- | --- |
| `core/collect.test.ts` | 메시지 병합: key 중복 제거, 4,000자 자르기, 60,000자 상한, 화면 순서 | #11, data-model 4장 |
| `reader/normal.test.ts` | 일반 채팅 화면 읽기(화자·이름·기울임), 비주얼 노벨 대사·스트리밍 | #11, chat-reader-poc 2장 |
| `core/zeta-url.test.ts` | 탭 주소 → 채팅 종류·채팅방 ID | #10 |
| `core/handlers.test.ts` | 담기·멈추기·빼기, API 키 가림, 동의, 데이터 삭제 (키·동의는 남김) | #10 |
| `core/analysis.test.ts` | LLM 입력 구성(사용자 메시지 + 직전 맥락 300자, roomId 제외), 분석 저장, 아바타 검사 | #13, data-model 5장 |
| `llm/schemas.test.ts` | 응답 검사(Zod), 코드 재계산, 점수 범위, 근거는 실제 사용자 메시지 인용만 | #12 |
| `llm/gemini.test.ts` | Gemini 응답 파싱, 키는 헤더로만, HTTP·차단 → 오류 코드 | #12 |
| `llm/gateway.test.ts` | Consent Gate (키·동의·제공자 일치), mock 오류 재현 | #12 |
| `core/mirror.test.ts` | Mirror Chat: 편집한 아바타 사용, 최근 20턴, 실패 시 저장 안 함 | #16 |
| `ui/app.test.tsx`, `ui/mirror.test.tsx` | 사이드 패널 흐름, `scrollIntoView`가 Promise를 돌려줘도 깨지지 않음 | #14~#16 |
| `live/gemini.live.test.ts` | 실제 Gemini로 분석 스키마 통과, Mirror 응답 | #7 |

실제 사용자 대화는 테스트 데이터에 넣지 않는다. 테스트의 대화는 모두 합성 문장이다.
