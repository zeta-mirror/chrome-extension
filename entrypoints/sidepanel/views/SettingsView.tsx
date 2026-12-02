// 설정: API 키(UC-06), 동의 철회와 저장 데이터 조회·삭제(UC-04, S8)
import { useEffect, useState } from 'react';
import type { AppError } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import type { DeleteTarget, SettingsView as Settings, StoredDataSummary } from '@/lib/contract/model';
import { ConfirmButton, ErrorBanner, PROVIDER_NAME } from '../ui';

export function SettingsView({ settings, onChanged }: { settings: Settings | null; onChanged: () => void }) {
  const [provider, setProvider] = useState<'gemini' | 'claude'>('gemini');
  const [key, setKey] = useState('');
  const [data, setData] = useState<StoredDataSummary | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    const res = await request('data/list', undefined);
    if (res.ok) setData(res.data);
  };
  useEffect(() => {
    void loadData();
  }, []);

  const run = async (fn: () => Promise<{ ok: boolean; error?: AppError }>, done: string) => {
    setError(null);
    setNotice('');
    const res = await fn();
    if (!res.ok) return setError(res.error ?? null);
    setNotice(done);
    onChanged();
    void loadData();
  };

  const saveKey = () =>
    run(async () => {
      const res = await request('settings/saveApiKey', { provider, apiKey: key });
      if (res.ok) setKey('');
      return res;
    }, 'API 키를 이 브라우저에만 저장했어요.');

  const del = (target: DeleteTarget, label: string) => run(() => request('data/delete', { target }), `${label}을(를) 지웠어요.`);

  return (
    <section>
      <h3>AI 연결</h3>
      <p className="muted small">
        지금: <b>{settings ? PROVIDER_NAME[settings.provider] : '-'}</b>
        {settings?.maskedKey && ` · 키 ${settings.maskedKey}`}
      </p>
      {settings?.provider === 'mock' && (
        <p className="hint">API 키가 없으면 모의 모드로 동작해요. 외부로 아무것도 보내지 않고, 예시 결과를 보여줘요.</p>
      )}
      <div className="row">
        <select value={provider} onChange={(e) => setProvider(e.target.value as 'gemini' | 'claude')}>
          <option value="gemini">Google Gemini</option>
          <option value="claude">Anthropic Claude</option>
        </select>
        <input type="password" autoComplete="off" placeholder="API 키" value={key} onChange={(e) => setKey(e.target.value)} />
      </div>
      <div className="row">
        <button className="primary" disabled={!key.trim()} onClick={saveKey}>
          키 저장
        </button>
        {settings?.hasApiKey && (
          <ConfirmButton onConfirm={() => run(() => request('settings/deleteApiKey', undefined), 'API 키를 지웠어요.')}>키 삭제</ConfirmButton>
        )}
      </div>
      <p className="muted small">키는 이 브라우저에만 저장되고, 선택한 AI 서비스에 요청할 때만 쓰여요.</p>

      <h3>외부 전송 동의</h3>
      {settings?.consent ? (
        <div className="row">
          <span className="small">
            {PROVIDER_NAME[settings.consent.provider]}에 동의함 ({new Date(settings.consent.givenAt).toLocaleString()})
          </span>
          <ConfirmButton confirmText="한 번 더 누르면 철회돼요" onConfirm={() => run(() => request('consent/revoke', undefined), '동의를 철회했어요.')}>
            철회
          </ConfirmButton>
        </div>
      ) : (
        <p className="muted small">동의한 기록이 없어요.</p>
      )}

      <h3>저장된 데이터</h3>
      {data && (
        <ul className="data-list">
          <li>
            담긴 채팅 {data.chats.length}개 <ConfirmButton onConfirm={() => del('chats', '담긴 채팅')}>삭제</ConfirmButton>
          </li>
          <li>
            ZBTI 결과 {data.hasAnalysis ? '있음' : '없음'} {data.hasAnalysis && <ConfirmButton onConfirm={() => del('analysis', 'ZBTI 결과')}>삭제</ConfirmButton>}
          </li>
          <li>
            My Avatar {data.hasAvatar ? '있음' : '없음'} {data.hasAvatar && <ConfirmButton onConfirm={() => del('avatar', '아바타')}>삭제</ConfirmButton>}
          </li>
          <li>
            My House 아이템 {data.houseItemCount}개 {data.houseItemCount > 0 && <ConfirmButton onConfirm={() => del('house', 'My House')}>삭제</ConfirmButton>}
          </li>
          <li>
            Mirror Chat {data.mirrorTurnCount}개 메시지 {data.mirrorTurnCount > 0 && <ConfirmButton onConfirm={() => del('mirror', '대화 기록')}>삭제</ConfirmButton>}
          </li>
        </ul>
      )}
      <ConfirmButton className="danger wide" confirmText="한 번 더 누르면 모두 지워져요" onConfirm={() => del('all', '모든 데이터')}>
        모든 데이터 삭제 (API 키·동의는 남김)
      </ConfirmButton>

      <ErrorBanner error={error} />
      {notice && <div className="banner ok">{notice}</div>}
    </section>
  );
}
