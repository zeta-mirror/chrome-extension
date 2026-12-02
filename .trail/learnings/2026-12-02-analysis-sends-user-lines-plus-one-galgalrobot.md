---
title: "Analysis sends user lines plus one preceding context line, and a synthetic live test proves the Gemini schema end to end"
author: Galgalrobot
date: 2026-12-02
branch: feat/13-analysis
id: l-d27fb4ce
scope: repo
status: active
src: agent
---

## Decided
- buildAnalysisInput keeps every user message in full and, for each, the single character or narration message right before it cut to 300 chars, deduped by key; chats without user lines are dropped; roomId never enters the input.
- analysis/run saves the result and a fresh AvatarState (generated = current) and clears the Mirror Chat session, because a new avatar starts a new conversation.
- validateAvatar trims fields, enforces AVATAR_LIMITS and names every bad field in the INVALID_INPUT message.
- tests/live/gemini.live.test.ts runs only with GEMINI_API_KEY and uses a synthetic chat. On 2026-12-03 it returned LPRK in about 2.8 s (served as gemini-3.5-flash-lite) with three valid evidence quotes; a Mirror reply took about 1.1 s.

## Watch out
- Live tests spend the developer's quota; never feed them real user chats.

In the code:
- lib/core/analysis.ts buildAnalysisInput, buildPreview, runAnalysis, validateAvatar; lib/core/handlers.ts analysis/* and avatar/save
