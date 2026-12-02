// ZETA MIRROR 사이드 패널. 모든 데이터는 background에 요청해서 받는다 (message-contract.md).
import { useCallback, useEffect, useState } from 'react';
import type { AppError, Notification } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import type { AnalysisPreview, AnalysisResult, AvatarState, ChatSummary, SettingsView as Settings } from '@/lib/contract/model';
import { AvatarEditor } from './views/AvatarEditor';
import { CollectView } from './views/CollectView';
import { ConsentView } from './views/ConsentView';
import { HouseView } from './views/HouseView';
import { MirrorView } from './views/MirrorView';
import { ResultView } from './views/ResultView';
import { SettingsView } from './views/SettingsView';
import { ErrorBanner, PROVIDER_NAME, Spinner } from './ui';

type Tab = 'zbti' | 'mirror' | 'house' | 'settings';
type ZbtiStep = 'collect' | 'consent' | 'running' | 'result' | 'avatar';

export default function App() {
  const [tab, setTab] = useState<Tab>('zbti');
  const [step, setStep] = useState<ZbtiStep>('collect');
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [avatar, setAvatar] = useState<AvatarState | null>(null);
  const [preview, setPreview] = useState<AnalysisPreview | null>(null);
  const [error, setError] = useState<AppError | null>(null);

  const reloadChats = useCallback(async () => {
    const res = await request('chats/list', undefined);
    if (res.ok) setChats(res.data);
  }, []);
  const reloadSettings = useCallback(async () => {
    const res = await request('settings/get', undefined);
    if (res.ok) setSettings(res.data);
  }, []);
  const reloadResult = useCallback(async () => {
    const [a, v] = await Promise.all([request('analysis/latest', undefined), request('avatar/get', undefined)]);
    if (a.ok) setAnalysis(a.data);
    if (v.ok) setAvatar(v.data);
    return a.ok ? a.data : null;
  }, []);

  useEffect(() => {
    void reloadChats();
    void reloadSettings();
    void reloadResult().then((a) => a && setStep('result'));
    const listener = (message: Notification) => {
      if (message?.type === 'chats/updated') void reloadChats();
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, [reloadChats, reloadSettings, reloadResult]);

  const openPreview = async () => {
    setError(null);
    const res = await request('analysis/preview', undefined);
    if (!res.ok) return setError(res.error);
    setPreview(res.data);
    setStep('consent');
  };

  const runAnalysis = async () => {
    setError(null);
    if (preview?.consentRequired) {
      const c = await request('consent/give', { provider: preview.provider });
      if (!c.ok) return setError(c.error);
      void reloadSettings();
    }
    setStep('running');
    const res = await request('analysis/run', undefined);
    if (!res.ok) {
      setError(res.error);
      setStep(res.error.code === 'CONSENT_REQUIRED' ? 'consent' : 'collect');
      return;
    }
    await reloadResult();
    setStep('result');
  };

  // 결과·아바타·미리보기가 사라졌으면(데이터 삭제 등) 담기 화면으로 돌아간다. 빈 화면을 만들지 않는다.
  const view: ZbtiStep =
    (step === 'result' && !analysis) || (step === 'avatar' && !avatar) || (step === 'consent' && !preview) ? 'collect' : step;

  const giveMirrorConsent = async () => {
    if (!settings) return;
    const c = await request('consent/give', { provider: settings.provider });
    if (!c.ok) return setError(c.error);
    await reloadSettings();
  };

  return (
    <main className="app">
      <header>
        <h1>ZETA MIRROR</h1>
        <span className={`badge provider ${settings?.provider ?? 'mock'}`}>{settings ? PROVIDER_NAME[settings.provider] : ''}</span>
      </header>
      <nav className="tabs" role="tablist">
        {(['zbti', 'mirror', 'house', 'settings'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {{ zbti: 'ZBTI', mirror: 'Mirror', house: 'My House', settings: '설정' }[t]}
          </button>
        ))}
      </nav>

      {tab === 'zbti' && (
        <>
          {view === 'collect' && (
            <CollectView chats={chats} error={error} setError={setError} reload={reloadChats} onAnalyze={openPreview} />
          )}
          {view === 'consent' && preview && (
            <>
              <ConsentView preview={preview} onAgree={runAnalysis} onCancel={() => setStep(analysis ? 'result' : 'collect')} />
              <ErrorBanner error={error} actionLabel={error?.code === 'NO_API_KEY' ? '설정으로' : undefined} onAction={() => setTab('settings')} />
            </>
          )}
          {view === 'running' && <Spinner label="채팅을 분석하고 아바타를 만드는 중이에요… (최대 1분)" />}
          {view === 'result' && analysis && (
            <ResultView
              result={analysis}
              avatar={avatar}
              onEditAvatar={() => setStep('avatar')}
              onStartMirror={() => setTab('mirror')}
              onReanalyze={() => setStep('collect')}
            />
          )}
          {view === 'avatar' && avatar && <AvatarEditor avatar={avatar} code={analysis?.zbti.code ?? ''} onSaved={setAvatar} onClose={() => setStep('result')} />}
        </>
      )}

      {tab === 'mirror' && (
        <MirrorView
          avatar={avatar}
          code={analysis?.zbti.code ?? ''}
          providerName={settings ? PROVIDER_NAME[settings.provider] : ''}
          onNeedConsent={giveMirrorConsent} onGoSettings={() => setTab('settings')} onGoZbti={() => setTab('zbti')} />
      )}

      {tab === 'house' && <HouseView avatar={avatar} code={analysis?.zbti.code ?? ''} onGoZbti={() => setTab('zbti')} />}

      {tab === 'settings' && <SettingsView settings={settings} onChanged={() => { void reloadSettings(); void reloadChats(); void reloadResult(); }} />}

      <footer className="muted small">스캐터랩 공식 제품이 아닌 채용 사전과제용 비공식 프로젝트입니다.</footer>
    </main>
  );
}
