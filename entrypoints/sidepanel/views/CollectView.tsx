// ZBTI 탭 1단계: 채팅 담기 (UC-01 1~5)
import type { AppError } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import { COLLECT_CHAR_LIMIT, type ChatSummary } from '@/lib/contract/model';
import { ErrorBanner } from '../ui';

const STATUS_LABEL = { collecting: '담는 중', stopped: '멈춤', limit: '상한 도달' } as const;

export function CollectView({ chats, error, setError, reload, onAnalyze }: {
  chats: ChatSummary[];
  error: AppError | null;
  setError: (e: AppError | null) => void;
  reload: () => void;
  onAnalyze: () => void;
}) {
  const total = chats.reduce((s, c) => s + c.charCount, 0);
  const canAnalyze = chats.some((c) => c.messageCount > 0);

  const addCurrent = async () => {
    setError(null);
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) return setError({ code: 'NOT_ZETA_CHAT', message: '제타 채팅 화면에서 다시 시도해 주세요.' });
    const res = await request('chats/addCurrent', { tabId: tab.id });
    if (!res.ok) setError(res.error);
    reload();
  };

  const act = async (type: 'chats/stop' | 'chats/remove', chatId: string) => {
    const res = await request(type, { chatId });
    if (!res.ok) setError(res.error);
    reload();
  };

  return (
    <section>
      <p className="hint">
        제타에서 채팅을 열고 <b>이 채팅 담기</b>를 누른 뒤, 분석하고 싶은 부분을 스크롤하며 읽어 주세요. 비주얼 노벨은 플레이하는 동안 화면에
        나온 대사가 담겨요. 내가 본 메시지만 담기고, 확장 프로그램이 대신 스크롤하거나 누르지 않아요.
      </p>
      <button className="primary wide" onClick={addCurrent}>
        이 채팅 담기
      </button>
      <ErrorBanner error={error} />

      <h3>
        담긴 채팅 <span className="muted">{chats.length}개</span>
      </h3>
      {chats.length === 0 && <p className="empty">아직 담긴 채팅이 없어요.</p>}
      <ul className="chat-list">
        {chats.map((c) => (
          <li key={c.id} className="chat-item">
            <div className="chat-main">
              <b>{c.title || (c.mode === 'vn' ? '비주얼 노벨 채팅' : '제목 없는 채팅')}</b>
              <span className="badge">{c.mode === 'vn' ? '비주얼 노벨' : '일반 채팅'}</span>
              <span className={`badge ${c.status}`}>{STATUS_LABEL[c.status]}</span>
            </div>
            <div className="muted">
              메시지 {c.messageCount}개 · {c.charCount.toLocaleString()}자
            </div>
            {c.error && <div className="banner error small">채팅을 읽지 못했어요. 페이지를 새로고침한 뒤 다시 담아 주세요.</div>}
            <div className="row">
              {c.status === 'collecting' && (
                <button className="ghost" onClick={() => act('chats/stop', c.id)}>
                  담기 멈추기
                </button>
              )}
              <button className="ghost danger" onClick={() => act('chats/remove', c.id)}>
                빼기
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="meter" aria-label="담긴 분량">
        <div className="meter-fill" style={{ width: `${Math.min(100, (total / COLLECT_CHAR_LIMIT) * 100)}%` }} />
      </div>
      <p className="muted small">
        {total.toLocaleString()} / {COLLECT_CHAR_LIMIT.toLocaleString()}자
      </p>

      <button className="primary wide" disabled={!canAnalyze} onClick={onAnalyze}>
        ZBTI 분석 시작
      </button>
    </section>
  );
}
