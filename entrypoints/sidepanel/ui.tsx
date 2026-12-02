// 공통 UI 조각
import { useState, type ReactNode } from 'react';
import type { AppError } from '@/lib/contract/messages';
import type { AvatarState } from '@/lib/contract/model';
import { emblemDataUrl } from '@/lib/avatar/emblem';

export function ErrorBanner({ error, onAction, actionLabel }: { error: AppError | null; onAction?: () => void; actionLabel?: string }) {
  if (!error) return null;
  return (
    <div className="banner error" role="alert">
      <span>{error.message}</span>
      {onAction && actionLabel && (
        <button className="link" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/** 두 번 눌러야 실행되는 버튼 (삭제 확인) */
export function ConfirmButton({ children, confirmText = '한 번 더 누르면 삭제돼요', onConfirm, className = 'ghost danger' }: {
  children: ReactNode;
  confirmText?: string;
  onConfirm: () => void;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      className={className}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmText : children}
    </button>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="spinner" role="status">
      <span className="dot" />
      {label}
    </div>
  );
}

export const AXIS_LABELS: Record<string, { name: string; a: [string, string]; b: [string, string] }> = {
  drive: { name: '전개', a: ['L', '주도형'], b: ['F', '동행형'] },
  focus: { name: '관심', a: ['E', '감정형'], b: ['P', '서사형'] },
  expression: { name: '표현', a: ['R', '롤플형'], b: ['T', '대화형'] },
  attitude: { name: '태도', a: ['S', '다정형'], b: ['K', '장난형'] },
};

export const PROVIDER_NAME = { gemini: 'Gemini', claude: 'Claude', mock: '모의 모드' } as const;

/** 아바타 그림: 사용자 사진이 있으면 사진, 없으면 ZBTI 캐릭터 얼굴 */
export function AvatarImage({ avatar, code, className = 'avatar-img' }: { avatar: AvatarState; code: string; className?: string }) {
  return <img className={className} src={avatar.image ?? emblemDataUrl(code, avatar.current)} alt={`${avatar.current.name} 아바타`} />;
}
