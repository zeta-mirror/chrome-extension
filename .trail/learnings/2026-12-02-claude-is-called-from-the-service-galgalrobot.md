---
title: "Claude is called from the service worker with the user's key, and live calls are deferred until credits are bought"
author: Galgalrobot
date: 2026-12-02
branch: feat/docs17-claude-call-poc
id: l-34687209
scope: repo
status: active
src: agent
touches:
  - wxt.config.ts
---

## Decided
- The LLM client is @anthropic-ai/sdk created per call with the user's stored key and dangerouslyAllowBrowser: true, because the extension has no backend (BYOK). It runs in the background service worker; the side panel only sends a message.
- Requests use client.beta.messages.parse with betaZodOutputFormat for JSON, the server-side-fallback-2026-07-01 beta with fallbacks: 'default', model claude-opus-5-5, effort low for the ping.
- Errors are mapped to Korean messages by SDK error class; the key never appears in logs, responses or errors.
- The developer chose to finish development in a mock mode and run live Claude calls only after buying API credits; ChatGPT and Gemini consumer subscriptions do not include API access.

## Tried and ruled out
- zodOutputFormat from 'helpers/zod' with the beta parse: the beta namespace needs betaZodOutputFormat from 'helpers/beta/zod'.

## Watch out
- The live call path (including the Korean tokens-per-character sample) has not run yet; it is tracked as a separate test issue.
- The SDK makes background.js about 500 kB.

In the code:
- lib/llm/claude.ts pingClaude(); entrypoints/background.ts 'zeta-mirror/llm-ping' handler; wxt.config.ts host_permissions api.anthropic.com
