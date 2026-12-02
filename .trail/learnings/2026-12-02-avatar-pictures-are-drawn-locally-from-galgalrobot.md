---
title: Avatar pictures are drawn locally from the ZBTI code because the Gemini free tier allows zero image generations
author: Galgalrobot
date: 2026-12-02
branch: feat/28-avatar-emblem
id: l-27f88191
scope: repo
status: active
src: agent
---

## Decided
- emblemSvg draws a deterministic SVG: focus×attitude picks the gradient, drive picks the mirror frame (L pointed arch, F oval), expression picks the accent (R sparkles, T speech bubble), name and personality seed the dot pattern; the name's first character sits in the frame.
- It is shown in the result card, a live preview in the avatar editor, and the Mirror Chat header; nothing extra is sent anywhere.

## Tried and ruled out
- Gemini image models (gemini-2.5-flash-image, gemini-3.1-flash-image) with the developer's free key: HTTP 429 with free-tier limit 0, so AI images need a paid key. Left as a possible paid-key option.

## Watch out
- Escape the name before putting it in SVG text; tests cover it.

In the code:
- lib/avatar/emblem.ts emblemSvg, emblemDataUrl; tests/core/emblem.test.ts
