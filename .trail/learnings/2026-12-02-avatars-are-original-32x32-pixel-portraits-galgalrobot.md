---
title: "Avatars are original 32x32 pixel portraits built from ZBTI rules, in a farm-sim portrait style without copying any game's art"
author: Galgalrobot
date: 2026-12-02
branch: feat/34-pixel
id: l-25b898fc
scope: repo
status: active
src: agent
touches:
  - lib/avatar/emblem.ts
---

## Decided
- The developer asked for handsome, pretty pixel portraits like a farm-sim game's. The portrait is drawn in code on a 32x32 grid (lib/pixel/grid.ts: rect, ellipse, auto outline, run-merged SVG with crispEdges); only the genre style is referenced, no game art or characters.
- Rules: focus x attitude picks background, hair and shirt palettes; drive picks hair (L spiky or swept, F bob or long, variant from a name hash); attitude picks soft eyes and smile (S) or half-lidded eyes, raised brow and smirk (K); focus adds blush (E) or glasses (P); expression adds sparkles (R) or a speech bubble (T). A 16x24 full-body sprite reuses the same look for My House.
- The ZBTI code text was dropped from the picture; the result screen already shows it.

## Watch out
- The sprite does not show the expression axis, so only 8 of 16 types differ there; the test checks at least 8.

In the code:
- lib/avatar/emblem.ts emblemGrid, spriteSvg; tests/core/emblem.test.ts
