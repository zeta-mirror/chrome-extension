---
title: "The chat reader collects what the user scrolls past, finds the tab URL through the top frame, and is tested live through a dev-only bridge"
author: Galgalrobot
date: 2026-12-02
branch: feat/11-chat-reader
id: l-8bf39bdd
scope: repo
status: active
src: agent
touches:
  - entrypoints/scene.content.ts
  - entrypoints/background.ts
---

## Decided
- Normal chat: read [role=log] groups [data-key^=message-]; per block, user = ml-auto or avatar inside a button, narration = svg without img, else character with the first span as name; italics become *...*; key = data-key:position, order = data-index*100+position.
- Visual novel: read [data-slot=vn-dialogue-box] > vn-speaker-name / vn-dialogue-text; collect a line once data-streaming is not true; key is a hash of name and text.
- Background cannot read tab URLs without the tabs permission, so getTabInfo asks the zeta-ai.io top-frame content script (zeta/location) for its URL and title instead of adding a permission. The chat title comes from the tab title minus " - 제타"; VN tabs are titled just "제타".
- Background accepts UI requests only when sender.url is an extension page, and reader messages only from frame.pingpong.ai or labs.zeta-ai.io frames.
- A dev bridge (window.postMessage → zeta.content → background) exists only in `wxt build --mode development` (output .output/chrome-mv3-dev); the production build was checked to contain none of it.

## Tried and ruled out
- Reading the VN line from [aria-live]: those live regions belong to the page shell, not the dialogue box.
- Opening chrome://extensions or chrome-extension:// pages from browser automation to reload or drive the extension: both are blocked, hence the dev bridge and the developer pressing reload.

## Watch out
- Live check on 2026-12-03: a normal chat went from 40 to 65 collected messages after scrolling up, ordered correctly. A VN line was captured with its speaker; advancing lines and telling user lines apart in VN are unverified because the VN buttons may regenerate or rewind the story.

In the code:
- lib/reader/normal.ts readNormalChat; lib/reader/vn.ts readVnLine; lib/core/collect.ts mergeMessages; lib/core/reader-inbox.ts; lib/core/handlers.ts browserDeps.getTabInfo, chatTitle; lib/core/dev-bridge.ts
