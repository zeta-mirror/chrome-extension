# ZETA MIRROR — Chrome Extension

> 수많은 캐릭터를 만나온 당신, 이제 당신이라는 캐릭터를 만날 시간.

제타에서 캐릭터와 나눈 채팅으로 플레이 성향(ZBTI)을 찾고, 나를 닮은 아바타와 다시 대화하는 크롬 익스텐션이다. 스캐터랩 Product Engineer 채용 사전과제를 위한 비공식 개인 MVP이며, 스캐터랩의 공식 제품이 아니다.

요구사항과 설계는 [zeta-mirror/docs](https://github.com/zeta-mirror/docs)에 있다.

## 기술 스택

WXT · React · TypeScript · Chrome Manifest V3 · Vitest

## 구조

```text
entrypoints/
├── background.ts        # Service Worker: 메시지 중계, LLM 호출 (구현 예정)
├── zeta.content.ts      # 제타 페이지 Chat Reader (구현 예정, #3)
└── sidepanel/           # 사이드 패널 UI (React)
```

## 개발

Node.js 20 이상이 필요하다.

```bash
npm install
npm run dev       # 개발 모드 (크롬이 확장 프로그램을 불러온 상태로 열림)
npm run build     # .output/chrome-mv3 에 빌드
npm run compile   # 타입 검사
npm test          # 테스트
```

## 크롬에 직접 불러오기

1. `npm run build`
2. 크롬에서 `chrome://extensions` 열기 → 오른쪽 위 **개발자 모드** 켜기
3. **압축해제된 확장 프로그램을 로드합니다** → `.output/chrome-mv3` 폴더 선택 (숨김 폴더: 선택 창에서 `Cmd + Shift + .`로 표시)
4. 제타(zeta-ai.io)를 연 뒤 툴바의 ZETA MIRROR 아이콘을 누르면 사이드 패널이 열린다.
5. 코드를 바꾼 뒤에는 `npm run build` 후 `chrome://extensions`에서 ZETA MIRROR 카드의 새로고침을 누른다.

## API 키

LLM API 키는 사용자가 확장 프로그램 설정 화면에서 직접 입력하며, 브라우저에만 저장된다. 저장소와 `.env`에 키를 넣지 않는다.
