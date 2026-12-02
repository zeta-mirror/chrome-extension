---
title: "Extension skeleton uses a side panel opened from the toolbar, with minimal permissions and no env-based API key"
author: Galgalrobot
date: 2026-12-02
branch: chore/2-extension-scaffold
id: l-76a99f8a
scope: repo
status: active
src: agent
touches:
  - wxt.config.ts
  - vitest.config.ts
  - entrypoints/background.ts
---

## Decided
- Generated from the WXT react template, then replaced the popup with a sidepanel entrypoint; the background sets openPanelOnActionClick so the toolbar icon opens the side panel.
- Manifest permissions are only sidePanel and storage. LLM API host permissions are added when the provider is chosen (docs#17).
- The Zeta content script is named zeta.content.ts and matches zeta-ai.io and its subdomains; reading logic belongs to the chat reader PoC.
- No .env API key: users enter their own key in the UI (BYOK), so .env files are only git-ignored.
- Firefox scripts and web-ext were dropped because the target is Chrome only.

## Tried and ruled out
- Importing WxtVitest from 'wxt/testing': WXT 0.21.5 exports it from 'wxt/testing/vitest-plugin'.

## Watch out
- The icons are still the WXT template icons; replace them before release.

In the code:
- wxt.config.ts manifest block; entrypoints/background.ts; entrypoints/zeta.content.ts; vitest.config.ts
