// LLM 응답 스키마와 후처리 (data-model.md 2.3·2.4·3장, NFR-08).
import { z } from 'zod';
import { AVATAR_LIMITS, MEMORY_LIMITS, ROOM_THEMES, ZBTI_AXES, type RoomTheme, type AvatarProfile, type Evidence, type MemoryItem, type ZbtiResult } from '@/lib/contract/model';
import { AppFailure } from '@/lib/core/errors';
import type { AnalysisInput } from './provider';

const AXIS_NAMES = ZBTI_AXES.map((a) => a.axis) as [string, ...string[]];

export const AnalysisLlmSchema = z.object({
  zbti: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    axes: z
      .array(
        z.object({
          axis: z.enum(AXIS_NAMES),
          pole: z.string().min(1).max(1),
          score: z.number(),
          reason: z.string(),
        }),
      )
      .length(4),
  }),
  evidence: z.array(z.object({ chatId: z.string(), messageKey: z.string(), quote: z.string(), reason: z.string() })),
  memories: z
    .array(z.object({ emoji: z.string(), name: z.string(), description: z.string(), chatId: z.string(), messageKey: z.string(), quote: z.string() }))
    .default([]),
  room: z.object({ theme: z.string(), reason: z.string() }).optional(),
  avatar: z.object({
    name: z.string().min(1),
    personality: z.array(z.string()).min(1),
    tone: z.string().min(1),
    basics: z.string().optional(),
    appearance: z.string().optional(),
    relationship: z.string().optional(),
    setting: z.string().optional(),
  }),
});

export type AnalysisLlmOutput = z.infer<typeof AnalysisLlmSchema>;

/** Gemini responseSchema (OpenAPI 부분집합) */
export const GEMINI_ANALYSIS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    zbti: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        summary: { type: 'STRING' },
        axes: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              axis: { type: 'STRING', enum: AXIS_NAMES },
              pole: { type: 'STRING' },
              score: { type: 'INTEGER' },
              reason: { type: 'STRING' },
            },
            required: ['axis', 'pole', 'score', 'reason'],
          },
        },
      },
      required: ['title', 'summary', 'axes'],
    },
    evidence: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { chatId: { type: 'STRING' }, messageKey: { type: 'STRING' }, quote: { type: 'STRING' }, reason: { type: 'STRING' } },
        required: ['chatId', 'messageKey', 'quote', 'reason'],
      },
    },
    memories: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          emoji: { type: 'STRING' },
          name: { type: 'STRING' },
          description: { type: 'STRING' },
          chatId: { type: 'STRING' },
          messageKey: { type: 'STRING' },
          quote: { type: 'STRING' },
        },
        required: ['emoji', 'name', 'description', 'chatId', 'messageKey', 'quote'],
      },
    },
    room: {
      type: 'OBJECT',
      properties: {
        theme: { type: 'STRING', format: 'enum', enum: [...ROOM_THEMES] },
        reason: { type: 'STRING' },
      },
      required: ['theme', 'reason'],
    },
    avatar: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING' },
        personality: { type: 'ARRAY', items: { type: 'STRING' } },
        tone: { type: 'STRING' },
        basics: { type: 'STRING' },
        appearance: { type: 'STRING' },
        relationship: { type: 'STRING' },
        setting: { type: 'STRING' },
      },
      required: ['name', 'personality', 'tone'],
    },
  },
  required: ['zbti', 'evidence', 'memories', 'room', 'avatar'],
} as const;

const cut = (text: string | undefined, max: number) => (text ? text.trim().slice(0, max) : undefined);

/**
 * 스키마 검사 후 결과를 다듬는다.
 * - 축은 4개 모두 한 번씩, 극은 해당 축의 두 글자 중 하나여야 한다.
 * - 코드는 축 순서대로 극을 이어 만든다 (LLM이 쓴 코드를 믿지 않는다).
 * - 근거는 실제 입력의 사용자 메시지에 있는 문장만 남긴다.
 * - 아바타 항목은 길이 제한에 맞춰 자른다.
 */
