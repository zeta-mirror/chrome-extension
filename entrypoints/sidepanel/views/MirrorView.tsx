// Mirror Chat (UC-03, S6)
import { useEffect, useRef, useState } from 'react';
import type { AppError } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import type { AvatarState, MirrorTurn } from '@/lib/contract/model';
import { emblemDataUrl } from '@/lib/avatar/emblem';
import { ErrorBanner, Spinner } from '../ui';

export function MirrorView({ avatar, code, providerName, onNeedConsent, onGoSettings, onGoZbti }: {
  avatar: AvatarState | null;
  code: string;
  providerName: string;
  onNeedConsent: () => Promise<void>;
  onGoSettings: () => void;
  onGoZbti: () => void;
}) {
  const [turns, setTurns] = useState<MirrorTurn[]>([]);
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [ready, setReady] = useState(false);
  const [needConsent, setNeedConsent] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const start = async () => {
    setError(null);
    const res = await request('mirror/start', undefined);
    if (!res.ok) {
      if (res.error.code === 'CONSENT_REQUIRED') return setNeedConsent(true);
      return setError(res.error);
    }
    setNeedConsent(false);
    setTurns(res.data.turns);
    setReady(true);
  };

  useEffect(() => {
    if (avatar) void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatar?.updatedAt]);

  useEffect(() => {
    // 최신 Chrome의 scrollIntoView는 Promise를 돌려준다. effect가 그 값을 돌려주면 React가 정리 함수로 호출하다 오류가 난다.
    void bottom.current?.scrollIntoView({ block: 'end' });
  }, [turns, pending]);

  if (!avatar) {
    return (
      <section>
        <p className="empty">먼저 ZBTI 분석을 받으면 나를 닮은 아바타가 생겨요.</p>
        <button className="primary wide" onClick={onGoZbti}>
          ZBTI 분석하러 가기
        </button>
      </section>
    );
  }

  if (needConsent) {
    return (
      <section className="card">
        <h3>외부 AI로 보내기 전에 확인해 주세요</h3>
        <ul className="scope">
          <li>보내는 곳: {providerName}</li>
          <li>아바타 설정과 내가 보낸 메시지, 최근 대화 20턴을 보내요.</li>
          <li>채팅방 주소, 제타 계정 정보, API 키는 보내지 않아요.</li>
        </ul>
        <div className="row">
          <button className="ghost" onClick={onGoZbti}>
            취소
          </button>
          <button className="primary" onClick={async () => { await onNeedConsent(); await start(); }}>
            동의하고 시작
          </button>
        </div>
      </section>
    );
  }

  const send = async () => {
    const message = text.trim();
    if (!message || pending) return;
    setPending(true);
    setError(null);
    const res = await request('mirror/send', { text: message });
    setPending(false);
    if (!res.ok) return setError(res.error); // 보낸 메시지는 입력창에 그대로 둔다
    setTurns((t) => [...t, { role: 'user', text: message, at: res.data.at }, res.data]);
    setText('');
  };

  return (
    <section className="mirror">
      <div className="mirror-head avatar-row">
        <img className="avatar-img small" src={emblemDataUrl(code, avatar.current)} alt={`${avatar.current.name} 아바타`} />
        <div>
          <b>{avatar.current.name}</b>
          <div className="muted small">{avatar.current.personality.join(' · ')}</div>
        </div>
      </div>
      <div className="messages">
        {turns.length === 0 && ready && <p className="empty">{avatar.current.relationship || '나를 닮은 또 다른 나에게 먼저 말을 걸어 보세요.'}</p>}
        {turns.map((t, i) => (
          <div key={i} className={`bubble ${t.role}`}>
            {t.text}
          </div>
        ))}
        {pending && <Spinner label={`${avatar.current.name}이(가) 답을 쓰는 중…`} />}
        <div ref={bottom} />
      </div>
      <ErrorBanner
        error={error}
        actionLabel={error?.code === 'NO_API_KEY' ? '설정으로' : error ? '다시 보내기' : undefined}
        onAction={error?.code === 'NO_API_KEY' ? onGoSettings : send}
      />
      <div className="composer">
        <textarea
          value={text}
          rows={2}
          placeholder="메시지 입력 (Enter로 보내기, Shift+Enter 줄바꿈)"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <button className="primary" disabled={pending || !text.trim() || !ready} onClick={send}>
          보내기
        </button>
      </div>
    </section>
  );
}
