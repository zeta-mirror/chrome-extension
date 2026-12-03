# ZETA MIRROR

> 수많은 캐릭터를 만나온 당신, 이제 당신이라는 캐릭터를 만날 시간.

제타에서 캐릭터와 나눈 채팅으로 **나의 플레이 성향(ZBTI)** 을 찾고, 그 성향을 닮은 **나만의 아바타**를 직접 다듬어 **다시 대화(Mirror Chat)** 하고, 채팅 속 추억으로 **나만의 방(My House)** 을 꾸미는 크롬 확장 프로그램입니다.

스캐터랩 Product Engineer 채용 사전과제로 만든 **비공식 개인 프로젝트**이며, 스캐터랩의 공식 제품이 아닙니다.

| 바로가기 | |
| --- | --- |
| 설치 파일 | [최신 Release (zip)](https://github.com/zeta-mirror/chrome-extension/releases/latest) |
| 설치 · 실행 방법 | 이 문서의 [빠른 시작](#빠른-시작-3분) · [설치](#설치) · [실행 방법 (단계별 그림)](#실행-방법) |
| 설계 문서 · 개발 기록 | [zeta-mirror/docs](https://github.com/zeta-mirror/docs) |
| 작업 관리 | [GitHub Project](https://github.com/orgs/zeta-mirror/projects/1) |

## 빠른 시작 (3분)

API 키 없이 바로 확인할 수 있습니다 (모의 모드: 외부로 아무것도 보내지 않음).

1. [Releases](https://github.com/zeta-mirror/chrome-extension/releases/latest)에서 `zeta-mirror-1.2.0-chrome.zip`을 받아 압축을 풉니다.
2. 크롬 `chrome://extensions` → **개발자 모드** 켜기 → **압축해제된 확장 프로그램 로드** → 압축을 푼 폴더 선택 ([그림으로 보기](#설치))
3. [zeta-ai.io](https://zeta-ai.io)에서 **채팅방 하나에 들어가** 툴바의 ZETA MIRROR 아이콘 → **이 채팅 담기** → 채팅을 조금 스크롤
4. **ZBTI 분석 시작** → 결과 확인 → **Mirror** 탭에서 대화, **My House** 탭에서 방 꾸미기

설치 직후나 업데이트 직후에는 이미 열려 있던 제타 탭을 한 번 **새로고침**해야 담기가 동작합니다.

실제 AI로 분석하려면 설정 탭에 Gemini API 키를 넣으세요 ([실행 방법](#실행-방법) 2번).

<p>
  <img src="docs/screenshots/mirror-chat.png" alt="Mirror Chat 화면" width="320" />
  <img src="docs/screenshots/settings.png" alt="설정 화면" width="320" />
</p>

## 주요 기능

```text
① ZBTI 탭 → ② 제타 채팅방을 열고 "이 채팅 담기" → ③ 외부 전송 범위 확인·동의
→ ④ ZBTI 결과·근거, 픽셀 아바타, 추억 아이템 생성 → ⑤ 아바타 다듬기 → ⑥ Mirror Chat · My House
```

| 기능 | 설명 |
| --- | --- |
| 채팅 담기 | 제타에서 연 채팅에서 **내가 스크롤하거나 플레이하며 본 메시지만** 모읍니다. 확장 프로그램은 대신 스크롤·클릭하지 않습니다. 일반 채팅과 비주얼 노벨 모두 지원합니다 (비주얼 노벨은 부분 지원, 아래 한계 참고) |
| ZBTI 분석 | 내 메시지를 근거로 4축 16유형의 플레이 성향을 분석합니다. 심리 진단이 아닙니다 |
| 분석 근거 | 결과마다 실제로 내가 쓴 메시지를 인용해 보여줍니다 (AI가 지어낸 인용은 걸러냅니다) |
| My Avatar | 성향을 닮은 캐릭터 프로필(이름, 성격, 말투, 외모, 관계·상황, 세계관)과 ZBTI에 따라 머리·눈매·소품이 달라지는 **픽셀 아트 아바타**를 그립니다. 프로필은 자유롭게 고치고, **내 사진을 프로필로** 설정할 수도 있습니다 (사진은 브라우저에만 저장, AI로 보내지 않음) |
| Mirror Chat | 다듬은 아바타와 대화합니다. 고친 설정은 다음 응답부터 반영됩니다 |
| My House | 분석할 때 AI가 채팅 분위기에 맞는 방 테마를 고르고, 채팅 속 기억에 남는 장면을 **추억 아이템**으로 만듭니다. 픽셀 아트 방에 가구와 추억 소품을 놓아 **나만의 방**을 꾸밉니다 (추가 외부 전송 없음) |
| 데이터 관리 | 담긴 채팅·결과·아바타·대화 기록을 보고 지울 수 있고, 외부 전송 동의를 철회할 수 있습니다 |

ZBTI 4축: **전개** L 주도형 / F 동행형 · **관심** E 감정형 / P 서사형 · **표현** R 롤플형 / T 대화형 · **태도** S 다정형 / K 장난형

## 설치

Chrome(데스크톱) 최신 버전이 필요합니다.

### 방법 A. 배포 파일로 설치 (빌드 불필요)

**1. 설치 파일 내려받기**

[Releases](https://github.com/zeta-mirror/chrome-extension/releases/latest) 아래쪽 **Assets**에서 `zeta-mirror-<버전>-chrome.zip`을 내려받아 압축을 풉니다. Source code가 아니라 이 zip 파일을 받아야 합니다.

<img src="docs/screenshots/install-1-release.png" alt="Releases 페이지 Assets에서 zeta-mirror-1.2.0-chrome.zip 선택" width="720" />

**2. 개발자 모드 켜기**

크롬 주소창에 `chrome://extensions`를 입력하고, 오른쪽 위 **개발자 모드**를 켭니다.

<img src="docs/screenshots/install-2-devmode.png" alt="chrome://extensions 오른쪽 위 개발자 모드 스위치" width="720" />

**3. 압축해제된 확장 프로그램 로드**

개발자 모드를 켜면 나타나는 **압축해제된 확장 프로그램 로드**를 누르고, 압축을 푼 폴더(`manifest.json`이 들어 있는 폴더)를 선택합니다. 크롬 버전에 따라 버튼 이름이 "압축해제된 확장 프로그램을 로드합니다"일 수 있습니다.

<img src="docs/screenshots/install-3-load.png" alt="압축해제된 확장 프로그램 로드 버튼" width="720" />

**4. 설치 확인**

목록에 **ZETA MIRROR** 카드가 보이면 설치된 것입니다. 툴바의 퍼즐 아이콘에서 ZETA MIRROR를 고정하면 편합니다.

<img src="docs/screenshots/install-4-loaded.png" alt="확장 프로그램 목록에 나타난 ZETA MIRROR 1.2.0 카드" width="480" />

### 방법 B. 소스에서 빌드

Node.js 20 이상이 필요합니다.

```bash
git clone https://github.com/zeta-mirror/chrome-extension.git
cd chrome-extension
npm install
npm run build        # 결과: .output/chrome-mv3
```

이후는 방법 A의 2~4번과 같고, 3번에서 `.output/chrome-mv3` 폴더를 선택합니다.
`.output`은 숨김 폴더라 macOS 폴더 선택 창에서 `Cmd + Shift + .`를 누르면 보입니다.

## 실행 방법

아래 순서대로 따라 하면 됩니다. 그림은 **API 키 없이 모의 모드**로, 직접 만든 예시 대화("비 오는 날의 서점")를 담아 찍었습니다. 실제 AI를 연결하면 결과 내용만 달라지고 화면과 순서는 같습니다.

### 1. 제타 채팅방 열고 사이드 패널 열기

[zeta-ai.io](https://zeta-ai.io)에 로그인하고 **채팅방 하나에 들어갑니다** (채팅 목록 화면에서는 담을 수 없습니다). 툴바의 ZETA MIRROR 아이콘을 누르면 오른쪽에 사이드 패널이 열립니다. 아이콘이 안 보이면 퍼즐 모양(확장 프로그램) 메뉴에서 고정하세요.

확장 프로그램을 설치·업데이트한 직후라면 이미 열려 있던 제타 탭을 한 번 **새로고침**해야 담기가 동작합니다.

![채팅 담는 방법: ① 툴바 아이콘으로 사이드 패널 열기 ② 내 채팅방에 들어가기 ③ 이 채팅 담기 ④ 스크롤하며 읽기 ⑤ ZBTI 분석 시작](docs/screenshots/how-to-collect.png)

> 그림의 채팅 미리보기와 캐릭터 그림은 개인정보 보호를 위해 흐리게 처리했습니다.

### 2. (선택) AI 연결

키 없이 둘러보려면 이 단계를 건너뛰세요. **키가 없으면 모의 모드**로 동작하며, 외부로 아무것도 보내지 않고 예시 결과로 화면과 흐름을 확인할 수 있습니다.

실제 AI로 분석하려면 **설정** 탭에서 `Google Gemini`를 고르고 API 키를 저장합니다. 키는 [Google AI Studio](https://aistudio.google.com/apikey)에서 발급합니다. Anthropic Claude 키도 쓸 수 있습니다.

<img src="docs/screenshots/settings.png" alt="설정 탭: AI 서비스 선택과 API 키 저장" width="300" />

### 3. 이 채팅 담기 → 스크롤하며 읽기

**ZBTI** 탭에서 **이 채팅 담기**를 누르고, 분석하고 싶은 부분을 위아래로 스크롤하며 읽습니다. 화면에 나온 메시지가 **담긴 채팅** 목록에 쌓이고 글자 수가 늘어납니다. 확장 프로그램이 대신 스크롤하거나 누르지 않습니다 (제타 이용약관 준수). 다른 채팅방에서도 반복해 여러 채팅을 담을 수 있습니다.

<img src="docs/screenshots/step-collect.png" alt="ZBTI 탭: 이 채팅 담기, 담긴 채팅 1개, ZBTI 분석 시작 버튼" width="300" />

### 4. ZBTI 분석 시작 → 보내는 내용 확인

**ZBTI 분석 시작**을 누르면 **분석 내용 확인** 창이 나옵니다. 어디로 무엇을 보내는지(그리고 보내지 않는 것)를 확인하고 **분석하기**를 누릅니다. 실제 AI를 처음 쓸 때는 **동의하고 분석**을 한 번 누릅니다.

<img src="docs/screenshots/step-consent.png" alt="분석 내용 확인: 보내는 곳, 보내는 내용, 보내지 않는 것" width="300" />

### 5. 결과 보기

ZBTI 유형(4글자)과 4축 막대, 그리고 **분석 근거**로 내가 실제로 쓴 메시지 인용이 나옵니다.

<img src="docs/screenshots/step-result.png" alt="ZBTI 결과: 유형, 4축 막대, 분석 근거 인용" width="300" />

### 6. 아바타 다듬기

결과 아래 **아바타 다듬기**에서 이름, 성격 키워드, 말투, 외모, 관계·상황, 세계관을 고치고 **저장**합니다. **프로필 사진 올리기**로 내 사진을 프로필로 쓸 수도 있습니다 (브라우저에만 저장, AI로 보내지 않음).

<img src="docs/screenshots/step-avatar.png" alt="아바타 다듬기: 프로필 사진, 이름, 성격 키워드, 말투, 외모, 관계, 세계관" width="300" />

### 7. Mirror Chat으로 대화하기

**Mirror Chat을 시작할까요?** 를 누르거나 **Mirror** 탭으로 가서 아바타와 대화합니다. 아바타 설정을 고치면 다음 응답부터 반영됩니다.

<img src="docs/screenshots/step-mirror.png" alt="Mirror 탭: 아바타와 나눈 대화" width="300" />

### 8. My House 꾸미기

**My House** 탭에서 빈 자리를 누르고 아래 카탈로그의 **추억 아이템**(채팅 속 장면으로 만든 소품)이나 가구를 놓습니다. 가구나 캐릭터를 눌러 고른 뒤 빈 곳을 누르면 옮겨집니다. **다른 테마로 꾸미기…** 에서 방 테마를 바꾸거나, **AI 추천 배치로**를 눌러 추천 배치로 되돌릴 수 있습니다.

<img src="docs/screenshots/step-house.png" alt="My House 탭: 픽셀 방과 추억 아이템 카탈로그" width="300" />

### 9. 데이터 관리

**설정** 탭에서 담긴 채팅·결과·아바타·대화 기록을 지우거나 외부 전송 동의를 철회할 수 있습니다.

## 아키텍처

별도 서버 없이 브라우저 안에서 동작합니다. 외부로 나가는 것은 동의한 범위의 분석 요청뿐입니다.

```mermaid
flowchart LR
  subgraph browser["브라우저 안 · 별도 서버 없음"]
    direction LR
    subgraph collect["① 채팅 담기 · 외부로 보내지 않음"]
      direction LR
      zeta["제타 채팅 화면<br/>iframe"] --> reader["Chat Reader<br/>보이는 메시지만"] --> store1[("브라우저 저장소<br/>담은 채팅")]
    end
    subgraph request["② 분석 요청 · 동의한 범위만 전송"]
      direction LR
      panel["사이드 패널<br/>분석 요청"] --> consent["Consent Gate<br/>전송 범위 확인"] --> gateway["LLM Gateway<br/>제공자 어댑터"]
    end
    subgraph response["③ 응답 처리"]
      direction RL
      check["응답 검사<br/>Zod · 인용 대조"] --> store2[("결과 저장<br/>브라우저 저장소")] --> view["화면 표시<br/>ZBTI · 아바타 · 방"]
    end
  end
  ai["외부 AI · 동의 후에만<br/>Gemini API 또는 Claude"]
  gateway --> ai --> check

  classDef ext fill:#6728FF,color:#fff,stroke:#6728FF
  class ai ext
```

모든 요청은 백그라운드의 Message Router를 거칩니다. 저장된 API 키는 백그라운드에만 있고, 화면에는 앞 4자리만 가려서 보여 줍니다.

## 개인정보와 데이터

- **보내는 것** (동의 후, 선택한 AI 서비스로만): 내가 쓴 메시지 전부, 각 메시지 바로 앞의 캐릭터 대사·해설 한 줄(300자까지), 채팅 제목. Mirror Chat에서는 아바타 설정과 최근 대화 20턴.
- **보내지 않는 것**: 채팅방 주소, 제타 계정 정보, 쿠키·토큰, API 키(인증 헤더 외).
- **저장 위치**: 모든 데이터, 프로필 사진, API 키는 이 브라우저의 확장 프로그램 저장소에만 있습니다. 별도 서버가 없습니다. 프로필 사진은 AI로 보내지 않습니다.
- 담을 수 있는 분량은 전체 60,000자입니다.
- Gemini 무료 등급은 보낸 내용이 Google 서비스 개선에 쓰일 수 있습니다. 동의 화면에도 표시됩니다.
- 제타의 비공개 API나 인증 정보에 접근하지 않고, 화면에 보이는 내용만 읽습니다.

## 알려진 한계

- **비주얼 노벨은 부분 지원**입니다. 화면에 표시된 대사를 화자와 함께 담지만, 지난 대사는 화면에 남지 않아 담기를 누른 뒤 표시된 대사만 모입니다. 비주얼 노벨에서 내 대사와 캐릭터 대사를 구분하는 방법은 아직 검증하지 않았습니다.
- 제타 화면 구조가 바뀌면 채팅을 읽지 못할 수 있습니다. 이때는 "채팅을 읽지 못했어요" 안내가 나옵니다.
- 화면에서 직접 고친 캐릭터 대사는 원래 대사와 구분되지 않아, 분석에 섞일 수 있습니다.
- Gemini 무료 등급은 사용량이 몰리면 응답이 늦거나 실패할 수 있습니다. 다시 시도해 주세요.
- Gemini 무료 등급은 이미지 생성을 허용하지 않아, 아바타는 AI 이미지가 아니라 ZBTI 규칙으로 그린 픽셀 아트입니다.

## 개발

```bash
npm run dev          # 개발 모드
npm run build        # 배포 빌드 (.output/chrome-mv3)
npm run zip          # 배포 zip
npm run compile      # 타입 검사
npm test             # 단위 테스트 (외부 호출 없음)
GEMINI_API_KEY=... npm run test:live   # 실제 Gemini 호출 테스트 (합성 대화)
```

```text
entrypoints/
├── background.ts        # 요청 처리 (Message Router), 리더 메시지 수신
├── scene.content.ts     # Chat Reader (제타 채팅 iframe 안)
├── zeta.content.ts      # 제타 페이지: 탭 주소·제목 제공
└── sidepanel/           # 사이드 패널 UI (React)
lib/
├── contract/            # 화면 ↔ core 메시지 계약, 데이터 모델
├── core/                # 라우터, 저장소, 수집, 분석, Mirror Chat, My House, Consent Gate
├── avatar/              # ZBTI 픽셀 아바타 (초상화·전신)
├── pixel/               # 픽셀 격자 → SVG
├── llm/                 # Gemini · Claude · mock 어댑터, 프롬프트, 응답 검사
└── reader/              # 제타 화면 읽기
tests/                   # 단위·화면·실호출 테스트 (tests/README.md)
```

기술 스택: WXT · React 19 · TypeScript · Chrome Manifest V3 · Zod · Vitest

## 개발 방식

Lightweight Unified Process(Inception → Elaboration → Construction → Transition)로 진행했고, 요구사항·설계 산출물과 결정 기록은 [docs 저장소](https://github.com/zeta-mirror/docs)에 있습니다. Claude Code가 설계·구현을 맡고 개발자가 결정·검증·리뷰를 했습니다. Codex 교차 리뷰는 일정상 2026-12-05에 사후 리뷰로 진행합니다.
