import { describe, expect, it } from 'vitest';
import { COLLECT_CHAR_LIMIT, MESSAGE_CHAR_LIMIT, type CollectedChat } from '@/lib/contract/model';
import { mergeMessages } from '@/lib/core/collect';

const base = (over: Partial<CollectedChat> = {}): CollectedChat => ({
  id: 'c1', mode: 'chat', roomId: 'r', title: '', status: 'collecting', messages: [], charCount: 0, createdAt: '', updatedAt: '', ...over,
});

describe('mergeMessages', () => {
  it('중복 key는 한 번만 담고, 화면 순서로 정렬한다', () => {
    const chats = [base()];
    mergeMessages(chats, 'c1', { mode: 'chat', title: '제목' }, [
      { key: 'b', speaker: 'user', text: '둘', order: 2 },
      { key: 'a', speaker: 'character', text: '하나', order: 1 },
    ], 'now');
    const r = mergeMessages(chats, 'c1', { mode: 'chat', title: '' }, [{ key: 'a', speaker: 'character', text: '하나', order: 1 }], 'now');
    expect(r.added).toBe(0);
    expect(chats[0]!.messages.map((m) => m.key)).toEqual(['a', 'b']);
    expect(chats[0]!.title).toBe('제목');
    expect(chats[0]!.charCount).toBe(3);
  });

  it('긴 메시지는 4,000자로 자른다', () => {
    const chats = [base()];
    mergeMessages(chats, 'c1', { mode: 'chat', title: '' }, [{ key: 'a', speaker: 'user', text: 'x'.repeat(5000) }], 'now');
    expect(chats[0]!.messages[0]!.text).toHaveLength(MESSAGE_CHAR_LIMIT);
  });

  it('전체 상한을 넘기면 멈추고 status=limit', () => {
    const chats = [base({ id: 'other', status: 'stopped', charCount: COLLECT_CHAR_LIMIT - 5 }), base()];
    const r = mergeMessages(chats, 'c1', { mode: 'chat', title: '' }, [
      { key: 'a', speaker: 'user', text: '1234' },
      { key: 'b', speaker: 'user', text: '5678' },
    ], 'now');
    expect(r).toMatchObject({ added: 1, limitReached: true });
    expect(chats[1]!.status).toBe('limit');
  });

  it('수집 중이 아닌 채팅에는 담지 않는다', () => {
    const chats = [base({ status: 'stopped' })];
    expect(mergeMessages(chats, 'c1', { mode: 'chat', title: '' }, [{ key: 'a', speaker: 'user', text: 'x' }], 'now').added).toBe(0);
  });
});
