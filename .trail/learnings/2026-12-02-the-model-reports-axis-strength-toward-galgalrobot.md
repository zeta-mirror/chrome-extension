---
title: "The model reports axis strength toward the pole it chose, and the code converts it to a left-pole score"
author: Galgalrobot
date: 2026-12-02
branch: feat/30-my-house
id: l-d893cb48
scope: repo
status: active
src: agent
touches:
  - lib/llm/schemas.ts
  - lib/llm/prompts.ts
---

## Decided
- The LLM schema field score now means "how clearly the chosen pole wins" (50-100). normalizeAnalysis clamps it and stores the left-pole (L/E/R/S) score as strength or 100 - strength.

## Tried and ruled out
- Asking for a 0-100 score toward the first pole: in a live Gemini run (LPTK) the model returned high scores for the chosen B poles, so the dots sat on the wrong side (P, T, K shown near E, R, S).

## Watch out
- Live check after the fix: LETK with dots on L and E at left and T and K at right.

In the code:
- lib/llm/schemas.ts normalizeAnalysis axes; lib/llm/prompts.ts ANALYSIS_SYSTEM axes rule
