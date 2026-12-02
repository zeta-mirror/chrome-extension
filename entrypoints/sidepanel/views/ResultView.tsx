// ZBTI 결과와 근거 (UC-01 9~11, S4)
import type { AnalysisResult, AvatarState } from '@/lib/contract/model';
import { emblemDataUrl } from '@/lib/avatar/emblem';
import { AXIS_LABELS, PROVIDER_NAME } from '../ui';

export function ResultView({ result, avatar, onEditAvatar, onStartMirror, onReanalyze }: {
  result: AnalysisResult;
  avatar: AvatarState | null;
  onEditAvatar: () => void;
  onStartMirror: () => void;
  onReanalyze: () => void;
}) {
  return (
    <section>
      <div className="result-head">
        <div className="code">{result.zbti.code}</div>
        <div className="title">{result.zbti.title}</div>
      </div>
      <p>{result.zbti.summary}</p>

      <div className="axes">
        {result.zbti.axes.map((a) => {
          const label = AXIS_LABELS[a.axis]!;
          return (
            <div key={a.axis} className="axis">
              <div className="axis-labels">
                <span className={a.pole === label.a[0] ? 'on' : ''}>{label.a[0]} {label.a[1]}</span>
                <span className="muted">{label.name}</span>
                <span className={a.pole === label.b[0] ? 'on' : ''}>{label.b[1]} {label.b[0]}</span>
              </div>
              {/* score는 왼쪽(A) 성향의 정도. 점이 왼쪽에 가까울수록 A, 오른쪽에 가까울수록 B */}
              <div className="axis-bar" aria-label={`${label.a[1]} ${a.score}%, ${label.b[1]} ${100 - a.score}%`}>
                <div className="axis-center" />
                <div className="axis-dot" style={{ left: `${100 - a.score}%` }} />
              </div>
              <div className="muted small">{a.reason}</div>
            </div>
          );
        })}
      </div>

      {result.evidence.length > 0 && (
        <>
          <h3>분석 근거</h3>
          <ul className="evidence">
            {result.evidence.map((e) => (
              <li key={`${e.chatId}-${e.messageKey}`}>
                <q>{e.quote}</q>
                <div className="muted small">{e.reason}</div>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="disclaimer">{result.disclaimer}</p>
      <p className="muted small">
        {PROVIDER_NAME[result.provider]} · {result.modelVersion ?? result.model}
      </p>

      {avatar && (
        <div className="card avatar-card">
          <div className="avatar-row">
            <img className="avatar-img" src={emblemDataUrl(result.zbti.code, avatar.current)} alt={`${avatar.current.name} 아바타`} />
            <div>
              <h3>My Avatar: {avatar.current.name}</h3>
              <p className="muted">{avatar.current.personality.join(' · ')}</p>
            </div>
          </div>
          <p className="small">{avatar.current.tone}</p>
          <div className="row">
            <button className="ghost" onClick={onEditAvatar}>
              아바타 다듬기
            </button>
            <button className="primary" onClick={onStartMirror}>
              Mirror Chat을 시작할까요?
            </button>
          </div>
        </div>
      )}
      <button className="ghost wide" onClick={onReanalyze}>
        채팅을 더 담아 다시 분석하기
      </button>
    </section>
  );
}
