import { useState } from 'react';

const API_KEY_STORAGE = 'llmApiKey';

// 사이드 패널 골격. 화면 구성은 Construction 단계에서 구현한다.
export default function App() {
  return (
    <main className="app">
      <h1>ZETA MIRROR</h1>
      <p>수많은 캐릭터를 만나온 당신, 이제 당신이라는 캐릭터를 만날 시간.</p>
      <LlmPingPoc />
    </main>
  );
}

// PoC (zeta-mirror/docs#17): API 키 저장과 Claude 호출 시험. Construction에서 설정 화면(UC-06)으로 대체한다.
function LlmPingPoc() {
  const [key, setKey] = useState('');
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<unknown>(null);

  const saveKey = async () => {
    if (!key.trim()) return;
    await browser.storage.local.set({ [API_KEY_STORAGE]: key.trim() });
    setKey('');
    setStatus('API 키를 이 브라우저에 저장했습니다.');
  };

  const removeKey = async () => {
    await browser.storage.local.remove(API_KEY_STORAGE);
    setStatus('API 키를 지웠습니다.');
  };

  const ping = async () => {
    setStatus('호출 중...');
    setResult(null);
    const response = await browser.runtime.sendMessage({ type: 'zeta-mirror/llm-ping' });
    setResult(response);
    setStatus('');
  };

  return (
    <section className="poc">
      <h2>개발 시험: Claude 호출</h2>
      <input
        type="password"
        autoComplete="off"
        placeholder="Anthropic API 키"
        value={key}
        onChange={(event) => setKey(event.target.value)}
      />
      <div className="row">
        <button onClick={saveKey}>키 저장</button>
        <button onClick={removeKey}>키 지우기</button>
        <button onClick={ping}>호출 시험</button>
      </div>
      {status && <p>{status}</p>}
      {result !== null && <pre>{JSON.stringify(result, null, 2)}</pre>}
    </section>
  );
}
