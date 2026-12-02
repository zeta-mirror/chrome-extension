# AGENTS.md — zeta-mirror/chrome-extension

Claude Code와 Codex가 이 저장소에서 작업할 때 먼저 읽는 파일이다.

## 이 저장소

ZETA MIRROR 크롬 익스텐션 코드다. 요구사항·설계·협업 규칙은 `zeta-mirror/docs`에 있다 (로컬: `~/Desktop/zeta/docs`).

- 협업 규칙: docs의 `conventions/agent-collaboration.md`, `conventions/git-workflow.md`
- 구성요소와 frontend / core 경계: docs의 `01-inception/conceptual-architecture.md`
- 시스템 오퍼레이션: docs의 `01-inception/use-case-specification.md` 7장

## 반드시 지킬 것

- `main`에 직접 Push하지 않는다. Issue 단위 브랜치 → PR(`Closes #n`) → Human이 Squash Merge. 에이전트는 병합하지 않는다.
- 자기 worktree(`~/Desktop/zeta/chrome-extension-wt/<branch>`)에서만 작업한다.
- `package.json`·lockfile, `wxt.config.ts`, 공통 메시지 계약 파일은 Shared Memory에 `[lock]`을 남긴 뒤 한 PR에서만 바꾼다.
- 제타의 비공개 API와 인증 토큰에 접근하지 않는다. 화면에 보이는 내용만 읽는다.
- API 키, `.env` 값, 실제 사용자 대화는 커밋하지 않는다.
- PR 전에 `npm run compile`, `npm test`, `npm run build`, `trail check`를 실행하고 결과를 PR에 적는다.

<!-- trail:start -->
## Trail — repo context graph

This repo is indexed in `.trail/cache/`: small linked markdown nodes that explain each
system and carry exact file:line spans, kept in sync with the code through git.

For ANY task here — understanding how something works, finding where code lives,
or scoping a change — get context from the graph before grepping or opening
source files. Re-ask freely (it's cheap) and reuse literal identifiers you
already have (symbol, error string, file name) as the query. New to this repo?
Run `trail map` first — a token-budgeted orientation (dir clusters, hubs,
hotspots), no LLM, no key.

- Run `trail ask "<your question>" --source` → ranked nodes with the relevant
  code spans inlined (each hit's ≤8-line crux by default; `--full` for whole
  definitions when the crux isn't enough). Match the tool to the task shape:
  for understanding or editing, the top node IS the answer — cite its
  `covers:` file:line spans and edit straight from `--source`. For
  exhaustive tasks ("every occurrence / every caller of this pattern"), ranked
  results are top-N, not complete — run `trail grep "<literal>"` instead
  (exhaustive over indexed files, grouped by enclosing symbol), falling back
  to raw `grep -rn` only for unindexed files.
- `trail skeleton <file>` → every definition's signature + span, ~10× cheaper
  than reading the file; use it to skim an API surface.
- `trail callers <symbol>` gives precomputed, exact edges — who calls this.
  Add `--direction out` for what it calls, or `--depth N` to walk
  transitively for the full blast radius. For structural questions, skip
  ranking and use this directly.
- Or browse: `.trail/cache/INDEX.md` lists every node; follow the links.
- Monorepos and folders of multiple repos rank fairly across sub-projects —
  hits carry `[scope/]` labels naming which one they're from. Narrow with
  `trail ask "<task>" --in <scope>/` once you know where you're working.

If a returned span is truncated ("+N more lines"), open the file at that exact
range before finalizing. Only open source files when a node genuinely lacks a
needed detail, and then at the exact file:line the node points to — never
re-read whole files.

After big code changes, refresh the graph with `trail build` (deterministic,
no API key, $0).
<!-- trail:end -->
