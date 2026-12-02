---
title: "My House is an 8x6 pixel room that the AI themes from the chat, and the user rearranges furniture, keepsakes and the character"
author: Galgalrobot
date: 2026-12-02
branch: feat/35-pixel-room
id: l-0e42176b
scope: repo
status: active
src: agent
touches:
  - entrypoints/sidepanel/views/HouseView.tsx
  - lib/llm/schemas.ts
---

## Decided
- Developer asked for a farm-sim style room with their character, decorated first by AI (for example a bar if the chat was in a bar), then rearranged by the user. Only the genre feel was referenced; the wall, floor and 23 furniture sprites are original pixel art drawn in code.
- The analysis response carries room.theme (bar, cafe, library, bedroom, studio, garden; Gemini enum) and a short reason, so there is no extra LLM call. Unknown or missing theme falls back to library.
- Each theme has a hand-made preset (furniture, character spot, six keepsake spots). house/reset rebuilds any theme's preset but keeps the AI recommendation and the keepsakes.
- Layout rules live in one pure function (layoutError) used by both the UI (instant hint) and the handler (final check): wall items only in the top 2 rows, floor items below, no overlap except rugs, character on a free floor tile, at most 40 objects, keepsakes once each.
- A keepsake hung on the wall is drawn as a frame and on the floor as a pedestal, with its emoji on top.

## Watch out
- 1.1.0 saved a 3x3 slots house; loadHouse converts it to the library preset with the same keepsakes so the new view never sees the old shape.
- Live Gemini check with a synthetic rainy-bookstore chat returned library with a reason.

In the code:
- lib/house/catalog.ts FURNITURE, PRESETS, layoutError, objectAt; lib/pixel/room.ts roomSvg, SPRITES; lib/core/handlers.ts loadHouse, house/save, house/reset; tests/core/house.test.ts
