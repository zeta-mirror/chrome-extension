---
title: UI and core talk only through typed request messages that return a Result with Korean error messages
author: Galgalrobot
date: 2026-12-02
branch: feat/docs18-contract-types
id: l-663e5854
scope: repo
status: active
src: agent
---

## Decided
- RequestMap maps each request type to [payload, response data]; request() wraps runtime.sendMessage and always resolves to Result<T> with an ErrorCode and a user-facing Korean message.
- Settings (with apiKey) never leaves the background; the UI only gets SettingsView with a masked key. Content scripts only exchange ReaderMessage types.
- LlmProvider (gemini, claude, mock) exposes analyze() and reply(); adapters convert provider failures to LLM_* codes.
- ZBTI axes live in the ZBTI_AXES constant because the type system is still a draft awaiting the developer.

In the code:
- lib/contract/messages.ts RequestMap, request(); lib/contract/model.ts STORAGE_KEYS, COLLECT_CHAR_LIMIT, ZBTI_AXES, AVATAR_LIMITS; lib/llm/provider.ts
