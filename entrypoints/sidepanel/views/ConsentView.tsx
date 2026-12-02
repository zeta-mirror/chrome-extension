// 외부 전송 범위 확인과 동의 (UC-I2, S3)
import type { AnalysisPreview } from '@/lib/contract/model';
import { PROVIDER_NAME } from '../ui';

export function ConsentView({ preview, onAgree, onCancel }: { preview: AnalysisPreview; onAgree: () => void; onCancel: () => void }) {
  const external = preview.provider !== 'mock';
  return (
    <section className="card">
      <h3>{external ? '외부 AI로 보내기 전에 확인해 주세요' : '분석 내용 확인'}</h3>
      <p className="muted">
        채팅 {preview.chatCount}개 · {preview.charCount.toLocaleString()}자 · {PROVIDER_NAME[preview.provider]} ({preview.model})
      </p>
      <ul className="scope">
        {preview.scope.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {preview.consentRequired && <p className="small">동의는 처음 한 번만 받아요. 설정에서 언제든 철회할 수 있어요.</p>}
      <div className="row">
        <button className="ghost" onClick={onCancel}>
          취소
        </button>
        <button className="primary" onClick={onAgree}>
          {preview.consentRequired ? '동의하고 분석' : '분석하기'}
        </button>
      </div>
    </section>
  );
}
