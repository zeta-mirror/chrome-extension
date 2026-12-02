---
title: "Avatars are drawn as ZBTI character faces, users can set a local-only profile photo, and My House is a furnished room"
author: Galgalrobot
date: 2026-12-02
branch: feat/30-my-house
id: l-3f0bc5d9
scope: repo
status: active
src: agent
touches:
  - lib/avatar/emblem.ts
  - lib/core/handlers.ts
---

## Decided
- After developer feedback that a single letter was not a character, emblemSvg draws a face: drive picks hair (L spiky, F neat bangs), attitude picks eyes and mouth (S smiling, K haughty with raised brow), focus adds blush (E) or glasses (P), expression adds sparkles (R) or a speech bubble (T).
- avatar/setImage stores a 256px square JPEG data URL (png/jpeg/webp data URLs only, at most 400k chars) on AvatarState.image, outside AvatarProfile, so it never reaches the LLM; a test asserts Mirror input has no data:image.
- My House renders a room (striped wall, shelf, wooden floor); row 0 shows items as wall frames, row 1 on the shelf, row 2 on a rug; the item list is a tile catalog. The developer's reference was a game housing screen; only the layout idea was used, the art is original CSS.
- If the result or avatar disappears (data deleted), the ZBTI tab falls back to the collect view instead of rendering nothing.
- addCurrent tells the user to refresh the Zeta tab when the top-frame script is missing (right after install or update) and to open a chat room when on the room list.

In the code:
- lib/avatar/emblem.ts; entrypoints/sidepanel/image.ts toAvatarDataUrl; entrypoints/sidepanel/ui.tsx AvatarImage; views/HouseView.tsx; lib/core/handlers.ts avatar/setImage, house/*, chats/addCurrent messages
