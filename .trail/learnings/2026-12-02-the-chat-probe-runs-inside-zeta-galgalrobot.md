---
title: "The chat probe runs inside Zeta's chat iframes and relays only structure to the top page"
author: Galgalrobot
date: 2026-12-02
branch: feat/3-chat-reader-poc
id: l-6470877f
scope: repo
status: active
src: agent
touches:
  - entrypoints/background.ts
  - entrypoints/zeta.content.ts
---

## Decided
- scene.content.ts matches frame.pingpong.ai (normal chat) and labs.zeta-ai.io (visual novel) with allFrames, because the chat body is rendered in those iframes, not on zeta-ai.io.
- The probe reports tags, attribute names and text lengths only, never message text or the iframe URL, and stops after three reports.
- Its summary goes iframe -> background (runtime.sendMessage) -> tabs.sendMessage(frameId 0) -> zeta.content.ts console, because iframe console logs are not visible from the top page.

## Watch out
- This is a PoC tool. Replace it with the real Chat Reader in Construction and remove the relay if it is no longer needed.

In the code:
- entrypoints/scene.content.ts summarize(); entrypoints/background.ts onMessage relay; entrypoints/zeta.content.ts listener
