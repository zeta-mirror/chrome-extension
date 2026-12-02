---
title: "Load the built extension from the hidden .output/chrome-mv3 folder, not the project root"
author: Galgalrobot
date: 2026-12-02
branch: chore/2-extension-scaffold
id: l-f721e5ae
scope: repo
status: active
src: agent
touches:
  - README.md
---

## Decided
- The unpacked extension to load in Chrome is the build output folder, which is hidden because its parent starts with a dot.

## Tried and ruled out
- Selecting the project root in Chrome's "load unpacked" dialog: Chrome reports the manifest is missing, since manifest.json exists only in the build output.
- Running npm run build from the worktree parent folder: it has no package.json.

## Watch out
- In the macOS folder picker press Cmd+Shift+. to show hidden folders, or Cmd+Shift+G and paste the path. After rebuilding, press reload on the extension card in chrome://extensions.

In the code:
- README.md "크롬에 직접 불러오기"; build output: .output/chrome-mv3/manifest.json
