// 화면 오류가 나도 빈 화면 대신 안내와 오류 정보를 보여준다.
import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null; info: string }> {
  override state = { error: null as Error | null, info: '' };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ info: info.componentStack ?? '' });
    console.error('[zeta-mirror] UI error', error, info.componentStack);
  }

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="app">
        <h1>ZETA MIRROR</h1>
        <div className="banner error">화면을 그리다 문제가 생겼어요. 사이드 패널을 닫았다가 다시 열어 주세요.</div>
        <pre className="small muted" style={{ whiteSpace: 'pre-wrap' }}>
          {String(this.state.error?.message)}
          {'\n'}
          {this.state.info.split('\n').slice(0, 6).join('\n')}
        </pre>
        <button className="primary" onClick={() => this.setState({ error: null, info: '' })}>
          다시 시도
        </button>
      </main>
    );
  }
}
