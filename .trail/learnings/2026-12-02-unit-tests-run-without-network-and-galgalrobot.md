---
title: Unit tests run without network and the live Gemini test is a separate opt-in script
author: Galgalrobot
date: 2026-12-02
branch: test/18-unit-tests
id: l-24305f51
scope: repo
status: active
src: agent
---

## Decided
- npm test never calls external services; tests/live runs only through npm run test:live with GEMINI_API_KEY and uses synthetic chats.
- tests/README.md maps each test file to the issue and design section it protects, so reviewers (Codex on 12/05) can find coverage quickly.

In the code:
- tests/README.md; package.json scripts test, test:live
