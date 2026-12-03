---
title: "README screenshots are taken in mock mode with a made-up chat, never a real one"
author: Galgalrobot
date: 2026-12-03
branch: docs/readme-step-screenshots
id: l-c2fe49b9
scope: repo
status: active
src: agent
touches:
  - docs/screenshots/install-extensions.png
  - entrypoints/sidepanel/views/ConsentView.tsx
---

## Decided
- Every README/설명서 screenshot of the side panel is taken in mock mode with a synthetic chat ("비 오는 날의 서점"), so no real user conversation ever lands in the repo or in submitted documents.
- Install steps follow the current Chrome button label "압축해제된 확장 프로그램 로드"; the older "…을 로드합니다" is mentioned as an alternative.

## Watch out
- After UI changes, re-shoot the step images so the README does not drift from the screens; check button wording against the views before writing it in the README.
- headless Chrome needs `--headless=new` to load an extension; developer mode on chrome://extensions is toggled through shadow DOM (extensions-manager → extensions-toolbar → #devMode).

In the code:
- Images: docs/screenshots/install-extensions.png, step-collect/consent/result/avatar/mirror/house.png
- Shot recipe: Playwright launchPersistentContext with --load-extension=.output/chrome-mv3, open chrome-extension://<id>/sidepanel.html, seed chrome.storage.local with 'zm:chats' (synthetic) and 'zm:settings' {provider:'mock'}, viewport 420x860 @2x.
- Labels checked in entrypoints/sidepanel/views/ConsentView.tsx, ResultView.tsx, AvatarEditor.tsx, HouseView.tsx
