---
title: "Adapters return raw JSON and the core validates it, so evidence quotes that are not in the user's own lines are dropped"
author: Galgalrobot
date: 2026-12-02
branch: feat/12-llm-gateway
id: l-ad99a86e
scope: repo
status: active
src: agent
touches:
  - lib/llm/claude.ts
---

## Decided
- LlmProvider.analyze returns { model, modelVersion, raw }; normalizeAnalysis (Zod) is the single place that validates and cleans output for every provider.
- The ZBTI code is rebuilt from the axis poles in ZBTI_AXES order instead of trusting the model's code; scores are clamped to 0-100.
- Evidence is kept only when its chatId/messageKey points at a [user] line in the input and the quote is a literal substring of that line, so invented or character-line quotes disappear.
- Gemini is called by REST with the key only in the x-goog-api-key header; HTTP errors map to LLM_* codes (400 with API_KEY_INVALID counts as LLM_AUTH); SAFETY-like finish reasons map to LLM_REFUSED.
- assertAllowed: mock needs neither key nor consent (nothing leaves the browser); real providers need a key and consent for that same provider.
- Claude reuses the Gemini schema converted to lowercase JSON Schema with additionalProperties false; it is still unverified live.

## Watch out
- MockProvider.failNext is a static hook for tests and demos of error states; reset it after use.

In the code:
- lib/llm/schemas.ts normalizeAnalysis, GEMINI_ANALYSIS_SCHEMA; lib/llm/gemini.ts GeminiProvider, mapHttpError; lib/core/gateway.ts assertAllowed, getProvider
