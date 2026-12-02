---
title: "Background answers only side-panel requests, keeps the API key masked, and locks storage away from content scripts"
author: Galgalrobot
date: 2026-12-02
branch: feat/10-background-core
id: l-b88d8c28
scope: repo
status: active
src: agent
---

## Decided
- background.ts dispatches only messages whose type is in the contract and only from extension pages: requests with sender.tab (content scripts) are ignored, so a compromised page script cannot ask for settings.
- On startup the background calls storage.local.setAccessLevel(TRUSTED_CONTEXTS) so content scripts cannot read the API key; the reader talks to background by messages only.
- Handlers take injectable deps (getTabUrl, sendToTab, now, newId) so unit tests run on WXT's fakeBrowser without real tabs.
- chats/addCurrent reads the tab URL to get mode and roomId (zeta-ai.io/<lang>/rooms/<uuid>, zeta-labs?to=/<lang>/vn/rooms/<uuid>, labs.zeta-ai.io/<lang>/vn/rooms/<uuid>), dedupes by roomId and sends reader/start to all frames.
- data/delete 'all' clears chats, analysis, avatar and mirror but keeps the API key and consent.
- Unimplemented analysis/avatar/mirror handlers return '아직 준비 중인 기능이에요.' until #13, #15, #16.

## Watch out
- setAccessLevel on storage.local is typed for all areas but not yet verified in a running Chrome; check it when the side panel UI lands.
- The tab-to-chat map for reader/stop is in memory; it resets if the service worker restarts.

In the code:
- lib/core/router.ts isRequest, handleRequest; lib/core/handlers.ts handlers, browserDeps; lib/core/store.ts restrictToTrustedContexts; lib/core/zeta-url.ts parseZetaChatUrl