export function normalizeAnalysis(
  raw: unknown,
  input: AnalysisInput,
): {
  zbti: ZbtiResult;
  evidence: Evidence[];
  avatar: AvatarProfile;
  memories: Omit<MemoryItem, 'id'>[];
  room: { theme: RoomTheme; reason: string };
} {
  const parsed = AnalysisLlmSchema.safeParse(raw);
  if (!parsed.success) throw new AppFailure('LLM_BAD_RESPONSE');
  const out = parsed.data;

  // LLM의 score는 "고른 극 쪽으로 기운 정도"(50~100)로 받는다. 저장은 첫 번째 극(A) 쪽 정도(0~100)로 바꾼다.
  // (점수 방향을 모델이 헷갈리지 않게: 2026-12-03 실제 결과에서 B극인데 높은 점수를 준 사례)
  const axes = ZBTI_AXES.map(({ axis, poles }) => {
    const found = out.zbti.axes.find((a) => a.axis === axis);
    const pole = found?.pole.toUpperCase();
    if (!found || !pole || !(poles as readonly string[]).includes(pole)) throw new AppFailure('LLM_BAD_RESPONSE');
    const strength = Math.max(50, Math.min(100, Math.round(found.score)));
    return { axis, pole, score: pole === poles[0] ? strength : 100 - strength, reason: found.reason.trim() };
  });

  const userLines = new Map<string, { chatId: string; text: string }>();
  for (const chat of input.chats) {
    for (const line of chat.lines) if (line.speaker === 'user') userLines.set(`${chat.chatId}::${line.key}`, { chatId: chat.chatId, text: line.text });
  }
  const evidence = out.evidence
    .map((e) => ({ ...e, quote: e.quote.trim().slice(0, 120) }))
    .filter((e) => {
      const line = userLines.get(`${e.chatId}::${e.messageKey}`);
      return Boolean(line && e.quote && line.text.includes(e.quote));
    })
    .slice(0, 8);

  const avatar: AvatarProfile = {
    name: cut(out.avatar.name, AVATAR_LIMITS.name) ?? '',
    personality: out.avatar.personality
      .map((p) => p.trim().slice(0, AVATAR_LIMITS.personalityItem))
      .filter(Boolean)
      .slice(0, AVATAR_LIMITS.personalityCount),
    tone: cut(out.avatar.tone, AVATAR_LIMITS.tone) ?? '',
    basics: cut(out.avatar.basics, AVATAR_LIMITS.basics),
    appearance: cut(out.avatar.appearance, AVATAR_LIMITS.appearance),
    relationship: cut(out.avatar.relationship, AVATAR_LIMITS.relationship),
    setting: cut(out.avatar.setting, AVATAR_LIMITS.setting),
  };
  if (!avatar.name || avatar.personality.length === 0 || !avatar.tone) throw new AppFailure('LLM_BAD_RESPONSE');

  // 추억 아이템: 인용은 입력의 어느 줄(사용자·맥락)이든 실제로 있는 문장이어야 한다
  const allLines = new Map<string, string>();
  for (const chat of input.chats) for (const line of chat.lines) allLines.set(`${chat.chatId}::${line.key}`, line.text);
  const memories = out.memories
    .map((m) => ({
      emoji: Array.from(m.emoji.trim()).slice(0, 2).join('') || '✨',
      name: m.name.trim().slice(0, MEMORY_LIMITS.name),
      description: m.description.trim().slice(0, MEMORY_LIMITS.description),
      chatId: m.chatId,
      messageKey: m.messageKey,
      quote: m.quote.trim().slice(0, MEMORY_LIMITS.quote),
    }))
    .filter((m) => m.name && m.quote && (allLines.get(`${m.chatId}::${m.messageKey}`) ?? '').includes(m.quote))
    .slice(0, MEMORY_LIMITS.count);

  return {
    zbti: { code: axes.map((a) => a.pole).join(''), title: out.zbti.title.trim(), summary: out.zbti.summary.trim(), axes },
    evidence,
    avatar,
    memories,
    room: {
      theme: (ROOM_THEMES as readonly string[]).includes(out.room?.theme ?? '') ? (out.room!.theme as RoomTheme) : 'library',
      reason: (out.room?.reason ?? '').trim().slice(0, 60),
    },
  };
}
