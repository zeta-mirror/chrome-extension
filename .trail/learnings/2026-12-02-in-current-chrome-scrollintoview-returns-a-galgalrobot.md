---
title: "In current Chrome scrollIntoView returns a Promise, so a React effect must not return its result"
author: Galgalrobot
date: 2026-12-02
branch: feat/14-side-panel
id: l-00fdd193
scope: repo
status: active
src: agent
---

## Decided
- Effects are written with a block body and `void` for any call whose return value is not a cleanup function.
- The side panel is wrapped in an ErrorBoundary that shows a Korean notice plus the error message and component stack instead of a blank panel; it is what exposed this bug.

## Tried and ruled out
- Reproducing with happy-dom: its scrollIntoView returns undefined, so the same flow passed in tests. The regression test now stubs scrollIntoView to return a Promise.

## Watch out
- The Mirror Chat tab went blank with "n is not a function" in MirrorView: `useEffect(() => ref.current?.scrollIntoView(...))` returned a Promise and React called it as the effect cleanup.
- Reloading the extension while the side panel is open also blanks the panel; close and reopen it before judging a bug.

In the code:
- entrypoints/sidepanel/views/MirrorView.tsx scroll effect; entrypoints/sidepanel/ErrorBoundary.tsx; tests/ui/mirror.test.tsx
