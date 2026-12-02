---
title: "The side panel drives every step through contract requests, shows consent before any external send, and Mirror Chat saves turns only on success"
author: Galgalrobot
date: 2026-12-02
branch: feat/14-side-panel
id: l-f0aebcd3
scope: repo
status: active
src: agent
touches:
  - entrypoints/sidepanel/App.tsx
---

## Decided
- App holds tab (ZBTI, Mirror Chat, 설정) and ZBTI step (collect, consent, running, result, avatar); all data comes from request() and chats/updated notifications refresh the list.
- The consent screen always appears before analysis and lists provider, model and scope; with mock it only confirms. Mirror Chat shows its own consent card instead of silently giving consent.
- ZBTI axes show a dot on a centered bar at (100 - score)% so the chosen pole is visually on its side; a filled bar from the left misread F as L.
- mirror/send stores the user turn and the reply only after the provider succeeds; the UI keeps the typed text on failure for a retry; only the last 20 turns are sent.
- Destructive actions use a two-press ConfirmButton instead of window.confirm.

In the code:
- entrypoints/sidepanel/App.tsx; views/CollectView.tsx, ConsentView.tsx, ResultView.tsx, AvatarEditor.tsx, MirrorView.tsx, SettingsView.tsx; lib/core/mirror.ts sendMirrorMessage
